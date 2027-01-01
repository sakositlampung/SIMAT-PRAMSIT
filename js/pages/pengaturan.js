import { appState, saveState } from '../core/state.js';
import { openModal, closeModal, showToast } from '../core/ui.js';
import { firebaseSync } from '../core/firebase.js';

export function render(container) {
  const isSuper = appState.currentRole === 'Superadmin';

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-extrabold text-brand-dark">Pengaturan & RBAC</h1>
        <p class="text-xs text-slate-500">Manajemen akun pengguna, mode tampilan, dan integrasi Firebase Cloud.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        ${isSuper ? `<button id="btn-add-user" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold">+ Tambah Akun</button>` : ''}
        <button onclick="window.SIMAT.toggleDarkMode()" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="moon" class="w-4 h-4"></i> Dark Mode
        </button>
        <button id="btn-reset-demo" class="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold">Reset Demo</button>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h2 class="text-sm font-extrabold text-brand-dark">Daftar Pengguna Portal</h2>
        <span class="text-[11px] font-bold text-brand-emerald">${appState.users.length} Akun</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
            <tr><th class="px-4 py-3">Nama</th><th class="px-4 py-3">Username</th><th class="px-4 py-3">Role</th><th class="px-4 py-3">Sakocab</th><th class="px-4 py-3 text-right">Aksi</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${appState.users.map(u => `
              <tr>
                <td class="px-4 py-3 font-bold text-brand-dark">${u.nama}</td>
                <td class="px-4 py-3 font-mono">${u.username}</td>
                <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 font-bold text-[10px]">${u.role}</span></td>
                <td class="px-4 py-3">${u.sakocab}</td>
                <td class="px-4 py-3 text-right">
                  ${isSuper && u.role !== 'Superadmin' ? `<button data-del-user="${u.id}" class="text-red-600 font-semibold hover:underline">Hapus</button>` : '<span class="text-slate-400">Utama</span>'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-extrabold text-brand-dark">Sinkronisasi Firebase Cloud (Gratis Spark Plan)</h2>
        <span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] ${firebaseSync.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}">${firebaseSync.enabled ? 'Online Connected' : 'Mode Lokal'}</span>
      </div>
      <p class="text-slate-500">Tempelkan JSON <code>firebaseConfig</code> agar seluruh perubahan tersinkronisasi real-time antar perangkat di GitHub Pages.</p>
      <textarea id="fb-json" rows="3" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}' class="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px]"></textarea>
      <button id="btn-connect-fb" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Hubungkan Firebase</button>
    </div>
  `;

  container.querySelector('#btn-add-user')?.addEventListener('click', () => openUserModal(container));
  container.querySelector('#btn-reset-demo')?.addEventListener('click', () => {
    if (!confirm('Reset seluruh data ke bawaan demo?')) return;
    Object.keys(localStorage).filter(k => k.startsWith('simat_mod_')).forEach(k => localStorage.removeItem(k));
    location.reload();
  });

  container.querySelectorAll('[data-del-user]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Hapus akun ini?')) return;
      appState.users = appState.users.filter(x => x.id !== Number(btn.getAttribute('data-del-user')));
      saveState('users', appState.users);
      render(container);
      showToast('Akun dihapus.', 'info');
    });
  });

  container.querySelector('#btn-connect-fb')?.addEventListener('click', async () => {
    const raw = document.getElementById('fb-json')?.value?.trim();
    if (!raw) return showToast('Masukkan JSON firebaseConfig terlebih dahulu.', 'info');
    try {
      const cfg = JSON.parse(raw);
      const ok = await firebaseSync.init(cfg);
      if (ok) render(container);
    } catch {
      showToast('Format JSON tidak valid.', 'error');
    }
  });
}

function openUserModal(container) {
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">Tambah Akun Pengguna</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-user" class="p-6 space-y-3 text-xs">
      <div><label class="block font-bold mb-1">Nama Lengkap</label><input name="nama" required class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Username</label><input name="username" required class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Password</label><input name="password" required value="simat123" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Role</label>
          <select name="role" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            <option>Superadmin</option><option>Admin Sakocab</option><option selected>Admin Gudep</option>
          </select>
        </div>
        <div><label class="block font-bold mb-1">Sakocab</label><input name="sakocab" required value="Bandar Lampung" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan</button>
      </div>
    </form>
  `);

  document.getElementById('form-user').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    appState.users.push({
      id: Date.now(),
      nama: fd.get('nama'),
      username: fd.get('username'),
      email: `${fd.get('username')}@simat-lampung.id`,
      password: fd.get('password'),
      role: fd.get('role'),
      sakocab: fd.get('sakocab'),
      status: 'Aktif'
    });
    saveState('users', appState.users);
    closeModal();
    render(container);
    showToast('Akun baru ditambahkan!', 'success');
  });
}
