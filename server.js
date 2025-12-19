const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Client } = require('ssh2');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

io.on('connection', (socket) => {
    const conn = new Client();

    // Event saat user mencoba connect SSH dari popup
    socket.on('ssh-connect', (data) => {
        const conn = new Client();
        conn.on('ready', () => {
            socket.emit('terminal-output', '\r\n*** Terhubung ke ' + data.host + ' ***\r\n');

            conn.shell((err, stream) => {
                if (err) return socket.emit('terminal-output', 'ERROR: ' + err.message);

                // PERUBAHAN DISINI: Jika ada command bawaan, langsung tulis ke stream
                if (data.command) {
                    stream.write(data.command);
                }

                stream.on('data', (d) => socket.emit('terminal-output', d.toString('utf-8')));
                socket.on('terminal-input', (input) => {
                    if (stream.writable) stream.write(input);
                });
                stream.on('close', () => conn.end());
            });
        }).on('error', (err) => {
            socket.emit('terminal-output', '\r\nKoneksi Gagal: ' + err.message);
        }).connect({
            host: data.host,
            port: 22,
            username: data.username,
            password: data.password
        });
    });

    socket.on('disconnect', () => conn.end());
});

server.listen(3000, () => console.log('Server lari di http://localhost:3000'));