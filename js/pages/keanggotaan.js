import { appState, saveState } from '../core/state.js';
import { openModal, closeModal, showToast, openSmartIdModal, exportToExcel } from '../core/ui.js';

export function render(container) {
  const rows = appState.anggota.filter(a =>
    (appState.currentRegion === 'all' || a.sakocab === appState.currentRegion) &&
    (!appState.searchQuery || JSON.stringify(a).toLowerCase().includes(appState.searchQuery))
  );

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-extrabold text-brand-dark">Keanggotaan</h1>
        <p class="text-xs text-slate-500">Database NTA, golongan, dan Smart ID Card anggota (${rows.length} anggota).</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button id="btn-add-anggota" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
          <i data-lucide="user-plus" class="w-4 h-4"></i> Tambah Anggota
        </button>
        <button id="btn-xls-anggota" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Export Excel</button>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
            <tr>
              <th class="px-4 py-3">NTA</th>
              <th class="px-4 py-3">Nama Lengkap</th>
              <th class="px-4 py-3">Gudep</th>
              <th class="px-4 py-3">Golongan</th>
              <th class="px-4 py-3">Tingkatan</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${rows.length ? rows.map(a => `
              <tr class="hover:bg-amber-50/40">
                <td class="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">${a.nta}</td>
                <td class="px-4 py-3 font-bold text-brand-dark">${a.nama}</td>
                <td class="px-4 py-3">${a.gudep}</td>
                <td class="px-4 py-3">${a.golongan}</td>
                <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 font-semibold">${a.tingkatan}</span></td>
                <td class="px-4 py-3 text-right whitespace-nowrap space-x-1">
                  <button data-idcard="${a.id}" class="px-2.5 py-1 rounded-lg bg-brand-dark text-amber-200 font-bold text-[10px]">ID</button>
                  <button data-edit-anggota="${a.id}" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold">Edit</button>
                  <button data-del-anggota="${a.id}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 font-semibold">Hapus</button>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Tidak ada data anggota.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#btn-add-anggota')?.addEventListener('click', () => openAnggotaModal(null, container));
  container.querySelector('#btn-xls-anggota')?.addEventListener('click', () => exportToExcel(appState.anggota, 'data-anggota-lampung'));

  container.querySelectorAll('[data-idcard]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = appState.anggota.find(x => x.id === Number(btn.getAttribute('data-idcard')));
      if (a) openSmartIdModal(a.nama, a.nta, a.golongan);
    });
  });

  container.querySelectorAll('[data-edit-anggota]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = appState.anggota.find(x => x.id === Number(btn.getAttribute('data-edit-anggota')));
      if (a) openAnggotaModal(a, container);
    });
  });

  container.querySelectorAll('[data-del-anggota]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Hapus anggota ini?')) return;
      appState.anggota = appState.anggota.filter(x => x.id !== Number(btn.getAttribute('data-del-anggota')));
      saveState('anggota', appState.anggota);
      render(container);
      showToast('Data anggota dihapus.', 'info');
    });
  });
}

function openAnggotaModal(item, container) {
  const isEdit = Boolean(item);
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Anggota' : 'Tambah Anggota Baru'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-anggota" class="p-6 space-y-3 text-xs">
      <div><label class="block font-bold mb-1">Nama Lengkap</label><input name="nama" required value="${item?.nama || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">NTA</label><input name="nta" required value="${item?.nta || '18.01.2026.' + Math.floor(1000 + Math.random()*9000)}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Sakocab</label>
          <select name="sakocab" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${['Bandar Lampung','Metro','Lampung Selatan','Lampung Tengah','Pringsewu'].map(c => `<option ${item?.sakocab === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div><label class="block font-bold mb-1">Pangkalan / Gudep</label><input name="gudep" required value="${item?.gudep || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Golongan</label>
          <select name="golongan" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${['Siaga','Penggalang','Penegak','Pandega','Pembina'].map(g => `<option ${item?.golongan === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
        <div><label class="block font-bold mb-1">Tingkatan SKU</label><input name="tingkatan" required value="${item?.tingkatan || 'Ramu'}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan</button>
      </div>
    </form>
  `);

  document.getElementById('form-anggota').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      id: isEdit ? item.id : Date.now(),
      nta: fd.get('nta'),
      nama: fd.get('nama'),
      gudep: fd.get('gudep'),
      sakocab: fd.get('sakocab'),
      golongan: fd.get('golongan'),
      tingkatan: fd.get('tingkatan'),
      status: 'Aktif'
    };
    if (isEdit) {
      appState.anggota = appState.anggota.map(x => x.id === item.id ? payload : x);
    } else {
      appState.anggota.unshift(payload);
    }
    saveState('anggota', appState.anggota);
    closeModal();
    render(container);
    showToast(isEdit ? 'Data anggota diperbarui!' : 'Anggota baru ditambahkan!', 'success');
  });
}
