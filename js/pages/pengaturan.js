import { appState, saveState, ALL_MENUS, BUILTIN_MENU_LABELS } from '../core/state.js';
import { applyRoleVisibility } from '../core/auth.js';
import { openModal, closeModal, showToast, refreshIcons } from '../core/ui.js';
import { firebaseSync } from '../core/firebase.js';

export function render(container) {
  const isSuper = appState.currentUser?.role === 'Superadmin' && appState.currentRole === 'Superadmin';
  const customMenus = appState.customMenus || [];
  const sakocabPerms = new Set(appState.rolePermissions['Admin Sakocab'] || []);
  const gudepPerms = new Set(appState.rolePermissions['Admin Gudep'] || []);

  const allMenuItems = [
    ...ALL_MENUS.map(k => ({ key: k, label: BUILTIN_MENU_LABELS[k] || k, isCustom: false })),
    ...customMenus.map(m => ({ key: m.key, label: m.title, isCustom: true, icon: m.icon, link: m.link }))
  ];

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-extrabold text-brand-dark">Pengaturan & RBAC</h1>
        <p class="text-xs text-slate-500">Manajemen akun, menu kustom, hak akses role (Sakocab & Gudep), dan Firebase Cloud.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        ${isSuper ? `<button id="btn-add-user" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold">+ Tambah Akun</button>` : ''}
        <button onclick="window.SIMAT.toggleDarkMode()" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="moon" class="w-4 h-4"></i> Dark Mode
        </button>
        <button id="btn-reset-demo" class="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold">Reset Demo</button>
      </div>
    </div>

    ${isSuper ? `
      <!-- Kelola Menu Kustom (Khusus Superadmin) -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-extrabold text-brand-dark">Menu Kustom Portal (Superadmin)</h2>
            <p class="text-[11px] text-slate-400">Tambahkan menu baru sendiri di sidebar (bisa berisi tautan eksternal atau catatan informasi).</p>
          </div>
          <button id="btn-add-custom-menu" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="plus" class="w-4 h-4"></i> Tambah Menu Sendiri
          </button>
        </div>
        <div class="overflow-x-auto">
          <table data-no-enhance="1" class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3">Nama Menu</th>
                <th class="px-4 py-3">Ikon</th>
                <th class="px-4 py-3">Tautan / Deskripsi</th>
                <th class="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${customMenus.length ? customMenus.map(m => `
                <tr>
                  <td class="px-4 py-3 font-bold text-brand-dark">${m.title}</td>
                  <td class="px-4 py-3 font-mono text-[11px]">${m.icon || 'folder'}</td>
                  <td class="px-4 py-3 text-slate-500 truncate max-w-xs">${m.link || m.desc || '-'}</td>
                  <td class="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    <button data-edit-cmenu="${m.key}" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold">Edit</button>
                    <button data-del-cmenu="${m.key}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 font-semibold">Hapus</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">Belum ada menu kustom. Klik <b>+ Tambah Menu Sendiri</b> untuk membuat menu baru.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Matriks Checklist Hak Akses Menu (Admin Sakocab & Admin Gudep) -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 class="text-sm font-extrabold text-brand-dark">Checklist Hak Akses Menu (Sakocab & Gudep)</h2>
            <p class="text-[11px] text-slate-400">Centang menu mana saja yang boleh tampil dan diakses oleh akun Admin Sakocab dan Admin Gudep.</p>
          </div>
          <span class="text-[11px] font-bold text-brand-emerald">${allMenuItems.length} Menu</span>
        </div>
        <div class="overflow-x-auto">
          <table data-no-enhance="1" class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3">Nama Menu</th>
                <th class="px-4 py-3">Tipe</th>
                <th class="px-4 py-3 text-center">Admin Sakocab</th>
                <th class="px-4 py-3 text-center">Admin Gudep</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${allMenuItems.map(item => `
                <tr class="hover:bg-amber-50/40">
                  <td class="px-4 py-2.5 font-bold text-brand-dark">${item.label}</td>
                  <td class="px-4 py-2.5">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${item.isCustom ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-600'}">${item.isCustom ? 'Kustom' : 'Bawaan'}</span>
                  </td>
                  <td class="px-4 py-2.5 text-center">
                    <input type="checkbox" data-perm-role="Admin Sakocab" data-perm-key="${item.key}" ${sakocabPerms.has(item.key) ? 'checked' : ''} class="w-4 h-4 accent-red-700 cursor-pointer" />
                  </td>
                  <td class="px-4 py-2.5 text-center">
                    <input type="checkbox" data-perm-role="Admin Gudep" data-perm-key="${item.key}" ${gudepPerms.has(item.key) ? 'checked' : ''} class="w-4 h-4 accent-red-700 cursor-pointer" />
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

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

  if (isSuper) {
    container.querySelector('#btn-add-custom-menu')?.addEventListener('click', () => openCustomMenuModal(null, container));

    container.querySelectorAll('[data-edit-cmenu]').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = (appState.customMenus || []).find(x => x.key === btn.getAttribute('data-edit-cmenu'));
        if (m) openCustomMenuModal(m, container);
      });
    });

    container.querySelectorAll('[data-del-cmenu]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-del-cmenu');
        if (!confirm('Hapus menu kustom ini?')) return;
        appState.customMenus = (appState.customMenus || []).filter(x => x.key !== key);
        ['Admin Sakocab', 'Admin Gudep'].forEach(r => {
          appState.rolePermissions[r] = (appState.rolePermissions[r] || []).filter(k => k !== key);
        });
        saveState('customMenus', appState.customMenus);
        saveState('roles', appState.rolePermissions);
        applyRoleVisibility();
        render(container);
        showToast('Menu kustom dihapus.', 'info');
      });
    });

    container.querySelectorAll('[data-perm-role]').forEach(cb => {
      cb.addEventListener('change', () => {
        const role = cb.getAttribute('data-perm-role');
        const key = cb.getAttribute('data-perm-key');
        const set = new Set(appState.rolePermissions[role] || []);
        if (cb.checked) set.add(key);
        else set.delete(key);
        appState.rolePermissions[role] = Array.from(set);
        saveState('roles', appState.rolePermissions);
        applyRoleVisibility();
        showToast(`Akses menu untuk ${role} diperbarui.`, 'success');
      });
    });
  }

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

  refreshIcons();
}

function openCustomMenuModal(item, container) {
  const isEdit = Boolean(item);
  const icons = ['folder', 'link', 'file-text', 'book-open', 'award', 'calendar', 'clipboard-list', 'globe', 'star', 'layers', 'megaphone', 'shield'];
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Menu Kustom' : 'Tambah Menu Sendiri'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-custom-menu" class="p-6 space-y-3 text-xs">
      <div class="grid grid-cols-3 gap-3">
        <div class="col-span-2"><label class="block font-bold mb-1">Nama Menu</label><input name="title" required value="${(item?.title || '').replace(/"/g, '&quot;')}" placeholder="Contoh: Bank Soal SKU" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Ikon</label>
          <select name="icon" class="w-full px-2.5 py-2 rounded-xl border border-slate-200">
            ${icons.map(ic => `<option value="${ic}" ${item?.icon === ic ? 'selected' : ''}>${ic}</option>`).join('')}
          </select>
        </div>
      </div>
      <div><label class="block font-bold mb-1">Deskripsi Singkat</label><input name="desc" value="${(item?.desc || '').replace(/"/g, '&quot;')}" placeholder="Keterangan singkat halaman menu" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div><label class="block font-bold mb-1">Tautan URL Eksternal (Opsional)</label><input name="link" type="url" value="${item?.link || ''}" placeholder="https://drive.google.com/..." class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div><label class="block font-bold mb-1">Isi / Catatan Halaman (Opsional)</label><textarea name="content" rows="3" placeholder="Tulis panduan atau informasi yang tampil saat menu dibuka..." class="w-full px-3 py-2 rounded-xl border border-slate-200">${item?.content || ''}</textarea></div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan Menu</button>
      </div>
    </form>
  `);

  document.getElementById('form-custom-menu').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const key = isEdit ? item.key : 'custom_' + Date.now();
    const payload = {
      key,
      title: fd.get('title').trim(),
      icon: fd.get('icon'),
      desc: fd.get('desc').trim(),
      link: fd.get('link').trim(),
      content: fd.get('content').trim()
    };
    if (!Array.isArray(appState.customMenus)) appState.customMenus = [];
    if (isEdit) {
      appState.customMenus = appState.customMenus.map(x => x.key === key ? payload : x);
    } else {
      appState.customMenus.push(payload);
    }
    saveState('customMenus', appState.customMenus);
    applyRoleVisibility();
    closeModal();
    render(container);
    showToast(isEdit ? 'Menu kustom diperbarui!' : 'Menu baru ditambahkan ke sidebar!', 'success');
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
