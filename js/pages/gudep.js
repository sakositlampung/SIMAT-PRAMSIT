import { appState, saveState, getUserScope, getScopedGudep, getScopedAnggota, getScopedPembina } from '../core/state.js';
import {
  openModal,
  closeModal,
  showToast,
  openSmartIdModal,
  exportToExcel,
  exportToPDF,
  refreshIcons,
  loadExternalScript
} from '../core/ui.js';

let activeJenjangTab = 'all';
let activeRekapTab = 'anggota';
let selectedAnggotaGudep = null;
let selectedPembinaGudep = null;
let gudepCharts = [];

export function cleanup() {
  gudepCharts.forEach(c => {
    try { c.destroy(); } catch {}
  });
  gudepCharts = [];
}

const JENJANG_META = [
  {
    key: 'Pra Siaga',
    label: 'Pra Siaga',
    sub: 'PAUDIT / TKIT',
    icon: 'baby',
    cardBg: 'bg-pink-50 text-pink-700 border-pink-200',
    chartColor: '#DB2777'
  },
  {
    key: 'Siaga',
    label: 'Siaga',
    sub: 'SDIT (7–10 Thn)',
    icon: 'sun',
    cardBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    chartColor: '#059669'
  },
  {
    key: 'Penggalang',
    label: 'Penggalang',
    sub: 'SDIT / SMPIT (11–15 Thn)',
    icon: 'compass',
    cardBg: 'bg-red-50 text-red-700 border-red-200',
    chartColor: '#B91C1C'
  },
  {
    key: 'Penegak',
    label: 'Penegak',
    sub: 'SMAIT / SMKIT (16–20 Thn)',
    icon: 'shield',
    cardBg: 'bg-amber-50 text-amber-700 border-amber-200',
    chartColor: '#D97706'
  },
  {
    key: 'Garuda',
    label: 'Garuda',
    sub: 'Pramuka Garuda',
    icon: 'award',
    cardBg: 'bg-purple-50 text-purple-700 border-purple-200',
    chartColor: '#7C3AED'
  }
];

function matchJenjang(gudep, targetKey) {
  if (targetKey === 'all') return true;
  if (targetKey === 'Garuda') return Number(gudep.garuda || 0) > 0;
  const val = String(gudep.jenjang || '').toLowerCase();
  if (targetKey === 'Pra Siaga') return val.includes('pra siaga') || val.includes('paud') || val.includes('tk');
  if (targetKey === 'Siaga') return val.includes('siaga') && !val.startsWith('pra siaga');
  if (targetKey === 'Penggalang') return val.includes('penggalang');
  if (targetKey === 'Penegak') return val.includes('penegak');
  return true;
}

function renderSubMenuBar(activeTab) {
  const tabs = [
    { key: 'pangkalan', label: 'Dashboard', icon: 'layout-dashboard' },
    { key: 'anggota', label: 'Data Anggota', icon: 'users' },
    { key: 'pembina', label: 'Data Pembina', icon: 'user-check' }
  ];
  return `
    <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-slate-200">
      ${tabs.map(t => {
        const active = activeTab === t.key;
        return `
          <button data-gudep-view="${t.key}" class="shrink-0 px-4 py-2 rounded-t-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
            active
              ? 'bg-brand-dark text-amber-200 shadow-sm'
              : 'bg-white border border-b-0 border-slate-200 text-slate-600 hover:bg-red-50'
          }">
            <i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i>
            <span>${t.label}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export async function render(container) {
  cleanup();
  const activeTab = appState.currentGudepTab || 'pangkalan';

  // Sinkron highlight submenu di sidebar
  document.querySelectorAll('[data-gudep-sub]').forEach(el => {
    const isMatch = el.getAttribute('data-gudep-sub') === activeTab;
    el.classList.toggle('bg-white/15', isMatch);
    el.classList.toggle('text-white', isMatch);
    el.classList.toggle('font-bold', isMatch);
  });

  if (activeTab === 'anggota') {
    if (selectedAnggotaGudep) {
      renderAnggotaDetailByGudep(container, selectedAnggotaGudep);
    } else {
      renderAnggotaPangkalanList(container);
    }
    injectGudepImportButtons(container);
    refreshIcons();
    return;
  }

  if (activeTab === 'pembina') {
    if (selectedPembinaGudep) {
      renderPembinaDetailByGudep(container, selectedPembinaGudep);
    } else {
      renderPembinaSummaryView(container);
    }
    injectGudepImportButtons(container);
    refreshIcons();
    return;
  }

  await renderDashboardGudepView(container);
  injectGudepImportButtons(container);
  refreshIcons();
}

function bindSubViewSwitchers(container) {
  container.querySelectorAll('[data-gudep-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.currentGudepTab = btn.getAttribute('data-gudep-view');
      selectedAnggotaGudep = null;
      selectedPembinaGudep = null;
      render(container);
    });
  });
}

