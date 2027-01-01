import { appState, saveState } from '../core/state.js';
import { openModal, closeModal, showToast, exportToExcel } from '../core/ui.js';

export const admTabConfig = {
  pendaftaran: { title: 'Formulir Pendaftaran', cols: ['Nama', 'TTL', 'Alamat', 'Orang Tua', 'Tanggal'], keys: ['nama', 'ttl', 'alamat', 'ortu', 'tanggal'] },
  induk: { title: 'Daftar Induk Anggota', cols: ['NTA', 'Nama', 'Golongan', 'Tgl Masuk', 'Regu'], keys: ['nta', 'nama', 'golongan', 'tglMasuk', 'regu'] },
  inventaris: { title: 'Inventaris Gudep', cols: ['Kode', 'Nama Barang', 'Jumlah', 'Kondisi', 'Lokasi'], keys: ['kode', 'barang', 'jumlah', 'kondisi', 'lokasi'] },
  tku: { title: 'Pencapaian TKU', cols: ['Nama', 'Tingkatan', 'Tgl Lantik', 'Penguji'], keys: ['nama', 'tingkatan', 'tglLantik', 'penguji'] },
  tkk: { title: 'Pencapaian TKK', cols: ['Nama', 'Jenis TKK', 'Tgl Lantik', 'Penguji'], keys: ['nama', 'jenis', 'tglLantik', 'penguji'] },
  bagan: { title: 'Bagan Organisasi', cols: ['Jabatan', 'Nama', 'Masa Bakti'], keys: ['jabatan', 'nama', 'masaBakti'] },
  logbook: { title: 'Log Book Peristiwa', cols: ['Tanggal', 'Peristiwa', 'Catatan'], keys: ['tanggal', 'peristiwa', 'catatan'] },
  kas: { title: 'Kas Gudep', cols: ['Tanggal', 'Uraian', 'Masuk (Rp)', 'Keluar (Rp)'], keys: ['tanggal', 'uraian', 'masuk', 'keluar'] },
  agenda: { title: 'Agenda Surat', cols: ['No Surat', 'Jenis', 'Perihal', 'Tujuan/Asal'], keys: ['noSurat', 'jenis', 'perihal', 'tujuan'] },
  ekspedisi: { title: 'Ekspedisi Surat', cols: ['Tanggal', 'No Surat', 'Penerima', 'Status/Paraf'], keys: ['tanggal', 'noSurat', 'penerima', 'paraf'] },
  notulen: { title: 'Notulen Rapat', cols: ['Tanggal', 'Agenda', 'Keputusan'], keys: ['tanggal', 'agenda', 'keputusan'] },
  tamu: { title: 'Buku Tamu', cols: ['Tanggal', 'Nama', 'Instansi', 'Keperluan'], keys: ['tanggal', 'nama', 'instansi', 'keperluan'] },
  hadir: { title: 'Hadir & Tabungan Regu', cols: ['Tanggal', 'Regu', 'Jml Hadir', 'Tabungan (Rp)'], keys: ['tanggal', 'regu', 'hadir', 'tabungan'] },
  mingguan: { title: 'Latihan Mingguan', cols: ['Tanggal', 'Materi', 'Pembina', 'Keterangan'], keys: ['tanggal', 'materi', 'pembina', 'keterangan'] },
  triwulan: { title: 'Program 3 Bulanan', cols: ['Periode', 'Program', 'Target', 'Status'], keys: ['periode', 'program', 'target', 'status'] },
  tahunan: { title: 'Program Tahunan', cols: ['Tahun', 'Program', 'Anggaran', 'Status'], keys: ['tahun', 'program', 'anggaran', 'status'] }
};

export function render(container) {
  const tab = appState.currentAdmTab || 'pendaftaran';
  const cfg = admTabConfig[tab] || admTabConfig.pendaftaran;
  const rows = (appState.admData[tab] || []).filter(r => !appState.searchQuery || JSON.stringify(r).toLowerCase().includes(appState.searchQuery));

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-extrabold text-brand-dark">Administrasi Gudep Online</h1>
        <p class="text-xs text-slate-500">16 buku administrasi standar Kwarnas dalam satu modul ringan.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button id="btn-adm-add" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
          <i data-lucide="plus" class="w-4 h-4"></i> Tambah Data
        </button>
        <button id="btn-adm-xls" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="file-spreadsheet" class="w-4 h-4"></i> Excel
        </button>
      </div>
    </div>

    <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
      ${Object.entries(admTabConfig).map(([k, v]) => `
        <button onclick="window.SIMAT.openAdmTab('${k}')" class="shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all ${tab === k ? 'bg-brand-dark text-amber-200 shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-red-50'}">
          ${v.title}
        </button>
      `).join('')}
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h2 class="text-sm font-extrabold text-brand-dark">${cfg.title}</h2>
        <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-brand-light text-brand-emerald">${rows.length} Data</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
            <tr>
              <th class="px-4 py-3 w-10">No</th>
              ${cfg.cols.map(c => `<th class="px-4 py-3">${c}</th>`).join('')}
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${rows.length ? rows.map((r, i) => `
              <tr class="hover:bg-amber-50/40">
                <td class="px-4 py-3 text-slate-400 font-mono">${i + 1}</td>
                ${cfg.keys.map(k => `<td class="px-4 py-3 font-medium text-slate-700">${r[k] ?? '-'}</td>`).join('')}
                <td class="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                  <button data-edit-adm="${r.id}" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold">Edit</button>
                  <button data-del-adm="${r.id}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold">Hapus</button>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="${cfg.cols.length + 2}" class="px-4 py-8 text-center text-slate-400">Belum ada data pada ${cfg.title}.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#btn-adm-add')?.addEventListener('click', () => openAdmModal(tab, cfg, null, container));
  container.querySelector('#btn-adm-xls')?.addEventListener('click', () => exportToExcel(appState.admData[tab] || [], `adm-${tab}`));

  container.querySelectorAll('[data-edit-adm]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-edit-adm'));
      const item = (appState.admData[tab] || []).find(x => x.id === id);
      if (item) openAdmModal(tab, cfg, item, container);
    });
  });

  container.querySelectorAll('[data-del-adm]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-del-adm'));
      if (!confirm('Hapus data ini?')) return;
      appState.admData[tab] = (appState.admData[tab] || []).filter(x => x.id !== id);
      saveState('admData', appState.admData);
      render(container);
      showToast('Data administrasi dihapus.', 'info');
    });
  });
}

function openAdmModal(tab, cfg, item, container) {
  const isEdit = Boolean(item);
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit' : 'Tambah'} ${cfg.title}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-adm" class="p-6 space-y-3 text-xs">
      ${cfg.keys.map((k, idx) => `
        <div>
          <label class="block font-bold text-slate-700 mb-1">${cfg.cols[idx]}</label>
          <input name="${k}" required value="${String(item?.[k] ?? '').replace(/"/g, '&quot;')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-brand-emerald" />
        </div>
      `).join('')}
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan</button>
      </div>
    </form>
  `);

  document.getElementById('form-adm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = { id: isEdit ? item.id : Date.now() };
    fd.forEach((v, k) => { payload[k] = v; });
    if (!appState.admData[tab]) appState.admData[tab] = [];
    if (isEdit) {
      appState.admData[tab] = appState.admData[tab].map(x => x.id === item.id ? payload : x);
    } else {
      appState.admData[tab].unshift(payload);
    }
    saveState('admData', appState.admData);
    closeModal();
    render(container);
    showToast('Data administrasi tersimpan!', 'success');
  });
}
