let commands = [];
let editIndex = -1;

const saved = localStorage.getItem('web_ssh_cmds');
if (saved) {
    commands = JSON.parse(saved);
    renderCommands();
}

function openCommandModal() { document.getElementById('cmd-modal').style.display = 'flex'; }
function closeCommandModal() { document.getElementById('cmd-modal').style.display = 'none'; }

function saveCommand() {
    const name = document.getElementById('new-cmd-name').value;
    const cmdStr = document.getElementById('new-cmd-string').value;

    if (!name || !cmdStr) return alert("Input tidak boleh kosong!");

    if (editIndex > -1) {
        // Update data lama
        commands[editIndex] = { name, cmd: cmdStr };
        editIndex = -1;
    } else {
        // Tambah baru
        commands.push({ name, cmd: cmdStr });
    }

    localStorage.setItem('web_ssh_cmds', JSON.stringify(commands));
    resetModal();
    renderCommands();
}

function resetModal() {
    document.getElementById('new-cmd-name').value = "";
    document.getElementById('new-cmd-string').value = "";
    document.getElementById('modal-title').innerText = "Tambah Perintah Baru";
    document.getElementById('btn-save-cmd').innerText = "Simpan";
    editIndex = -1;
    closeCommandModal();
}

function renderCommands(filter = "") {
    const list = document.getElementById('dynamic-command-list');
    const filtered = commands.filter(c =>
        c.name.toLowerCase().includes(filter.toLowerCase()) ||
        c.cmd.toLowerCase().includes(filter.toLowerCase())
    );

    if (filtered.length === 0) {
        list.innerHTML = `<div class="log-empty" style="text-align:center; padding:20px; color:#94a3b8; border:1px dashed #e2e8f0; border-radius:12px;">Perintah tidak ditemukan.</div>`;
        return;
    }

    list.innerHTML = filtered.map((item, index) => {
        // Cari index asli dari array commands (penting untuk fungsionalitas search)
        const originalIndex = commands.findIndex(c => c === item);

        return `
        <div class="cmd-item">
            <div onclick="executeCmd(${originalIndex})" style="flex:1;">
                <strong>${item.name}</strong><br><small style="color:#64748b">${item.cmd}</small>
            </div>
            <div class="cmd-actions">
                <button onclick="event.stopPropagation(); openEditModal(${originalIndex})" class="btn-icon-action edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="event.stopPropagation(); deleteCmd(${originalIndex})" class="btn-icon-action del">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `}).join('');
}

function executeCmd(index) {
    const cmd = commands[index];
    socket.emit('terminal-input', cmd.cmd + '\n');

    // Panggil fungsi log dari terminal.js
    if (typeof addLog === 'function') {
        addLog(`Menjalankan perintah: <strong>${cmd.name}</strong> (${cmd.cmd})`);
    }
}

function deleteCmd(index) {
    if (confirm("Hapus perintah ini?")) {
        commands.splice(index, 1);
        localStorage.setItem('web_ssh_cmds', JSON.stringify(commands));
        renderCommands(document.getElementById('search-command').value);
    }
}

function filterCommands() {
    const val = document.getElementById('search-command').value;
    renderCommands(val);
}

function openEditModal(index) {
    editIndex = index;
    const item = commands[index];
    document.getElementById('modal-title').innerText = "Edit Perintah";
    document.getElementById('new-cmd-name').value = item.name;
    document.getElementById('new-cmd-string').value = item.cmd;
    document.getElementById('btn-save-cmd').innerText = "Perbarui";
    openCommandModal();
}