// =====================================================================
// VIEW 1: DASHBOARD GUDEP (5 STAT CARD + GRAFIK + REKAP PER DAERAH)
// =====================================================================
async function renderDashboardGudepView(container) {
  const baseRows = appState.gudep.filter(g =>
    (appState.currentRegion === 'all' || g.sakocab === appState.currentRegion) &&
    (!appState.searchQuery || JSON.stringify(g).toLowerCase().includes(appState.searchQuery))
  );

  // Hitung rekap per daerah (Kota / Kabupaten)
  const daerahMap = {};
  baseRows.forEach(g => {
    const key = g.sakocab || 'Lainnya';
    if (!daerahMap[key]) {
      daerahMap[key] = { daerah: key, praSiaga: 0, siaga: 0, penggalang: 0, penegak: 0, garuda: 0, total: 0 };
    }
    const ang = Number(g.anggota || 0);
    const grd = Number(g.garuda || 0);
    const j = String(g.jenjang || '').toLowerCase();

    if (j.includes('pra siaga') || j.includes('paud') || j.includes('tk')) {
      daerahMap[key].praSiaga += ang;
    } else if (j.includes('siaga') && j.includes('penggalang')) {
      const half = Math.round(ang / 2);
      daerahMap[key].siaga += half;
      daerahMap[key].penggalang += (ang - half);
    } else if (j.includes('siaga')) {
      daerahMap[key].siaga += ang;
    } else if (j.includes('penggalang')) {
      daerahMap[key].penggalang += ang;
    } else if (j.includes('penegak')) {
      daerahMap[key].penegak += ang;
    }
    daerahMap[key].garuda += grd;
    daerahMap[key].total += ang;
  });

  const rekapRows = Object.values(daerahMap);

  // Hitung rekap Pembina per daerah (Kota / Kabupaten)
  const pembinaDaerahMap = {};
  Object.keys(daerahMap).forEach(k => {
    pembinaDaerahMap[k] = { daerah: k, belumKmd: 0, kmd: 0, kml: 0, kpd: 0, kpl: 0, total: 0 };
  });
  const scopedPembina = (appState.pembina || []).filter(p =>
    (appState.currentRegion === 'all' || p.sakocab === appState.currentRegion)
  );
  scopedPembina.forEach(p => {
    const key = p.sakocab || 'Lainnya';
    if (!pembinaDaerahMap[key]) {
      pembinaDaerahMap[key] = { daerah: key, belumKmd: 0, kmd: 0, kml: 0, kpd: 0, kpl: 0, total: 0 };
    }
    const k = String(p.kualifikasi || '').toUpperCase();
    if (k === 'KMD') pembinaDaerahMap[key].kmd += 1;
    else if (k === 'KML') pembinaDaerahMap[key].kml += 1;
    else if (k === 'KPD') pembinaDaerahMap[key].kpd += 1;
    else if (k === 'KPL') pembinaDaerahMap[key].kpl += 1;
    else pembinaDaerahMap[key].belumKmd += 1;
    pembinaDaerahMap[key].total += 1;
  });
  const rekapPembinaRows = Object.values(pembinaDaerahMap);

  container.innerHTML = `
    <div class="space-y-4">
      ${renderSubMenuBar('pangkalan')}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-extrabold text-brand-dark">Dashboard Gudep & Pangkalan</h1>
          <p class="text-xs text-slate-500">Statistik per jenjang (termasuk Garuda), grafik sebaran, dan rekap per Kota/Kabupaten se-Lampung.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btn-add-gudep" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="plus" class="w-4 h-4"></i> Tambah Gudep
          </button>
          <button id="btn-xls-rekap" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
          <button id="btn-pdf-rekap" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold">PDF</button>
        </div>
      </div>

      <!-- 5 Stat Cards (Pra Siaga, Siaga, Penggalang, Penegak, Garuda) -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        ${JENJANG_META.map(m => {
          const matched = baseRows.filter(g => matchJenjang(g, m.key));
          const valCount = m.key === 'Garuda'
            ? baseRows.reduce((acc, cur) => acc + Number(cur.garuda || 0), 0)
            : matched.length;
          const unitLabel = m.key === 'Garuda' ? 'Anggota' : 'Gudep';
          const subText = m.key === 'Garuda'
            ? `${matched.length} Pangkalan • ${m.sub}`
            : `${matched.reduce((acc, cur) => acc + Number(cur.anggota || 0), 0).toLocaleString('id-ID')} Anggota • ${m.sub}`;
          return `
            <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[11px] font-bold text-slate-500 truncate">${m.label}</div>
                <div class="text-xl sm:text-2xl font-extrabold text-brand-dark mt-1">${valCount.toLocaleString('id-ID')} <span class="text-[10px] font-semibold text-slate-400">${unitLabel}</span></div>
                <div class="text-[10px] font-medium text-slate-400 mt-1 truncate">${subText}</div>
              </div>
              <div class="w-9 h-9 rounded-xl border ${m.cardBg} flex items-center justify-center shrink-0">
                <i data-lucide="${m.icon}" class="w-4 h-4"></i>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Grafik & Diagram Data Gudep -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h2 class="text-sm font-extrabold text-brand-dark">Grafik Sebaran Anggota per SAKO Cabang</h2>
              <p class="text-[11px] text-slate-400">Total anggota aktif berdasarkan pangkalan terdata</p>
            </div>
            <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Bar Chart</span>
          </div>
          <div class="h-60"><canvas id="chart-gudep-bar"></canvas></div>
        </div>
        <div class="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h2 class="text-sm font-extrabold text-brand-dark">Diagram Pangkalan per Jenjang & Garuda</h2>
              <p class="text-[11px] text-slate-400">Proporsi Pra Siaga, Siaga, Penggalang, Penegak & Garuda</p>
            </div>
            <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-800 border border-red-200">Doughnut</span>
          </div>
          <div class="h-60 flex items-center justify-center"><canvas id="chart-gudep-pie"></canvas></div>
        </div>
      </div>

      <!-- Tabel Data Rekap Perjenjang & Per Daerah (2 Tab: Data Anggota & Pembina) -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-extrabold text-brand-dark">Data Rekap Perjenjang dan Per Daerah</h2>
            <p class="text-[11px] text-slate-400">${activeRekapTab === 'anggota' ? 'Persebaran Anggota Pramuka (Pra Siaga, Siaga, Penggalang, Penegak, Garuda) per Kota/Kabupaten' : 'Persebaran Kualifikasi Pembina (Belum KMD, KMD, KML, KPD, KPL) per Kota/Kabupaten'}</p>
          </div>
          <div class="flex items-center gap-2">
            <div class="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button data-rekap-tab="anggota" class="px-3 py-1.5 rounded-lg transition-all ${activeRekapTab === 'anggota' ? 'bg-brand-dark text-amber-200 shadow-xs' : 'text-slate-600 hover:text-brand-dark'}">Data Anggota</button>
              <button data-rekap-tab="pembina" class="px-3 py-1.5 rounded-lg transition-all ${activeRekapTab === 'pembina' ? 'bg-brand-dark text-amber-200 shadow-xs' : 'text-slate-600 hover:text-brand-dark'}">Pembina</button>
            </div>
            <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-brand-light text-brand-emerald">${(activeRekapTab === 'anggota' ? rekapRows : rekapPembinaRows).length} Kota/Kab</span>
          </div>
        </div>
        ${activeRekapTab === 'anggota' ? `
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
                <tr>
                  <th class="px-4 py-3 w-12">No</th>
                  <th class="px-4 py-3">Nama Kota / Kabupaten</th>
                  <th class="px-4 py-3 text-right">Pra Siaga</th>
                  <th class="px-4 py-3 text-right">Siaga</th>
                  <th class="px-4 py-3 text-right">Penggalang</th>
                  <th class="px-4 py-3 text-right">Penegak</th>
                  <th class="px-4 py-3 text-right">Garuda</th>
                  <th class="px-4 py-3 text-right">Total Anggota</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${rekapRows.length ? rekapRows.map((r, i) => `
                  <tr class="hover:bg-amber-50/40">
                    <td class="px-4 py-3 font-mono text-slate-500">${i + 1}</td>
                    <td class="px-4 py-3 font-bold text-brand-dark">${r.daerah}</td>
                    <td class="px-4 py-3 text-right font-semibold text-pink-700">${r.praSiaga.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-semibold text-emerald-700">${r.siaga.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-semibold text-red-700">${r.penggalang.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-semibold text-amber-700">${r.penegak.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-bold text-purple-700">${r.garuda.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-extrabold text-brand-dark">${r.total.toLocaleString('id-ID')}</td>
                  </tr>
                `).join('') : `<tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">Belum ada data rekap daerah.</td></tr>`}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
                <tr>
                  <th class="px-4 py-3 w-12">No</th>
                  <th class="px-4 py-3">Nama Kota / Kabupaten</th>
                  <th class="px-4 py-3 text-right">Belum KMD</th>
                  <th class="px-4 py-3 text-right">KMD</th>
                  <th class="px-4 py-3 text-right">KML</th>
                  <th class="px-4 py-3 text-right">KPD</th>
                  <th class="px-4 py-3 text-right">KPL</th>
                  <th class="px-4 py-3 text-right">Total Pembina</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${rekapPembinaRows.length ? rekapPembinaRows.map((r, i) => `
                  <tr class="hover:bg-amber-50/40">
                    <td class="px-4 py-3 font-mono text-slate-500">${i + 1}</td>
                    <td class="px-4 py-3 font-bold text-brand-dark">${r.daerah}</td>
                    <td class="px-4 py-3 text-right font-semibold text-slate-600">${r.belumKmd.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-semibold text-emerald-700">${r.kmd.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-semibold text-blue-700">${r.kml.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-semibold text-amber-700">${r.kpd.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-bold text-purple-700">${r.kpl.toLocaleString('id-ID')}</td>
                    <td class="px-4 py-3 text-right font-extrabold text-brand-dark">${r.total.toLocaleString('id-ID')}</td>
                  </tr>
                `).join('') : `<tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">Belum ada data rekap pembina.</td></tr>`}
              </tbody>
            </table>
          </div>
        `}
      </div>
    </div>
  `;

  bindSubViewSwitchers(container);

  container.querySelector('#btn-add-gudep')?.addEventListener('click', () => openGudepModal(null, container));
  container.querySelectorAll('[data-rekap-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeRekapTab = btn.getAttribute('data-rekap-tab');
      renderDashboardGudepView(container);
    });
  });

  container.querySelector('#btn-xls-rekap')?.addEventListener('click', () => {
    if (activeRekapTab === 'pembina') {
      exportToExcel(rekapPembinaRows, 'rekap-pembina-per-daerah-lampung');
    } else {
      exportToExcel(rekapRows, 'rekap-anggota-per-daerah-lampung');
    }
  });
  container.querySelector('#btn-pdf-rekap')?.addEventListener('click', () =>
    exportToPDF(
      'Data Rekap Perjenjang & Per Daerah — SAKO SIT Lampung',
      ['No', 'Kota / Kabupaten', 'Pra Siaga', 'Siaga', 'Penggalang', 'Penegak', 'Garuda', 'Total'],
      rekapRows.map((r, i) => [i + 1, r.daerah, r.praSiaga, r.siaga, r.penggalang, r.penegak, r.garuda, r.total]),
      'rekap-perjenjang-daerah'
    )
  );

  refreshIcons();
  await renderGudepCharts(baseRows);
}

async function renderGudepCharts(baseRows) {
  try {
    if (!window.Chart) {
      await loadExternalScript('https://cdn.jsdelivr.net/npm/chart.js');
    }
    const barCanvas = document.getElementById('chart-gudep-bar');
    if (barCanvas && window.Chart) {
      const byCabang = {};
      baseRows.forEach(g => {
        byCabang[g.sakocab] = (byCabang[g.sakocab] || 0) + Number(g.anggota || 0);
      });
      gudepCharts.push(new window.Chart(barCanvas, {
        type: 'bar',
        data: {
          labels: Object.keys(byCabang),
          datasets: [{
            label: 'Total Anggota',
            data: Object.values(byCabang),
            backgroundColor: ['#991B1B', '#B91C1C', '#DC2626', '#D97706', '#F59E0B'],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } }
        }
      }));
    }

    const pieCanvas = document.getElementById('chart-gudep-pie');
    if (pieCanvas && window.Chart) {
      const counts = JENJANG_META.map(m => baseRows.filter(g => matchJenjang(g, m.key)).length);
      gudepCharts.push(new window.Chart(pieCanvas, {
        type: 'doughnut',
        data: {
          labels: JENJANG_META.map(m => m.label),
          datasets: [{
            data: counts,
            backgroundColor: JENJANG_META.map(m => m.chartColor),
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } }
        }
      }));
    }
  } catch (e) {
    console.warn('Chart.js gagal dimuat:', e);
  }
}

// =====================================================================
// VIEW 2A: DATA ANGGOTA -> DAFTAR PANGKALAN SEMUA JENJANG + ICON DETIL
// =====================================================================
function renderAnggotaPangkalanList(container) {
  const baseRows = appState.gudep.filter(g =>
    (appState.currentRegion === 'all' || g.sakocab === appState.currentRegion) &&
    (!appState.searchQuery || JSON.stringify(g).toLowerCase().includes(appState.searchQuery))
  );
  const rows = baseRows.filter(g => matchJenjang(g, activeJenjangTab));

  container.innerHTML = `
    <div class="space-y-4">
      ${renderSubMenuBar('anggota')}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-extrabold text-brand-dark">Data Anggota — Daftar Pangkalan</h1>
          <p class="text-xs text-slate-500">Pilih pangkalan/gudep lalu klik ikon <b>Detil</b> untuk melihat data anggota khusus sekolah tersebut.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btn-add-gudep" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="plus" class="w-4 h-4"></i> Tambah Gudep
          </button>
          <button id="btn-xls-gudep" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
          <button id="btn-pdf-gudep" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold">PDF</button>
        </div>
      </div>

      <!-- Tab Filter Jenjang -->
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button data-jenjang-tab="all" class="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeJenjangTab === 'all' ? 'bg-brand-dark text-amber-200 shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-red-50'}">
          <i data-lucide="layers" class="w-3.5 h-3.5"></i>
          <span>Semua Jenjang</span>
          <span class="px-1.5 py-0.5 rounded-md text-[10px] ${activeJenjangTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}">${baseRows.length}</span>
        </button>
        ${JENJANG_META.map(m => {
          const count = baseRows.filter(g => matchJenjang(g, m.key)).length;
          const active = activeJenjangTab === m.key;
          return `
            <button data-jenjang-tab="${m.key}" class="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${active ? 'bg-brand-dark text-amber-200 shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-red-50'}">
              <i data-lucide="${m.icon}" class="w-3.5 h-3.5"></i>
              <span>${m.label}</span>
              <span class="px-1.5 py-0.5 rounded-md text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}">${count}</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Tabel Daftar Pangkalan — Semua Jenjang -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 class="text-sm font-extrabold text-brand-dark">
            Daftar Pangkalan — ${activeJenjangTab === 'all' ? 'Semua Jenjang' : 'Jenjang ' + activeJenjangTab}
          </h2>
          <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-brand-light text-brand-emerald">${rows.length} Pangkalan</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3">Kode Gudep</th>
                <th class="px-4 py-3">Nama Pangkalan</th>
                <th class="px-4 py-3">Sakocab</th>
                <th class="px-4 py-3">Jenjang</th>
                <th class="px-4 py-3">Anggota</th>
                <th class="px-4 py-3">Garuda</th>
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
                  <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-900 font-semibold text-[11px]">${g.jenjang}</span></td>
                  <td class="px-4 py-3 font-bold">${g.anggota}</td>
                  <td class="px-4 py-3 font-bold text-purple-700">${g.garuda || 0}</td>
                  <td class="px-4 py-3">
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${g.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${g.status}</span>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button data-detail-anggota-gudep="${g.nama}" title="Lihat Detil Keanggotaan Pangkalan" class="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                        <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-edit-gudep="${g.id}" title="Edit Gudep" class="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-del-gudep="${g.id}" title="Hapus Gudep" class="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">Belum ada data Gudep untuk jenjang <b>${activeJenjangTab}</b>.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindSubViewSwitchers(container);

  container.querySelectorAll('[data-jenjang-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeJenjangTab = btn.getAttribute('data-jenjang-tab');
      renderAnggotaPangkalanList(container);
    });
  });

  container.querySelectorAll('[data-detail-anggota-gudep]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedAnggotaGudep = btn.getAttribute('data-detail-anggota-gudep');
      renderAnggotaDetailByGudep(container, selectedAnggotaGudep);
    });
  });

  container.querySelector('#btn-add-gudep')?.addEventListener('click', () => openGudepModal(null, container));
  container.querySelector('#btn-xls-gudep')?.addEventListener('click', () =>
    exportToExcel(rows, `data-gudep-${activeJenjangTab.toLowerCase().replace(/\s+/g, '-')}`)
  );
  container.querySelector('#btn-pdf-gudep')?.addEventListener('click', () =>
    exportToPDF(
      `Daftar Gudep & Pangkalan (${activeJenjangTab === 'all' ? 'Semua Jenjang' : activeJenjangTab})`,
      ['Kode', 'Nama Gudep', 'Cabang', 'Jenjang', 'Anggota', 'Garuda'],
      rows.map(g => [g.kode, g.nama, g.sakocab, g.jenjang, g.anggota, g.garuda || 0]),
      'gudep-lampung'
    )
  );

  container.querySelectorAll('[data-edit-gudep]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = appState.gudep.find(x => x.id === Number(btn.getAttribute('data-edit-gudep')));
      if (item) openGudepModal(item, container);
    });
  });

  container.querySelectorAll('[data-del-gudep]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-del-gudep'));
      if (!confirm('Hapus data Gudep ini?')) return;
      appState.gudep = appState.gudep.filter(x => x.id !== id);
      saveState('gudep', appState.gudep);
      renderAnggotaPangkalanList(container);
      showToast('Data Gudep dihapus.', 'info');
    });
  });

  refreshIcons();
}

