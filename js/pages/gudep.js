import { appState, saveState } from '../core/state.js';
import {
  openModal,
  closeModal,
  showToast,
  exportToExcel,
  exportToPDF,
  refreshIcons,
  loadExternalScript
} from '../core/ui.js';
import { render as renderAnggota } from './keanggotaan.js';

let activeJenjangTab = 'all';
let activePembinaGudepFilter = 'all';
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
  }
];

function matchJenjang(gudepJenjang, targetKey) {
  if (targetKey === 'all') return true;
  const val = String(gudepJenjang || '').toLowerCase();
  if (targetKey === 'Pra Siaga') return val.includes('pra siaga') || val.includes('paud') || val.includes('tk');
  if (targetKey === 'Siaga') return val.includes('siaga') && !val.startsWith('pra siaga');
  if (targetKey === 'Penggalang') return val.includes('penggalang');
  if (targetKey === 'Penegak') return val.includes('penegak');
  return true;
}

function renderSubMenuBar(activeTab) {
  const tabs = [
    { key: 'pangkalan', label: 'Ringkasan & Pangkalan', icon: 'school' },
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
    container.innerHTML = `
      <div class="space-y-4">
        ${renderSubMenuBar('anggota')}
        <div id="gudep-anggota-slot" class="space-y-4"></div>
      </div>
    `;
    bindSubViewSwitchers(container);
    const slot = container.querySelector('#gudep-anggota-slot');
    renderAnggota(slot);
    refreshIcons();
    return;
  }

  if (activeTab === 'pembina') {
    renderPembinaView(container);
    return;
  }

  await renderPangkalanView(container);
}

function bindSubViewSwitchers(container) {
  container.querySelectorAll('[data-gudep-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.currentGudepTab = btn.getAttribute('data-gudep-view');
      render(container);
    });
  });
}

