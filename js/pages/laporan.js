import { appState } from '../core/state.js';
import { exportToExcel, exportToPDF } from '../core/ui.js';

export function render(container) {
  container.innerHTML = `
    <div>
      <h1 class="text-xl font-extrabold text-brand-dark">Laporan & E-Letter</h1>
      <p class="text-xs text-slate-500">Unduh rekapitulasi resmi dalam format Excel (.xlsx) atau PDF (dimuat on-demand agar portal tetap ringan).</p>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-extrabold text-brand-dark text-sm">Rekap Data Gudep & Pangkalan</h3>
        <p class="text-xs text-slate-500">Ekspor seluruh data pangkalan lengkap dengan jumlah anggota dan status.</p>
        <div class="flex gap-2">
          <button id="rep-gudep-xls" class="px-4 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
          <button id="rep-gudep-pdf" class="px-4 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold">PDF</button>
        </div>
      </div>
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-extrabold text-brand-dark text-sm">Rekap Data Keanggotaan</h3>
        <p class="text-xs text-slate-500">Ekspor daftar anggota berdasarkan NTA, golongan, dan pangkalan.</p>
        <div class="flex gap-2">
          <button id="rep-ang-xls" class="px-4 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
          <button id="rep-ang-pdf" class="px-4 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold">PDF</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#rep-gudep-xls')?.addEventListener('click', () => exportToExcel(appState.gudep, 'rekap-gudep'));
  container.querySelector('#rep-gudep-pdf')?.addEventListener('click', () =>
    exportToPDF('Rekap Gudep SIT Lampung', ['Kode','Nama','Cabang','Anggota'], appState.gudep.map(g => [g.kode, g.nama, g.sakocab, g.anggota]), 'rekap-gudep')
  );
  container.querySelector('#rep-ang-xls')?.addEventListener('click', () => exportToExcel(appState.anggota, 'rekap-anggota'));
  container.querySelector('#rep-ang-pdf')?.addEventListener('click', () =>
    exportToPDF('Rekap Anggota SIT Lampung', ['NTA','Nama','Gudep','Golongan'], appState.anggota.map(a => [a.nta, a.nama, a.gudep, a.golongan]), 'rekap-anggota')
  );
}