// =====================================================================
// VIEW 2B: DETIL KEANGGOTAAN KHUSUS 1 GUDEP / PANGKALAN
// =====================================================================
function renderAnggotaDetailByGudep(container, gudepName) {
  const gudepObj = appState.gudep.find(g => g.nama === gudepName);
  const rows = appState.anggota.filter(a =>
    a.gudep === gudepName &&
    (!appState.searchQuery || JSON.stringify(a).toLowerCase().includes(appState.searchQuery))
  );

  container.innerHTML = `
    <div class="space-y-4">
      ${renderSubMenuBar('anggota')}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-start gap-3">
          <button id="btn-back-anggota-gudep" class="mt-0.5 p-2 rounded-xl bg-white border border-slate-200 hover:bg-red-50 text-brand-dark shadow-xs" title="Kembali ke Daftar Pangkalan">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
          </button>
          <div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-brand-emerald">Detil Keanggotaan Pangkalan</div>
            <h1 class="text-xl font-extrabold text-brand-dark">${gudepName}</h1>
            <p class="text-xs text-slate-500">Kode Gudep: <b>${gudepObj?.kode || '-'}</b> • ${gudepObj?.sakocab || '-'} • ${rows.length} anggota terdata</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btn-add-anggota-gudep" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
            <i data-lucide="user-plus" class="w-4 h-4"></i> Tambah Anggota
          </button>
          <button id="btn-xls-anggota-gudep" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Export Excel</button>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3">NTA</th>
                <th class="px-4 py-3">Nama Lengkap</th>
                <th class="px-4 py-3">Golongan</th>
                <th class="px-4 py-3">Tingkatan</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${rows.length ? rows.map(a => `
                <tr class="hover:bg-amber-50/40">
                  <td class="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">${a.nta}</td>
                  <td class="px-4 py-3 font-bold text-brand-dark">${a.nama}</td>
                  <td class="px-4 py-3">${a.golongan}</td>
                  <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 font-semibold">${a.tingkatan}</span></td>
                  <td class="px-4 py-3"><span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">${a.status || 'Aktif'}</span></td>
                  <td class="px-4 py-3 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button data-idcard-g="${a.id}" title="Smart ID Card" class="p-1.5 rounded-lg bg-brand-dark text-amber-200 hover:opacity-90">
                        <i data-lucide="id-card" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-edit-ang-g="${a.id}" title="Edit Anggota" class="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-del-ang-g="${a.id}" title="Hapus Anggota" class="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Belum ada data anggota pada pangkalan <b>${gudepName}</b>.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindSubViewSwitchers(container);

  container.querySelector('#btn-back-anggota-gudep')?.addEventListener('click', () => {
    selectedAnggotaGudep = null;
    renderAnggotaPangkalanList(container);
  });

  container.querySelector('#btn-add-anggota-gudep')?.addEventListener('click', () =>
    openAnggotaGudepModal(null, gudepName, gudepObj?.sakocab || 'Bandar Lampung', container)
  );
  container.querySelector('#btn-xls-anggota-gudep')?.addEventListener('click', () =>
    exportToExcel(rows, `anggota-${gudepName.toLowerCase().replace(/\s+/g, '-')}`)
  );

  container.querySelectorAll('[data-idcard-g]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = appState.anggota.find(x => x.id === Number(btn.getAttribute('data-idcard-g')));
      if (a) openSmartIdModal(a.nama, a.nta, a.golongan);
    });
  });

  container.querySelectorAll('[data-edit-ang-g]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = appState.anggota.find(x => x.id === Number(btn.getAttribute('data-edit-ang-g')));
      if (a) openAnggotaGudepModal(a, gudepName, gudepObj?.sakocab || a.sakocab, container);
    });
  });

  container.querySelectorAll('[data-del-ang-g]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Hapus anggota ini?')) return;
      appState.anggota = appState.anggota.filter(x => x.id !== Number(btn.getAttribute('data-del-ang-g')));
      saveState('anggota', appState.anggota);
      renderAnggotaDetailByGudep(container, gudepName);
      showToast('Data anggota dihapus.', 'info');
    });
  });

  refreshIcons();
}

