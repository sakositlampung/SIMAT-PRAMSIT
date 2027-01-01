import { appState, saveState } from '../core/state.js';
import { openModal, closeModal, showToast, exportToExcel, exportToPDF } from '../core/ui.js';

export function render(container) {
  const rows = appState.gudep.filter(g =>
    (appState.currentRegion === 'all' || g.sakocab === appState.currentRegion) &&
    (!appState.searchQuery || JSON.stringify(g).toLowerCase().includes(appState.searchQuery))
  );

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-extrabold text-brand-dark">Gudep & Pangkalan</h1>
        <p class="text-xs text-slate-500">Database pangkalan Sekolah Islam Terpadu se-Lampung (${rows.length} pangkalan).</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button id="btn-add-gudep" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
          <i data-lucide="plus" class="w-4 h-4"></i> Tambah Gudep
        </button>
        <button id="btn-xls-gudep" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
        <button id="btn-pdf-gudep" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold">PDF</button>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
            <tr>
              <th class="px-4 py-3">Kode Gudep</th>
              <th class="px-4 py-3">Nama Pangkalan</th>
              <th class="px-4 py-3">Sakocab</th>
              <th class="px-4 py-3">Jenjang</th>
              <th class="px-4 py-3">Anggota</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${rows.length ? rows.map(g => `
              <tr class="hover:bg-amber-50/40">
                <td class="px-4 py-3 font-mono font-semibold text-slate-600 whitespace-nowrap">${g.kode}</td>
                <td class="px-4 py-3 font-bold text-brand-dark">${g.nama}<div class="text-[10px] font-normal text-slate-500">Kamabigus: ${g.kamabigus || '-'}</div></td>
                <td class="px-4 py-3">${g.sakocab}</td>
                <td class="px-4 py-3">${g.jenjang}</td>
                <td class="px-4 py-3 font-bold">${g.anggota}</td>
                <td class="px-4 py-3">
                  <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${g.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${g.status}</span>
                </td>
                <td class="px-4 py-3 text-right whitespace-nowrap space-x-1">
                  <button data-edit-gudep="${g.id}" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold">Edit</button>
                  <button data-del-gudep="${g.id}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold">Hapus</button>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">Tidak ada data Gudep yang sesuai.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#btn-add-gudep')?.addEventListener('click', () => openGudepModal(null, container));
  container.querySelector('#btn-xls-gudep')?.addEventListener('click', () => exportToExcel(appState.gudep, 'data-gudep-lampung'));
  container.querySelector('#btn-pdf-gudep')?.addEventListener('click', () =>
    exportToPDF('Daftar Gudep & Pangkalan SIT Lampung', ['Kode','Nama Gudep','Cabang','Jenjang','Anggota'], appState.gudep.map(g => [g.kode, g.nama, g.sakocab, g.jenjang, g.anggota]), 'gudep-lampung')
  );

  container.querySelectorAll('[data-edit-gudep]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-edit-gudep'));
      const item = appState.gudep.find(x => x.id === id);
      if (item) openGudepModal(item, container);
    });
  });

  container.querySelectorAll('[data-del-gudep]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-del-gudep'));
      if (!confirm('Hapus data Gudep ini?')) return;
      appState.gudep = appState.gudep.filter(x => x.id !== id);
      saveState('gudep', appState.gudep);
      render(container);
      showToast('Data Gudep dihapus.', 'info');
    });
  });
}

function openGudepModal(item, container) {
  const isEdit = Boolean(item);
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Data Gudep' : 'Tambah Gudep & Pangkalan'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-gudep" class="p-6 space-y-3 text-xs">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Kode Gudep</label><input name="kode" required value="${item?.kode || ''}" placeholder="18.01.021-022" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Sakocab</label>
          <select name="sakocab" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${['Bandar Lampung','Metro','Lampung Selatan','Lampung Tengah','Pringsewu'].map(c => `<option ${item?.sakocab === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div><label class="block font-bold mb-1">Nama Pangkalan / Sekolah SIT</label><input name="nama" required value="${item?.nama || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Jenjang</label><input name="jenjang" required value="${item?.jenjang || 'Siaga & Penggalang'}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Jumlah Anggota</label><input name="anggota" type="number" required value="${item?.anggota || 100}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Kamabigus</label><input name="kamabigus" value="${item?.kamabigus || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Status</label>
          <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            <option ${item?.status === 'Aktif' ? 'selected' : ''}>Aktif</option>
            <option ${item?.status === 'Perlu Update' ? 'selected' : ''}>Perlu Update</option>
          </select>
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan</button>
      </div>
    </form>
  `);

  document.getElementById('form-gudep').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      id: isEdit ? item.id : Date.now(),
      kode: fd.get('kode'),
      nama: fd.get('nama'),
      sakocab: fd.get('sakocab'),
      jenjang: fd.get('jenjang'),
      kamabigus: fd.get('kamabigus'),
      anggota: Number(fd.get('anggota')) || 0,
      status: fd.get('status'),
      lat: item?.lat || -5.39,
      lng: item?.lng || 105.26,
      akreditasi: item?.akreditasi || 'A'
    };
    if (isEdit) {
      appState.gudep = appState.gudep.map(x => x.id === item.id ? payload : x);
    } else {
      appState.gudep.unshift(payload);
    }
    saveState('gudep', appState.gudep);
    closeModal();
    render(container);
    showToast(isEdit ? 'Data Gudep diperbarui!' : 'Gudep baru ditambahkan!', 'success');
  });
}
