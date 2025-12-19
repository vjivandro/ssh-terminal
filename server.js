const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Client } = require('ssh2');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

// Penyimpanan sesi SSH aktif di memori server
const sessions = {};

io.on('connection', (socket) => {

    // Fungsi pembantu untuk menghubungkan aliran data SSH ke Socket
    const setupStream = (sshObj, socketInstance) => {
        const { stream } = sshObj;

        // Lepas listener lama jika ada (untuk mencegah duplikasi data saat refresh)
        stream.removeAllListeners('data');

        stream.on('data', (data) => {
            socketInstance.emit('terminal-output', data.toString('utf-8'));
        });

        socketInstance.on('terminal-input', (input) => {
            if (stream.writable) stream.write(input);
        });
    };

    socket.on('ssh-connect', (data) => {
        const sessionId = `${data.host}-${data.username}`;

        // Jika sesi sudah ada di server, pasang kembali (re-attach)
        if (sessions[sessionId]) {
            socket.emit('terminal-output', '\r\n*** Menyambungkan kembali ke sesi aktif... ***\r\n');
            setupStream(sessions[sessionId], socket);
            socket.emit('ssh-status', 'connected');
            return;
        }

        // Jika belum ada, buat koneksi baru
        const conn = new Client();
        conn.on('ready', () => {
            conn.shell((err, stream) => {
                if (err) return socket.emit('terminal-output', '\r\nERROR: ' + err.message);

                sessions[sessionId] = { conn, stream };
                setupStream(sessions[sessionId], socket);
                socket.emit('ssh-status', 'connected');

                if (data.initialCommand) stream.write(data.initialCommand + '\n');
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

    socket.on('ssh-disconnect', (data) => {
        const sessionId = `${data.host}-${data.username}`;
        if (sessions[sessionId]) {
            sessions[sessionId].conn.end();
            delete sessions[sessionId];
            socket.emit('ssh-status', 'disconnected');
            socket.emit('terminal-output', '\r\n*** SSH Disconnected ***\r\n');
        }
    });
});

server.listen(3000, () => console.log('Server berjalan di http://localhost:3000'));