function openAnggotaGudepModal(item, gudepName, sakocab, container) {
  const isEdit = Boolean(item);
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Anggota' : 'Tambah Anggota'} — ${gudepName}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-anggota-gudep" class="p-6 space-y-3 text-xs">
      <div><label class="block font-bold mb-1">Nama Lengkap</label><input name="nama" required value="${item?.nama || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">NTA</label><input name="nta" required value="${item?.nta || '18.01.2026.' + Math.floor(1000 + Math.random()*9000)}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Pangkalan / Gudep</label><input name="gudep" readonly value="${gudepName}" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold" /></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Golongan</label>
          <select name="golongan" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${['Pra Siaga','Siaga','Penggalang','Penegak','Garuda'].map(g => `<option ${item?.golongan === g ? 'selected' : ''}>${g}</option>`).join('')}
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

  document.getElementById('form-anggota-gudep').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      id: isEdit ? item.id : Date.now(),
      nta: fd.get('nta'),
      nama: fd.get('nama'),
      gudep: gudepName,
      sakocab: sakocab,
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
    renderAnggotaDetailByGudep(container, gudepName);
    showToast(isEdit ? 'Data anggota diperbarui!' : 'Anggota baru ditambahkan!', 'success');
  });
}

// =====================================================================
// VIEW 3A: DATA PEMBINA -> RINGKASAN PER GUDEP (KUALIFIKASI + ICON DETIL)
// =====================================================================
function renderPembinaSummaryView(container) {
  const gudepRows = appState.gudep.filter(g =>
    (appState.currentRegion === 'all' || g.sakocab === appState.currentRegion) &&
    (!appState.searchQuery || JSON.stringify(g).toLowerCase().includes(appState.searchQuery))
  );
  const allPembina = appState.pembina || [];

  const summaryRows = gudepRows.map(g => {
    const pList = allPembina.filter(p => p.gudep === g.nama);
    const countKual = (k) => pList.filter(p => String(p.kualifikasi || '').toUpperCase() === k).length;
    const belumKmd = pList.filter(p => {
      const k = String(p.kualifikasi || '').toUpperCase();
      return !['KMD', 'KML', 'KPD', 'KPL'].includes(k);
    }).length;
    return {
      gudep: g,
      belumKmd,
      kmd: countKual('KMD'),
      kml: countKual('KML'),
      kpd: countKual('KPD'),
      kpl: countKual('KPL'),
      totalPembina: pList.length
    };
  });

  container.innerHTML = `
    <div class="space-y-4">
      ${renderSubMenuBar('pembina')}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-extrabold text-brand-dark">Data Pembina — Ringkasan per Gudep & Pangkalan</h1>
          <p class="text-xs text-slate-500">Rekap kualifikasi Pembina (Belum KMD, KMD, KML, KPD, KPL) per pangkalan. Klik ikon <b>Detil</b> untuk melihat daftar pembina.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btn-add-pembina-quick" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="user-plus" class="w-4 h-4"></i> Tambah Pembina
          </button>
          <button id="btn-xls-pembina-sum" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3">No. Gudep</th>
                <th class="px-4 py-3">Nama Gudep & Pangkalan</th>
                <th class="px-4 py-3">Jumlah Kualifikasi (Belum KMD / KMD / KML / KPD / KPL)</th>
                <th class="px-4 py-3">No. HP Ka.Gudep</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${summaryRows.length ? summaryRows.map(s => `
                <tr class="hover:bg-amber-50/40">
                  <td class="px-4 py-3 font-mono font-semibold text-slate-600 whitespace-nowrap">${s.gudep.kode}</td>
                  <td class="px-4 py-3">
                    <div class="font-bold text-brand-dark">${s.gudep.nama}</div>
                    <div class="text-[10px] text-slate-400">${s.gudep.sakocab} • ${s.totalPembina} Pembina</div>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex flex-wrap gap-1 text-[10px] font-bold">
                      <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600" title="Belum KMD">Belum: ${s.belumKmd}</span>
                      <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200" title="KMD">KMD: ${s.kmd}</span>
                      <span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200" title="KML">KML: ${s.kml}</span>
                      <span class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200" title="KPD">KPD: ${s.kpd}</span>
                      <span class="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200" title="KPL">KPL: ${s.kpl}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3 font-mono text-[11px] whitespace-nowrap">${s.gudep.noHpKaGudep || '-'}</td>
                  <td class="px-4 py-3">
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${s.gudep.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${s.gudep.status}</span>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button data-detail-pembina-gudep="${s.gudep.nama}" title="Lihat Detil Pembina Pangkalan" class="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                        <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-edit-gudep-p="${s.gudep.id}" title="Edit Gudep" class="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-del-gudep-p="${s.gudep.id}" title="Hapus Gudep" class="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Belum ada data Gudep & Pembina.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindSubViewSwitchers(container);

  container.querySelector('#btn-add-pembina-quick')?.addEventListener('click', () => openPembinaModal(null, null, container));
  container.querySelector('#btn-xls-pembina-sum')?.addEventListener('click', () =>
    exportToExcel(
      summaryRows.map(s => ({
        no_gudep: s.gudep.kode,
        nama_pangkalan: s.gudep.nama,
        belum_kmd: s.belumKmd,
        kmd: s.kmd,
        kml: s.kml,
        kpd: s.kpd,
        kpl: s.kpl,
        no_hp_kagudep: s.gudep.noHpKaGudep || '-',
        status: s.gudep.status
      })),
      'ringkasan-pembina-per-gudep'
    )
  );

  container.querySelectorAll('[data-detail-pembina-gudep]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedPembinaGudep = btn.getAttribute('data-detail-pembina-gudep');
      renderPembinaDetailByGudep(container, selectedPembinaGudep);
    });
  });

  container.querySelectorAll('[data-edit-gudep-p]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = appState.gudep.find(x => x.id === Number(btn.getAttribute('data-edit-gudep-p')));
      if (item) openGudepModal(item, container);
    });
  });

  container.querySelectorAll('[data-del-gudep-p]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-del-gudep-p'));
      if (!confirm('Hapus data Gudep ini?')) return;
      appState.gudep = appState.gudep.filter(x => x.id !== id);
      saveState('gudep', appState.gudep);
      renderPembinaSummaryView(container);
      showToast('Data Gudep dihapus.', 'info');
    });
  });

  refreshIcons();
}

