import { appState } from '../core/state.js';
import { loadExternalScript } from '../core/ui.js';

let charts = [];

export function cleanup() {
  charts.forEach(c => { try { c.destroy(); } catch {} });
  charts = [];
}

export async function render(container) {
  cleanup();
  const filteredGudep = appState.currentRegion === 'all'
    ? appState.gudep
    : appState.gudep.filter(g => g.sakocab === appState.currentRegion);
  const totalAnggota = filteredGudep.reduce((a, b) => a + Number(b.anggota || 0), 0);
  const aktifCount = filteredGudep.filter(g => g.status === 'Aktif').length;

  container.innerHTML = `
    <div class="rounded-3xl p-5 sm:p-6 text-white shadow-lg relative overflow-hidden" style="background: linear-gradient(135deg, #5C0A0A 0%, #B91C1C 60%, #F59E0B 100%);">
      <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
            <i data-lucide="sparkles" class="w-3 h-3"></i> Portal Terpadu SAKO SIT Lampung
          </div>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">Assalamu'alaikum, ${appState.currentUser?.nama || appState.currentRole}</h1>
          <p class="text-xs text-amber-100/90 max-w-xl">Pantau data pangkalan, keanggotaan, administrasi gudep, kegiatan, dan capaian karakter Islami se-Provinsi Lampung secara cepat & ringan.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button onclick="window.SIMAT.openAdmTab('pendaftaran')" class="px-4 py-2.5 rounded-xl bg-white text-brand-dark font-bold text-xs shadow hover:bg-amber-50 transition-all">Buka Adm. Gudep</button>
          <button onclick="window.SIMAT.openQrModal()" class="px-4 py-2.5 rounded-xl bg-amber-400/25 border border-amber-200/40 text-white font-bold text-xs hover:bg-amber-400/40 transition-all flex items-center gap-1.5">
            <i data-lucide="qr-code" class="w-4 h-4"></i> Scan QR
          </button>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      ${[
        { label: 'Total Pangkalan Gudep', val: filteredGudep.length, icon: 'school', sub: `${aktifCount} Gudep Aktif`, color: 'text-red-700 bg-red-50' },
        { label: 'Total Anggota Terdata', val: totalAnggota.toLocaleString('id-ID'), icon: 'users', sub: 'Siaga, Penggalang, Penegak', color: 'text-amber-700 bg-amber-50' },
        { label: 'Kegiatan & Event', val: appState.kegiatan.length, icon: 'calendar-days', sub: 'Tahun Ajaran 2026/2027', color: 'text-red-800 bg-red-100/60' },
        { label: 'Akreditasi A', val: filteredGudep.filter(g => g.akreditasi === 'A').length, icon: 'award', sub: 'Standar Kwarnas & SIT', color: 'text-amber-800 bg-amber-100/70' }
      ].map(k => `
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[11px] font-semibold text-slate-500 truncate">${k.label}</div>
            <div class="text-xl sm:text-2xl font-extrabold text-brand-dark mt-1">${k.val}</div>
            <div class="text-[10px] font-medium text-slate-400 mt-1 truncate">${k.sub}</div>
          </div>
          <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${k.color} flex items-center justify-center shrink-0">
            <i data-lucide="${k.icon}" class="w-4 h-4 sm:w-5 sm:h-5"></i>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-sm font-extrabold text-brand-dark">Sebaran Anggota per SAKO Cabang</h2>
          <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Live Chart</span>
        </div>
        <div class="h-64"><canvas id="chart-cabang"></canvas></div>
      </div>
      <div class="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <h2 class="text-sm font-extrabold text-brand-dark mb-4">Komposisi Golongan</h2>
        <div class="h-64 flex items-center justify-center"><canvas id="chart-golongan"></canvas></div>
      </div>
    </div>
  `;

  // Lazy-load Chart.js hanya ketika Dashboard dibuka
  try {
    if (!window.Chart) {
      await loadExternalScript('https://cdn.jsdelivr.net/npm/chart.js');
    }
    const ctx1 = document.getElementById('chart-cabang');
    if (ctx1 && window.Chart) {
      const grouped = {};
      appState.gudep.forEach(g => { grouped[g.sakocab] = (grouped[g.sakocab] || 0) + Number(g.anggota || 0); });
      charts.push(new window.Chart(ctx1, {
        type: 'bar',
        data: {
          labels: Object.keys(grouped),
          datasets: [{
            label: 'Jumlah Anggota',
            data: Object.values(grouped),
            backgroundColor: ['#991B1B', '#B91C1C', '#DC2626', '#D97706', '#F59E0B'],
            borderRadius: 8
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
      }));
    }

    const ctx2 = document.getElementById('chart-golongan');
    if (ctx2 && window.Chart) {
      charts.push(new window.Chart(ctx2, {
        type: 'doughnut',
        data: {
          labels: ['Siaga', 'Penggalang', 'Penegak'],
          datasets: [{
            data: [38, 44, 18],
            backgroundColor: ['#F59E0B', '#B91C1C', '#5C0A0A'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      }));
    }
  } catch (e) {
    console.warn('Chart.js gagal dimuat:', e);
  }
}
