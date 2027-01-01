import { appState, saveState } from '../core/state.js';
import { openModal, closeModal, showToast } from '../core/ui.js';

export function renderKegiatan(container) {
  const rows = appState.kegiatan.filter(k => !appState.searchQuery || JSON.stringify(k).toLowerCase().includes(appState.searchQuery));
  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-extrabold text-brand-dark">Kegiatan & Event</h1>
        <p class="text-xs text-slate-500">Agenda kepramukaan tingkat Daerah dan Cabang.</p>
      </div>
      <div class="flex gap-2">
        <button id="btn-add-event" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="calendar-plus" class="w-4 h-4"></i> Buat Event
        </button>
        <button onclick="window.SIMAT.openQrModal()" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Presensi QR</button>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${rows.map(k => `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">${k.status}</span>
              <button data-del-ev="${k.id}" class="text-[11px] text-red-600 hover:underline font-semibold">Hapus</button>
            </div>
            <h3 class="text-base font-extrabold text-brand-dark mt-2">${k.nama}</h3>
            <p class="text-xs text-slate-500 mt-1">📍 ${k.lokasi} • 📅 ${k.tanggal}</p>
          </div>
          <div class="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
            <span class="font-bold text-brand-emerald">${k.peserta} Peserta</span>
            <span class="text-slate-500">${k.sakocab}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.querySelector('#btn-add-event')?.addEventListener('click', () => {
    openModal(`
      <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
        <h3 class="font-bold text-sm">Buat Agenda / Event Baru</h3>
        <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
      </div>
      <form id="form-event" class="p-6 space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Nama Kegiatan</label><input name="nama" required class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Tanggal</label><input name="tanggal" type="date" required class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
          <div><label class="block font-bold mb-1">Target Peserta</label><input name="peserta" type="number" required value="100" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        </div>
        <div><label class="block font-bold mb-1">Lokasi</label><input name="lokasi" required class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Terbitkan</button>
        </div>
      </form>
    `);
    document.getElementById('form-event').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      appState.kegiatan.unshift({
        id: Date.now(),
        nama: fd.get('nama'),
        tanggal: fd.get('tanggal'),
        lokasi: fd.get('lokasi'),
        sakocab: 'Semua',
        peserta: Number(fd.get('peserta')) || 0,
        status: 'Pendaftaran'
      });
      saveState('kegiatan', appState.kegiatan);
      closeModal();
      renderKegiatan(container);
      showToast('Agenda kegiatan diterbitkan!', 'success');
    });
  });

  container.querySelectorAll('[data-del-ev]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Hapus kegiatan ini?')) return;
      appState.kegiatan = appState.kegiatan.filter(x => x.id !== Number(btn.getAttribute('data-del-ev')));
      saveState('kegiatan', appState.kegiatan);
      renderKegiatan(container);
      showToast('Kegiatan dihapus.', 'info');
    });
  });
}

export function renderPerkemahan(container) {
  renderCards(container, 'Perkemahan', 'Manajemen tapak kemah, kontingen, dan jadwal Kemah Ukhuwah.', [
    { icon: 'tent', title: 'Kemah Ukhuwah Wilayah 2026', desc: '1.250 peserta terdaftar di Bumi Perkemahan Tahura.' },
    { icon: 'map-pin', title: 'Pemetaan Kapling & Tapak', desc: 'Zona Putra & Putri terpisah sesuai standar SIT.' },
    { icon: 'clipboard-check', title: 'Logistik & K3 Perkemahan', desc: 'Posko kesehatan, air bersih, dan tim keamanan siap.' }
  ]);
}

export function renderPembinaan(container) {
  renderCards(container, 'Pembinaan & E-SKU', 'Pelacakan pencapaian SKU, SKK, dan SPG secara digital.', [
    { icon: 'award', title: 'Siaga (Mula, Bantu, Tata)', desc: 'Progres pengujian digital oleh Yanda/Bunda.' },
    { icon: 'compass', title: 'Penggalang (Ramu, Rakit, Terap)', desc: 'Integrasi nilai Islami dan kecakapan hidup.' },
    { icon: 'star', title: 'Penegak (Bantara, Laksana)', desc: 'Pelantikan & rekam jejak proyek sosial.' }
  ]);
}

function renderCards(container, title, desc, cards) {
  container.innerHTML = `
    <div><h1 class="text-xl font-extrabold text-brand-dark">${title}</h1><p class="text-xs text-slate-500">${desc}</p></div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      ${cards.map(c => `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div class="w-10 h-10 rounded-xl bg-brand-light text-brand-emerald flex items-center justify-center"><i data-lucide="${c.icon}" class="w-5 h-5"></i></div>
          <div class="text-sm font-extrabold text-brand-dark">${c.title}</div>
          <div class="text-xs text-slate-500">${c.desc}</div>
        </div>
      `).join('')}
    </div>
  `;
}