// =====================================================================
// VIEW 3B: DETIL DATA PEMBINA PER GUDEP / PANGKALAN
// =====================================================================
function renderPembinaDetailByGudep(container, gudepName) {
  const gudepObj = appState.gudep.find(g => g.nama === gudepName);
  const allPembina = appState.pembina || [];
  const rows = allPembina.filter(p =>
    p.gudep === gudepName &&
    (!appState.searchQuery || JSON.stringify(p).toLowerCase().includes(appState.searchQuery))
  );

  container.innerHTML = `
    <div class="space-y-4">
      ${renderSubMenuBar('pembina')}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-start gap-3">
          <button id="btn-back-pembina-gudep" class="mt-0.5 p-2 rounded-xl bg-white border border-slate-200 hover:bg-red-50 text-brand-dark shadow-xs" title="Kembali ke Ringkasan Pembina">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
          </button>
          <div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-brand-emerald">Detil Data Pembina Pangkalan</div>
            <h1 class="text-xl font-extrabold text-brand-dark">${gudepName}</h1>
            <p class="text-xs text-slate-500">No. Gudep: <b>${gudepObj?.kode || '-'}</b> • ${gudepObj?.sakocab || '-'} • ${rows.length} Pembina</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btn-add-pembina" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="user-plus" class="w-4 h-4"></i> Tambah Pembina
          </button>
          <button id="btn-xls-pembina" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
          <button id="btn-pdf-pembina" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold">PDF</button>
        </div>
      </div>

      <!-- Tabel Data Pembina Khusus Pangkalan -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3">NTA</th>
                <th class="px-4 py-3">Nama Pembina</th>
                <th class="px-4 py-3">Jabatan</th>
                <th class="px-4 py-3">Kualifikasi</th>
                <th class="px-4 py-3">No. HP</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${rows.length ? rows.map(p => `
                <tr class="hover:bg-amber-50/40">
                  <td class="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">${p.nta}</td>
                  <td class="px-4 py-3 font-bold text-brand-dark">${p.nama}</td>
                  <td class="px-4 py-3">${p.jabatan}</td>
                  <td class="px-4 py-3">
                    <span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-900 font-bold text-[10px] border border-amber-200">${p.kualifikasi}</span>
                  </td>
                  <td class="px-4 py-3 font-mono text-[11px] whitespace-nowrap">${p.noHp || '-'}</td>
                  <td class="px-4 py-3">
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${p.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}">${p.status}</span>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button data-edit-pembina="${p.id}" title="Edit Pembina" class="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-del-pembina="${p.id}" title="Hapus Pembina" class="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">Belum ada data Pembina pada pangkalan <b>${gudepName}</b>.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindSubViewSwitchers(container);

  container.querySelector('#btn-back-pembina-gudep')?.addEventListener('click', () => {
    selectedPembinaGudep = null;
    renderPembinaSummaryView(container);
  });

  container.querySelector('#btn-add-pembina')?.addEventListener('click', () => openPembinaModal(null, gudepName, container));
  container.querySelector('#btn-xls-pembina')?.addEventListener('click', () => exportToExcel(rows, `pembina-${gudepName.toLowerCase().replace(/\s+/g, '-')}`));
  container.querySelector('#btn-pdf-pembina')?.addEventListener('click', () =>
    exportToPDF(
      `Daftar Pembina — ${gudepName}`,
      ['NTA', 'Nama Pembina', 'Jabatan', 'Kualifikasi', 'No. HP'],
      rows.map(p => [p.nta, p.nama, p.jabatan, p.kualifikasi, p.noHp || '-']),
      `pembina-${gudepName.toLowerCase().replace(/\s+/g, '-')}`
    )
  );

  container.querySelectorAll('[data-edit-pembina]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = appState.pembina.find(x => x.id === Number(btn.getAttribute('data-edit-pembina')));
      if (item) openPembinaModal(item, gudepName, container);
    });
  });

  container.querySelectorAll('[data-del-pembina]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-del-pembina'));
      if (!confirm('Hapus data Pembina ini?')) return;
      appState.pembina = appState.pembina.filter(x => x.id !== id);
      saveState('pembina', appState.pembina);
      renderPembinaDetailByGudep(container, gudepName);
      showToast('Data Pembina dihapus.', 'info');
    });
  });

  refreshIcons();
}

