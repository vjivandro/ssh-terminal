const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Client } = require('ssh2');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

io.on('connection', (socket) => {
    let conn = null;
    let sshStream = null;

    socket.on('ssh-connect', (data) => {
        if (conn) conn.end();

        conn = new Client();
        conn.on('ready', () => {
            socket.emit('terminal-output', '\r\n*** Terhubung ke ' + data.host + ' ***\r\n');
            socket.emit('ssh-status', 'connected');

            conn.shell((err, stream) => {
                if (err) return socket.emit('terminal-output', 'ERROR: ' + err.message);

                sshStream = stream;

                stream.on('data', (d) => socket.emit('terminal-output', d.toString('utf-8')));
                socket.on('terminal-input', (input) => {
                    if (sshStream && sshStream.writable) sshStream.write(input);
                });

                stream.on('close', () => {
                    conn.end();
                    sshStream = null;
                });
            });
        }).on('error', (err) => {
            socket.emit('terminal-output', '\r\nKoneksi Gagal: ' + err.message);
            socket.emit('ssh-status', 'error');
        }).connect({
            host: data.host,
            port: 22,
            username: data.username,
            password: data.password
        });
    });

    socket.on('ssh-disconnect', () => {
        if (conn) conn.end();
    });

    socket.on('disconnect', () => {
        if (conn) conn.end();
    });
});

server.listen(3000, () => console.log('Server berjalan di http://localhost:3000'));