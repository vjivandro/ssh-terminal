const socket = io();
const term = new Terminal({
    theme: {
        background: '#0f172a',
        foreground: '#f8fafc',
        cursor: '#f8fafc'
    },
    cursorBlink: true,
    fontSize: 14,
    fontFamily: '"Fira Code", "Courier New", monospace'
});

const fitAddon = new fitAddon.FitAddon();
term.loadAddon(fitAddon);

term.open(document.getElementById('terminal'));

function resizeTerminal() {
    fitAddon.fit();
}

setTimeout(() => {
    fitAddon.fit();
}, 200);

function openLoginModal() { document.getElementById('login-modal').style.display = 'flex'; }
function closeLoginModal() { document.getElementById('login-modal').style.display = 'none'; }

function connectSSH() {
    const data = {
        host: document.getElementById('ssh-host').value,
        username: document.getElementById('ssh-user').value,
        password: document.getElementById('ssh-pass').value
    };

    if (!data.host || !data.username || !data.password) {
        alert("Harap isi semua field login!");
        return;
    }

    localStorage.setItem('active_ssh', JSON.stringify(data));
    socket.emit('ssh-connect', data);
    closeLoginModal();
    term.write('\r\nConnecting to ' + data.host + '...\r\n');
}

term.onData(data => socket.emit('terminal-input', data));
socket.on('terminal-output', data => term.write(data));

socket.on('ssh-status', (status) => {
    const loginBtn = document.getElementById('btn-login-main');
    const logoutBtn = document.getElementById('btn-disconnect-main');
    const infoEl = document.getElementById('active-info');
    const statusEl = document.getElementById('connection-status');
    const btnAddCmd = document.getElementById('btn-add-cmd'); // Ambil tombol plus

    if (status === 'connected') {
        const session = JSON.parse(localStorage.getItem('active_ssh'));
        loginBtn.style.display = 'none';
        logoutBtn.style.display = 'block';
        btnAddCmd.style.display = 'block'; // TAMPILKAN tombol plus jika konek

        infoEl.innerText = `Active Session: ${session.username}@${session.host}`;
        statusEl.innerText = 'Connected';
        statusEl.style.color = '#22c55e';
    } else {
        loginBtn.style.display = 'block';
        logoutBtn.style.display = 'none';
        btnAddCmd.style.display = 'none'; // SEMBUNYIKAN tombol plus jika putus

        infoEl.innerText = '';
        statusEl.innerText = 'Disconnected';
        statusEl.style.color = '#ef4444';
    }
});

// Fungsi Global untuk menambah log
function addLog(message) {
    const logBody = document.getElementById('execution-logs');
    const emptyMsg = logBody.querySelector('.log-empty');
    if (emptyMsg) emptyMsg.remove();

    const time = new Date().toLocaleTimeString();
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `<span class="log-time">[${time}]</span> <span class="log-msg">${message}</span>`;

    logBody.prepend(entry); // Log terbaru di atas
}

function disconnectSSH() {
    const session = localStorage.getItem('active_ssh');
    if (session) {
        socket.emit('ssh-disconnect', JSON.parse(session));
        localStorage.removeItem('active_ssh');
        term.clear();
    }
}

window.onload = () => {
    const session = localStorage.getItem('active_ssh');
    if (session) socket.emit('ssh-connect', JSON.parse(session));
};