// =====================================================================
// MODAL TAMBAH / EDIT GUDEP (2 OPSI: MANUAL 1 PER 1 & UPLOAD EXCEL)
// =====================================================================
function openGudepModal(item, container) {
  const isEdit = Boolean(item);
  const jenjangOptions = ['Pra Siaga', 'Siaga', 'Siaga & Penggalang', 'Penggalang', 'Penegak'];

  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Data Gudep' : 'Tambah Gudep & Pangkalan'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>

    ${!isEdit ? `
      <div class="px-6 pt-4 flex gap-2 border-b border-slate-100 pb-3">
        <button type="button" id="tab-gudep-manual" class="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-brand-dark text-amber-200 flex items-center justify-center gap-1.5">
          <i data-lucide="edit-3" class="w-3.5 h-3.5"></i> Tambah Manual (1 per 1)
        </button>
        <button type="button" id="tab-gudep-excel" class="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-amber-50 flex items-center justify-center gap-1.5">
          <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i> Upload Excel (Masal)
        </button>
      </div>
    ` : ''}

    <!-- OPSI 1: MANUAL -->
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
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Jenjang</label>
          <select name="jenjang" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${jenjangOptions.map(j => `<option value="${j}" ${(item?.jenjang || 'Siaga & Penggalang') === j ? 'selected' : ''}>${j}</option>`).join('')}
          </select>
        </div>
        <div><label class="block font-bold mb-1">Anggota</label><input name="anggota" type="number" required value="${item?.anggota || 100}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Garuda</label><input name="garuda" type="number" value="${item?.garuda || 0}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Kamabigus / Ka.Gudep</label><input name="kamabigus" value="${item?.kamabigus || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">No. HP Ka.Gudep</label><input name="noHpKaGudep" value="${item?.noHpKaGudep || ''}" placeholder="0812-xxxx-xxxx" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div><label class="block font-bold mb-1">Status</label>
        <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-200">
          <option ${item?.status === 'Aktif' ? 'selected' : ''}>Aktif</option>
          <option ${item?.status === 'Perlu Update' ? 'selected' : ''}>Perlu Update</option>
        </select>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan</button>
      </div>
    </form>

    <!-- OPSI 2: UPLOAD EXCEL MASAL -->
    ${!isEdit ? `
      <div id="panel-gudep-excel" class="hidden p-6 space-y-4 text-xs">
        <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
          <div class="font-bold text-amber-900 flex items-center gap-1.5">
            <i data-lucide="download" class="w-4 h-4"></i> Langkah 1: Unduh Template Excel
          </div>
          <p class="text-[11px] text-amber-800">Format kolom: <b>kode, nama, sakocab, jenjang, kamabigus, noHpKaGudep, anggota, garuda, status</b>.</p>
          <button type="button" id="btn-dl-template-gudep" class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold inline-flex items-center gap-1.5">
            <i data-lucide="file-down" class="w-4 h-4"></i> Unduh Template (.xlsx)
          </button>
        </div>

        <div class="p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center space-y-2">
          <i data-lucide="upload-cloud" class="w-7 h-7 mx-auto text-brand-emerald"></i>
          <div class="font-bold text-brand-dark">Langkah 2: Upload File Excel (.xlsx / .xls / .csv)</div>
          <input type="file" id="input-excel-gudep" accept=".xlsx,.xls,.csv" class="block w-full text-[11px] text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-dark file:text-amber-200 file:font-bold cursor-pointer" />
          <div id="excel-preview-status" class="text-[11px] text-slate-500">Belum ada file dipilih.</div>
        </div>

        <div id="excel-preview-box" class="hidden max-h-36 overflow-y-auto border border-slate-200 rounded-xl"></div>

        <div class="flex justify-end gap-2 pt-1">
          <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
          <button type="button" id="btn-import-excel-gudep" disabled class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold disabled:opacity-40">Import Data Gudep</button>
        </div>
      </div>
    ` : ''}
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
      noHpKaGudep: fd.get('noHpKaGudep'),
      anggota: Number(fd.get('anggota')) || 0,
      garuda: Number(fd.get('garuda')) || 0,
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

  if (!isEdit) {
    let parsedRows = [];
    const tabManual = document.getElementById('tab-gudep-manual');
    const tabExcel = document.getElementById('tab-gudep-excel');
    const formManual = document.getElementById('form-gudep');
    const panelExcel = document.getElementById('panel-gudep-excel');

    tabManual?.addEventListener('click', () => {
      formManual.classList.remove('hidden');
      panelExcel.classList.add('hidden');
      tabManual.className = 'flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-brand-dark text-amber-200 flex items-center justify-center gap-1.5';
      tabExcel.className = 'flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-amber-50 flex items-center justify-center gap-1.5';
    });

    tabExcel?.addEventListener('click', () => {
      formManual.classList.add('hidden');
      panelExcel.classList.remove('hidden');
      tabExcel.className = 'flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-brand-dark text-amber-200 flex items-center justify-center gap-1.5';
      tabManual.className = 'flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-amber-50 flex items-center justify-center gap-1.5';
    });

    document.getElementById('btn-dl-template-gudep')?.addEventListener('click', () => {
      exportToExcel([
        {
          kode: '18.01.031-032',
          nama: 'SDIT Contoh Unggulan',
          sakocab: 'Bandar Lampung',
          jenjang: 'Siaga & Penggalang',
          kamabigus: 'Ust. Fulan, M.Pd',
          noHpKaGudep: '0812-7000-0001',
          anggota: 180,
          garuda: 8,
          status: 'Aktif'
        }
      ], 'template-import-gudep');
    });

    document.getElementById('input-excel-gudep')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      const statusEl = document.getElementById('excel-preview-status');
      const previewBox = document.getElementById('excel-preview-box');
      const btnImport = document.getElementById('btn-import-excel-gudep');
      if (!file) return;

      try {
        if (!window.XLSX) {
          statusEl.textContent = 'Memuat library pembaca Excel...';
          await loadExternalScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
        }
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(buf, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const raw = window.XLSX.utils.sheet_to_json(sheet, { defval: '' });

        parsedRows = raw
          .map((r, idx) => ({
            id: Date.now() + idx,
            kode: String(r.kode || r.Kode || r['Kode Gudep'] || '').trim(),
            nama: String(r.nama || r.Nama || r['Nama Pangkalan'] || '').trim(),
            sakocab: String(r.sakocab || r.Sakocab || 'Bandar Lampung').trim(),
            jenjang: String(r.jenjang || r.Jenjang || 'Siaga & Penggalang').trim(),
            kamabigus: String(r.kamabigus || r.Kamabigus || '-').trim(),
            noHpKaGudep: String(r.noHpKaGudep || r['No. HP Ka.Gudep'] || '-').trim(),
            anggota: Number(r.anggota || r.Anggota || 0) || 0,
            garuda: Number(r.garuda || r.Garuda || 0) || 0,
            status: String(r.status || r.Status || 'Aktif').trim(),
            akreditasi: 'A',
            lat: -5.39,
            lng: 105.26
          }))
          .filter(r => r.kode && r.nama);

        if (!parsedRows.length) {
          statusEl.innerHTML = '<span class="text-red-600 font-bold">Tidak ada baris valid (pastikan kolom kode & nama terisi).</span>';
          previewBox.classList.add('hidden');
          btnImport.disabled = true;
          return;
        }

        statusEl.innerHTML = `<span class="text-emerald-700 font-bold">Siap mengimpor ${parsedRows.length} data Gudep dari "${file.name}".</span>`;
        previewBox.classList.remove('hidden');
        previewBox.innerHTML = `
          <table data-no-enhance="1" class="w-full text-left text-[10px]">
            <thead class="bg-slate-100 font-bold">
              <tr><th class="px-2 py-1.5">Kode</th><th class="px-2 py-1.5">Nama</th><th class="px-2 py-1.5">Jenjang</th><th class="px-2 py-1.5">Anggota</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${parsedRows.slice(0, 5).map(r => `<tr><td class="px-2 py-1 font-mono">${r.kode}</td><td class="px-2 py-1 font-bold">${r.nama}</td><td class="px-2 py-1">${r.jenjang}</td><td class="px-2 py-1">${r.anggota}</td></tr>`).join('')}
            </tbody>
          </table>
        `;
        btnImport.disabled = false;
        btnImport.textContent = `Import ${parsedRows.length} Data Gudep`;
      } catch (err) {
        console.error(err);
        statusEl.innerHTML = '<span class="text-red-600 font-bold">Gagal membaca file Excel.</span>';
        btnImport.disabled = true;
      }
    });

    document.getElementById('btn-import-excel-gudep')?.addEventListener('click', () => {
      if (!parsedRows.length) return;
      appState.gudep = [...parsedRows, ...appState.gudep];
      saveState('gudep', appState.gudep);
      closeModal();
      render(container);
      showToast(`Berhasil mengimpor ${parsedRows.length} data Gudep dari Excel!`, 'success');
    });
  }
}