// =====================================================================
// VIEW 1: RINGKASAN & PANGKALAN (STAT CARD + GRAFIK & DIAGRAM + TABEL)
// =====================================================================
async function renderPangkalanView(container) {
  const baseRows = appState.gudep.filter(g =>
    (appState.currentRegion === 'all' || g.sakocab === appState.currentRegion) &&
    (!appState.searchQuery || JSON.stringify(g).toLowerCase().includes(appState.searchQuery))
  );
  const rows = baseRows.filter(g => matchJenjang(g.jenjang, activeJenjangTab));

  container.innerHTML = `
    <div class="space-y-4">
      ${renderSubMenuBar('pangkalan')}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-extrabold text-brand-dark">Gudep & Pangkalan</h1>
          <p class="text-xs text-slate-500">Ringkasan statistik, grafik sebaran, dan database pangkalan SIT se-Lampung (${rows.length} pangkalan).</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btn-add-gudep" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="plus" class="w-4 h-4"></i> Tambah Gudep
          </button>
          <button id="btn-xls-gudep" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
          <button id="btn-pdf-gudep" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold">PDF</button>
        </div>
      </div>

      <!-- Stat Cards 4 Jenjang -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        ${JENJANG_META.map(m => {
          const matched = baseRows.filter(g => matchJenjang(g.jenjang, m.key));
          const totalAng = matched.reduce((acc, cur) => acc + Number(cur.anggota || 0), 0);
          const isSelected = activeJenjangTab === m.key;
          return `
            <button data-jenjang-tab="${m.key}" class="text-left bg-white rounded-2xl p-4 border transition-all shadow-sm hover:shadow-md flex items-start justify-between gap-2 ${isSelected ? 'border-brand-emerald ring-2 ring-red-200' : 'border-slate-200'}">
              <div class="min-w-0">
                <div class="text-[11px] font-bold text-slate-500 truncate">${m.label}</div>
                <div class="text-xl sm:text-2xl font-extrabold text-brand-dark mt-1">${matched.length} <span class="text-[11px] font-semibold text-slate-400">Gudep</span></div>
                <div class="text-[10px] font-medium text-slate-400 mt-1 truncate">${totalAng.toLocaleString('id-ID')} Anggota • ${m.sub}</div>
              </div>
              <div class="w-10 h-10 rounded-xl border ${m.cardBg} flex items-center justify-center shrink-0">
                <i data-lucide="${m.icon}" class="w-5 h-5"></i>
              </div>
            </button>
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
              <h2 class="text-sm font-extrabold text-brand-dark">Diagram Pangkalan per Jenjang</h2>
              <p class="text-[11px] text-slate-400">Proporsi Pra Siaga, Siaga, Penggalang & Penegak</p>
            </div>
            <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-800 border border-red-200">Doughnut</span>
          </div>
          <div class="h-60 flex items-center justify-center"><canvas id="chart-gudep-pie"></canvas></div>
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
          const count = baseRows.filter(g => matchJenjang(g.jenjang, m.key)).length;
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

      <!-- Tabel Data Gudep & Pangkalan -->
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
                  <td class="px-4 py-3">
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${g.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${g.status}</span>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button data-edit-gudep="${g.id}" title="Edit Gudep" class="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                      </button>
                      <button data-del-gudep="${g.id}" title="Hapus Gudep" class="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">Belum ada data Gudep untuk jenjang <b>${activeJenjangTab}</b>.</td></tr>`}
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
      render(container);
    });
  });

  container.querySelector('#btn-add-gudep')?.addEventListener('click', () => openGudepModal(null, container));
  container.querySelector('#btn-xls-gudep')?.addEventListener('click', () =>
    exportToExcel(rows, `data-gudep-${activeJenjangTab.toLowerCase().replace(/\s+/g, '-')}`)
  );
  container.querySelector('#btn-pdf-gudep')?.addEventListener('click', () =>
    exportToPDF(
      `Daftar Gudep & Pangkalan (${activeJenjangTab === 'all' ? 'Semua Jenjang' : activeJenjangTab})`,
      ['Kode', 'Nama Gudep', 'Cabang', 'Jenjang', 'Anggota'],
      rows.map(g => [g.kode, g.nama, g.sakocab, g.jenjang, g.anggota]),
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
      render(container);
      showToast('Data Gudep dihapus.', 'info');
    });
  });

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
      const counts = JENJANG_META.map(m => baseRows.filter(g => matchJenjang(g.jenjang, m.key)).length);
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
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Jenjang</label>
          <select name="jenjang" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            ${jenjangOptions.map(j => `<option value="${j}" ${(item?.jenjang || (activeJenjangTab !== 'all' ? activeJenjangTab : 'Siaga & Penggalang')) === j ? 'selected' : ''}>${j}</option>`).join('')}
          </select>
        </div>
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

    <!-- OPSI 2: UPLOAD EXCEL MASAL -->
    ${!isEdit ? `
      <div id="panel-gudep-excel" class="hidden p-6 space-y-4 text-xs">
        <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
          <div class="font-bold text-amber-900 flex items-center gap-1.5">
            <i data-lucide="download" class="w-4 h-4"></i> Langkah 1: Unduh Template Excel
          </div>
          <p class="text-[11px] text-amber-800">Gunakan format kolom resmi: <b>kode, nama, sakocab, jenjang, kamabigus, anggota, status, akreditasi</b>.</p>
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

  // Submit form manual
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

  // Tab switch & Excel import logic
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

    // Unduh Template Excel
    document.getElementById('btn-dl-template-gudep')?.addEventListener('click', () => {
      const sampleTemplate = [
        {
          kode: '18.01.031-032',
          nama: 'SDIT Contoh Unggulan',
          sakocab: 'Bandar Lampung',
          jenjang: 'Siaga & Penggalang',
          kamabigus: 'Ust. Fulan, M.Pd',
          anggota: 180,
          status: 'Aktif',
          akreditasi: 'A'
        },
        {
          kode: '18.02.041-042',
          nama: 'TKIT Contoh Ceria',
          sakocab: 'Metro',
          jenjang: 'Pra Siaga',
          kamabigus: 'Bunda Fulana, S.Pd',
          anggota: 65,
          status: 'Aktif',
          akreditasi: 'A'
        }
      ];
      exportToExcel(sampleTemplate, 'template-import-gudep');
    });

    // Baca File Excel Upload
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
            anggota: Number(r.anggota || r.Anggota || 0) || 0,
            status: String(r.status || r.Status || 'Aktif').trim(),
            akreditasi: String(r.akreditasi || r.Akreditasi || 'A').trim(),
            lat: -5.39,
            lng: 105.26
          }))
          .filter(r => r.kode && r.nama);

        if (!parsedRows.length) {
          statusEl.innerHTML = '<span class="text-red-600 font-bold">Tidak ada baris valid ditemukan (pastikan kolom kode & nama terisi).</span>';
          previewBox.classList.add('hidden');
          btnImport.disabled = true;
          return;
        }

        statusEl.innerHTML = `<span class="text-emerald-700 font-bold">Siap mengimpor ${parsedRows.length} data Gudep dari "${file.name}".</span>`;
        previewBox.classList.remove('hidden');
        previewBox.innerHTML = `
          <table class="w-full text-left text-[10px]">
            <thead class="bg-slate-100 font-bold">
              <tr><th class="px-2 py-1.5">Kode</th><th class="px-2 py-1.5">Nama Pangkalan</th><th class="px-2 py-1.5">Jenjang</th><th class="px-2 py-1.5">Anggota</th></tr>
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
        statusEl.innerHTML = '<span class="text-red-600 font-bold">Gagal membaca file Excel. Pastikan format file benar.</span>';
        btnImport.disabled = true;
      }
    });

    // Eksekusi Import Masal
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
// VIEW 3: DATA PEMBINA (PER GUDEP & PANGKALAN + AKSI ICON EDIT/DELETE)
// =====================================================================
function renderPembinaView(container) {
  const allPembina = appState.pembina || [];
  const gudepList = [...new Set(appState.gudep.map(g => g.nama))];

  const rows = allPembina.filter(p =>
    (appState.currentRegion === 'all' || p.sakocab === appState.currentRegion) &&
    (activePembinaGudepFilter === 'all' || p.gudep === activePembinaGudepFilter) &&
    (!appState.searchQuery || JSON.stringify(p).toLowerCase().includes(appState.searchQuery))
  );

  container.innerHTML = `
    <div class="space-y-4">
      ${renderSubMenuBar('pembina')}

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-extrabold text-brand-dark">Data Pembina Gudep & Pangkalan</h1>
          <p class="text-xs text-slate-500">Daftar Pembina aktif pada setiap pangkalan SIT se-Lampung (${rows.length} pembina).</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btn-add-pembina" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="user-plus" class="w-4 h-4"></i> Tambah Pembina
          </button>
          <button id="btn-xls-pembina" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">Excel</button>
          <button id="btn-pdf-pembina" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold">PDF</button>
        </div>
      </div>

      <!-- Filter Pangkalan -->
      <div class="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-xs font-bold text-slate-600">
          <i data-lucide="filter" class="w-4 h-4 text-brand-emerald"></i>
          <span>Filter Pangkalan / Gudep:</span>
        </div>
        <select id="filter-pembina-gudep" class="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-brand-dark bg-slate-50">
          <option value="all">Semua Gudep & Pangkalan (${allPembina.length})</option>
          ${gudepList.map(gName => `<option value="${gName}" ${activePembinaGudepFilter === gName ? 'selected' : ''}>${gName}</option>`).join('')}
        </select>
      </div>

      <!-- Tabel Data Pembina -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3">NTA</th>
                <th class="px-4 py-3">Nama Pembina</th>
                <th class="px-4 py-3">Gudep & Pangkalan</th>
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
                  <td class="px-4 py-3">
                    <div class="font-semibold text-slate-700">${p.gudep}</div>
                    <div class="text-[10px] text-slate-400">${p.sakocab}</div>
                  </td>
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
              `).join('') : `<tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">Belum ada data Pembina.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindSubViewSwitchers(container);

  container.querySelector('#filter-pembina-gudep')?.addEventListener('change', (e) => {
    activePembinaGudepFilter = e.target.value;
    renderPembinaView(container);
  });

  container.querySelector('#btn-add-pembina')?.addEventListener('click', () => openPembinaModal(null, container));
  container.querySelector('#btn-xls-pembina')?.addEventListener('click', () => exportToExcel(rows, 'data-pembina-lampung'));
  container.querySelector('#btn-pdf-pembina')?.addEventListener('click', () =>
    exportToPDF(
      'Daftar Pembina Gudep & Pangkalan SIT Lampung',
      ['NTA', 'Nama Pembina', 'Pangkalan', 'Jabatan', 'Kualifikasi', 'No. HP'],
      rows.map(p => [p.nta, p.nama, p.gudep, p.jabatan, p.kualifikasi, p.noHp || '-']),
      'data-pembina-lampung'
    )
  );

  container.querySelectorAll('[data-edit-pembina]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = appState.pembina.find(x => x.id === Number(btn.getAttribute('data-edit-pembina')));
      if (item) openPembinaModal(item, container);
    });
  });

  container.querySelectorAll('[data-del-pembina]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-del-pembina'));
      if (!confirm('Hapus data Pembina ini?')) return;
      appState.pembina = appState.pembina.filter(x => x.id !== id);
      saveState('pembina', appState.pembina);
      renderPembinaView(container);
      showToast('Data Pembina dihapus.', 'info');
    });
  });

  refreshIcons();
}

function openPembinaModal(item, container) {
  const isEdit = Boolean(item);
  const gudepOptions = [...new Set(appState.gudep.map(g => g.nama))];
  const jabatanOptions = ['Pembina Gudep', 'Pembina Pra Siaga', 'Pembina Siaga', 'Pembina Penggalang', 'Pembina Penegak', 'Pembantu Pembina'];
  const kualifikasiOptions = ['KMD', 'KML', 'KPD', 'KPL', 'Belum Kursus'];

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
          ${gudepOptions.map(g => `<option value="${g}" ${item?.gudep === g ? 'selected' : ''}>${g}</option>`).join('')}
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
    renderPembinaView(container);
    showToast(isEdit ? 'Data Pembina diperbarui!' : 'Pembina baru ditambahkan!', 'success');
  });
}