// =====================================================================
// MODAL TAMBAH / EDIT PEMBINA
// =====================================================================
function openPembinaModal(item, lockedGudep, container) {
  const isEdit = Boolean(item);
  const gudepOptions = [...new Set(appState.gudep.map(g => g.nama))];
  const jabatanOptions = ['Pembina Gudep', 'Pembina Pra Siaga', 'Pembina Siaga', 'Pembina Penggalang', 'Pembina Penegak', 'Pembantu Pembina'];
  const kualifikasiOptions = ['Belum KMD', 'KMD', 'KML', 'KPD', 'KPL'];

  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Data Pembina' : 'Tambah Pembina Baru'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-pembina" class="p-6 space-y-3 text-xs">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">NTA Pembina</label><input name="nta" required value="${item?.nta || '18.01.1995.' + Math.floor(1000 + Math.random()*9000)}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Sakocab</label>
          <select name="sakocab" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${['Bandar Lampung','Metro','Lampung Selatan','Lampung Tengah','Pringsewu'].map(c => `<option ${item?.sakocab === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div><label class="block font-bold mb-1">Nama Lengkap Pembina</label><input name="nama" required value="${item?.nama || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div><label class="block font-bold mb-1">Gudep & Pangkalan</label>
        <select name="gudep" class="w-full px-3 py-2 rounded-xl border border-slate-200">
          ${gudepOptions.map(g => `<option value="${g}" ${(item?.gudep || lockedGudep) === g ? 'selected' : ''}>${g}</option>`).join('')}
        </select>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Jabatan</label>
          <select name="jabatan" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${jabatanOptions.map(j => `<option ${item?.jabatan === j ? 'selected' : ''}>${j}</option>`).join('')}
          </select>
        </div>
        <div><label class="block font-bold mb-1">Kualifikasi Kursus</label>
          <select name="kualifikasi" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${kualifikasiOptions.map(k => `<option ${item?.kualifikasi === k ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">No. HP / WA</label><input name="noHp" value="${item?.noHp || ''}" placeholder="0812-xxxx-xxxx" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Status</label>
          <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            <option ${item?.status === 'Aktif' ? 'selected' : ''}>Aktif</option>
            <option ${item?.status === 'Cuti' ? 'selected' : ''}>Cuti</option>
            <option ${item?.status === 'Non-Aktif' ? 'selected' : ''}>Non-Aktif</option>
          </select>
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan</button>
      </div>
    </form>
  `);

  document.getElementById('form-pembina').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      id: isEdit ? item.id : Date.now(),
      nta: fd.get('nta'),
      nama: fd.get('nama'),
      gudep: fd.get('gudep'),
      sakocab: fd.get('sakocab'),
      jabatan: fd.get('jabatan'),
      kualifikasi: fd.get('kualifikasi'),
      noHp: fd.get('noHp'),
      status: fd.get('status')
    };
    if (isEdit) {
      appState.pembina = appState.pembina.map(x => x.id === item.id ? payload : x);
    } else {
      appState.pembina.unshift(payload);
    }
    saveState('pembina', appState.pembina);
    closeModal();
    if (selectedPembinaGudep) {
      renderPembinaDetailByGudep(container, selectedPembinaGudep);
    } else {
      renderPembinaSummaryView(container);
    }
    showToast(isEdit ? 'Data Pembina diperbarui!' : 'Pembina baru ditambahkan!', 'success');
  });
}


// =========================================================================
// UPLOAD EXCEL MASAL (GUDEP, SISWA/ANGGOTA, PEMBINA) — BERBASIS AKUN
// =========================================================================
function injectGudepImportButtons(container) {
  const scope = getUserScope();
  const tab = appState.currentGudepTab || 'pangkalan';

  // Cari area tombol aksi di header halaman
  const btnBar = container.querySelector('.flex.flex-wrap.gap-2');
  if (!btnBar || btnBar.querySelector('#btn-simat-import-xls')) return;

  const btn = document.createElement('button');
  btn.id = 'btn-simat-import-xls';
  btn.type = 'button';
  btn.className = 'px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90';
  btn.innerHTML = `<i data-lucide="upload" class="w-4 h-4"></i> Upload Excel`;
  btn.addEventListener('click', () => openBatchExcelImportModal(tab, container));
  btnBar.prepend(btn);

  // Jika Admin Gudep, tampilkan badge isolasi pangkalan
  if (scope.isGudep && !container.querySelector('#gudep-scope-banner')) {
    const banner = document.createElement('div');
    banner.id = 'gudep-scope-banner';
    banner.className = 'px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold flex items-center gap-2';
    banner.innerHTML = `<i data-lucide="shield-check" class="w-4 h-4 text-brand-emerald shrink-0"></i><span>Mode Akses Gudep: Anda login sebagai <b>${scope.gudep}</b> (${scope.sakocab}). Data yang tampil dan diinput (manual / Excel) terkunci khusus untuk pangkalan Anda.</span>`;
    container.prepend(banner);
  }
}

function openBatchExcelImportModal(tab, container) {
  const scope = getUserScope();
  const cfgMap = {
    pangkalan: {
      title: 'Upload Excel Data Gudep / Pangkalan',
      headers: ['Kode', 'Nama', 'Sakocab', 'Jenjang', 'Kamabigus', 'NoHpKaGudep', 'Anggota', 'Akreditasi'],
      sample: ['18.01.099-100', scope.gudep || 'SDIT Insan Mulia', scope.sakocab === 'all' ? 'Bandar Lampung' : scope.sakocab, 'Siaga & Penggalang', 'Ust. Abdullah, S.Pd', '0812-0000-1111', 120, 'A'],
      file: 'template-gudep'
    },
    anggota: {
      title: 'Upload Excel Data Siswa / Anggota',
      headers: ['NTA', 'Nama', 'Gudep', 'Sakocab', 'Golongan', 'Tingkatan'],
      sample: ['18.01.2026.9001', 'Ahmad Zaki', scope.gudep || 'SDIT Permata Bunda 1', scope.sakocab === 'all' ? 'Bandar Lampung' : scope.sakocab, 'Penggalang', 'Ramu'],
      file: 'template-siswa-anggota'
    },
    pembina: {
      title: 'Upload Excel Data Pembina',
      headers: ['NTA', 'Nama', 'Gudep', 'Sakocab', 'Jabatan', 'Kualifikasi', 'NoHp'],
      sample: ['18.01.1990.8001', 'Kak Fajar Nugroho, S.Pd', scope.gudep || 'SDIT Permata Bunda 1', scope.sakocab === 'all' ? 'Bandar Lampung' : scope.sakocab, 'Pembina Penggalang', 'KMD', '0812-8888-9999'],
      file: 'template-pembina'
    }
  };
  const cfg = cfgMap[tab] || cfgMap.anggota;

  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${cfg.title}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="p-6 space-y-4 text-xs">
      <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
        Kolom Excel: <b>${cfg.headers.join(', ')}</b>.
        ${scope.isGudep ? `<br/>Otomatis dikunci ke pangkalan <b>${scope.gudep}</b> (${scope.sakocab}).` : ''}
      </div>
      <button id="btn-dl-tpl-batch" type="button" class="px-3.5 py-2 rounded-xl bg-amber-100 text-amber-900 font-bold inline-flex items-center gap-1.5">
        <i data-lucide="download" class="w-4 h-4"></i> Unduh Template Excel (.xlsx)
      </button>
      <div>
        <label class="block font-bold mb-1">Pilih File Excel (.xlsx / .xls / .csv)</label>
        <input id="file-xls-batch" type="file" accept=".xlsx,.xls,.csv" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button id="btn-do-batch-import" type="button" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Proses Import</button>
      </div>
    </div>
  `);

  document.getElementById('btn-dl-tpl-batch')?.addEventListener('click', () => {
    downloadExcelTemplate(cfg.headers, cfg.sample, cfg.file);
  });

  document.getElementById('btn-do-batch-import')?.addEventListener('click', async () => {
    const file = document.getElementById('file-xls-batch')?.files?.[0];
    if (!file) return showToast('Pilih file Excel terlebih dahulu.', 'error');
    try {
      const rows = await parseExcelFile(file);
      let count = 0;
      if (tab === 'pangkalan') {
        rows.forEach((r, i) => {
          const nama = scope.isGudep ? scope.gudep : String(r.Nama || r.nama || '').trim();
          if (!nama) return;
          const payload = {
            id: Date.now() + i,
            kode: String(r.Kode || r.kode || `18.01.${100 + i}`).trim(),
            nama,
            sakocab: (scope.isGudep || scope.isSakocab) ? scope.sakocab : String(r.Sakocab || r.sakocab || 'Bandar Lampung').trim(),
            jenjang: String(r.Jenjang || r.jenjang || 'Siaga & Penggalang').trim(),
            kamabigus: String(r.Kamabigus || r.kamabigus || '-').trim(),
            noHpKaGudep: String(r.NoHpKaGudep || r.noHpKaGudep || '-').trim(),
            anggota: Number(r.Anggota || r.anggota || 0),
            garuda: Number(r.Garuda || r.garuda || 0),
            status: 'Aktif',
            lat: -5.39,
            lng: 105.26,
            akreditasi: String(r.Akreditasi || r.akreditasi || 'A').trim()
          };
          const existingIdx = appState.gudep.findIndex(g => g.nama === nama);
          if (existingIdx >= 0) {
            appState.gudep[existingIdx] = { ...appState.gudep[existingIdx], ...payload, id: appState.gudep[existingIdx].id };
          } else if (!scope.isGudep) {
            appState.gudep.unshift(payload);
          }
          count++;
        });
        saveState('gudep', appState.gudep);
      } else if (tab === 'anggota') {
        rows.forEach((r, i) => {
          const nama = String(r.Nama || r.nama || '').trim();
          if (!nama) return;
          appState.anggota.unshift({
            id: Date.now() + i,
            nta: String(r.NTA || r.nta || `18.01.2026.${Math.floor(1000 + Math.random()*9000)}`).trim(),
            nama,
            gudep: scope.isGudep ? scope.gudep : String(r.Gudep || r.gudep || '').trim(),
            sakocab: (scope.isGudep || scope.isSakocab) ? scope.sakocab : String(r.Sakocab || r.sakocab || 'Bandar Lampung').trim(),
            golongan: String(r.Golongan || r.golongan || 'Penggalang').trim(),
            tingkatan: String(r.Tingkatan || r.tingkatan || 'Ramu').trim(),
            status: 'Aktif'
          });
          count++;
        });
        saveState('anggota', appState.anggota);
      } else if (tab === 'pembina') {
        if (!appState.pembina) appState.pembina = [];
        rows.forEach((r, i) => {
          const nama = String(r.Nama || r.nama || '').trim();
          if (!nama) return;
          appState.pembina.unshift({
            id: Date.now() + i,
            nta: String(r.NTA || r.nta || `18.01.1990.${Math.floor(1000 + Math.random()*9000)}`).trim(),
            nama,
            gudep: scope.isGudep ? scope.gudep : String(r.Gudep || r.gudep || '').trim(),
            sakocab: (scope.isGudep || scope.isSakocab) ? scope.sakocab : String(r.Sakocab || r.sakocab || 'Bandar Lampung').trim(),
            jabatan: String(r.Jabatan || r.jabatan || 'Pembina').trim(),
            kualifikasi: String(r.Kualifikasi || r.kualifikasi || 'KMD').trim(),
            noHp: String(r.NoHp || r.noHp || '-').trim(),
            status: 'Aktif'
          });
          count++;
        });
        saveState('pembina', appState.pembina);
      }
      closeModal();
      await render(container);
      showToast(`${count} data berhasil diimpor dari Excel!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal memproses file Excel.', 'error');
    }
  });
}


async function downloadExcelTemplate(headers, sampleRow, filename) {
  const rowObj = {};
  headers.forEach((h, idx) => { rowObj[h] = sampleRow[idx] ?? ''; });
  await exportToExcel([rowObj], filename);
}

async function parseExcelFile(file) {
  if (!window.XLSX) {
    await loadExternalScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
  }
  const buf = await file.arrayBuffer();
  const wb = window.XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return window.XLSX.utils.sheet_to_json(sheet, { defval: '' });
}
