import { appState, saveState } from '../core/state.js';
import { loadExternalScript, openModal, closeModal, showToast, refreshIcons } from '../core/ui.js';

let charts = [];
let activePengurusTab = 'sako';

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
  const canEditPengurus = appState.currentRole === 'Superadmin' || appState.currentRole === 'Admin Sakocab';
  const pengurusList = appState.pengurusSako || [];
  const ketuaList = appState.ketuaSakocab || [];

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

    <!-- Data Pengurus SAKO SIT Lampung & Ketua-Ketua Sakocab -->
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-sm font-extrabold text-brand-dark">Struktur Pimpinan & Pengurus SAKO SIT Lampung</h2>
          <p class="text-[11px] text-slate-400">Kelola data Pengurus SAKO Pramuka SIT Daerah Lampung dan Ketua-Ketua SAKO Cabang.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button id="tab-pengurus-sako" class="px-3 py-1.5 rounded-lg transition-all ${activePengurusTab === 'sako' ? 'bg-brand-dark text-amber-200 shadow-xs' : 'text-slate-600 hover:text-brand-dark'}">
              Pengurus SAKO (${pengurusList.length})
            </button>
            <button id="tab-ketua-sakocab" class="px-3 py-1.5 rounded-lg transition-all ${activePengurusTab === 'sakocab' ? 'bg-brand-dark text-amber-200 shadow-xs' : 'text-slate-600 hover:text-brand-dark'}">
              Ketua Sakocab (${ketuaList.length})
            </button>
          </div>
          ${canEditPengurus ? `
            <button id="btn-add-pengurus" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
              <i data-lucide="plus" class="w-4 h-4"></i> ${activePengurusTab === 'sako' ? 'Tambah Pengurus' : 'Tambah Ketua Sakocab'}
            </button>
          ` : ''}
        </div>
      </div>

      ${activePengurusTab === 'sako' ? `
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3 w-12">No</th>
                <th class="px-4 py-3">Nama Pengurus</th>
                <th class="px-4 py-3">Jabatan</th>
                <th class="px-4 py-3">Bidang / Komisi</th>
                <th class="px-4 py-3">No. HP / WA</th>
                <th class="px-4 py-3">Masa Bakti</th>
                <th class="px-4 py-3">Status</th>
                ${canEditPengurus ? '<th class="px-4 py-3 text-right">Aksi</th>' : ''}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${pengurusList.length ? pengurusList.map((p, i) => `
                <tr class="hover:bg-amber-50/40">
                  <td class="px-4 py-3 font-mono text-slate-400">${i + 1}</td>
                  <td class="px-4 py-3 font-bold text-brand-dark">${p.nama}</td>
                  <td class="px-4 py-3 font-semibold text-amber-900">${p.jabatan}</td>
                  <td class="px-4 py-3">${p.bidang || '-'}</td>
                  <td class="px-4 py-3 font-mono text-[11px] whitespace-nowrap">${p.noHp || '-'}</td>
                  <td class="px-4 py-3">${p.masaBakti || '-'}</td>
                  <td class="px-4 py-3"><span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${p.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}">${p.status || 'Aktif'}</span></td>
                  ${canEditPengurus ? `
                    <td class="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button data-edit-sako="${p.id}" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold">Edit</button>
                      <button data-del-sako="${p.id}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold">Hapus</button>
                    </td>
                  ` : ''}
                </tr>
              `).join('') : `<tr><td colspan="${canEditPengurus ? 8 : 7}" class="px-4 py-8 text-center text-slate-400">Belum ada data Pengurus SAKO SIT Lampung.</td></tr>`}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-red-50/70 text-brand-dark font-bold uppercase text-[10px]">
              <tr>
                <th class="px-4 py-3 w-12">No</th>
                <th class="px-4 py-3">SAKO Cabang (Kota / Kab)</th>
                <th class="px-4 py-3">Nama Ketua Sakocab</th>
                <th class="px-4 py-3">Jabatan</th>
                <th class="px-4 py-3">No. HP / WA</th>
                <th class="px-4 py-3">Masa Bakti</th>
                <th class="px-4 py-3">Status</th>
                ${canEditPengurus ? '<th class="px-4 py-3 text-right">Aksi</th>' : ''}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${ketuaList.length ? ketuaList.map((k, i) => `
                <tr class="hover:bg-amber-50/40">
                  <td class="px-4 py-3 font-mono text-slate-400">${i + 1}</td>
                  <td class="px-4 py-3 font-bold text-brand-emerald">${k.sakocab}</td>
                  <td class="px-4 py-3 font-bold text-brand-dark">${k.nama}</td>
                  <td class="px-4 py-3">${k.jabatan || 'Ketua SAKO Cabang'}</td>
                  <td class="px-4 py-3 font-mono text-[11px] whitespace-nowrap">${k.noHp || '-'}</td>
                  <td class="px-4 py-3">${k.masaBakti || '-'}</td>
                  <td class="px-4 py-3"><span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${k.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}">${k.status || 'Aktif'}</span></td>
                  ${canEditPengurus ? `
                    <td class="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button data-edit-ketua="${k.id}" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold">Edit</button>
                      <button data-del-ketua="${k.id}" class="px-2 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold">Hapus</button>
                    </td>
                  ` : ''}
                </tr>
              `).join('') : `<tr><td colspan="${canEditPengurus ? 8 : 7}" class="px-4 py-8 text-center text-slate-400">Belum ada data Ketua SAKO Cabang.</td></tr>`}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;

  // Event listeners untuk tab & CRUD pengurus
  container.querySelector('#tab-pengurus-sako')?.addEventListener('click', () => {
    activePengurusTab = 'sako';
    render(container);
  });
  container.querySelector('#tab-ketua-sakocab')?.addEventListener('click', () => {
    activePengurusTab = 'sakocab';
    render(container);
  });

  if (canEditPengurus) {
    container.querySelector('#btn-add-pengurus')?.addEventListener('click', () => {
      if (activePengurusTab === 'sako') openPengurusSakoModal(null, container);
      else openKetuaSakocabModal(null, container);
    });

    container.querySelectorAll('[data-edit-sako]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = (appState.pengurusSako || []).find(x => x.id === Number(btn.getAttribute('data-edit-sako')));
        if (item) openPengurusSakoModal(item, container);
      });
    });

    container.querySelectorAll('[data-del-sako]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Hapus data pengurus SAKO ini?')) return;
        appState.pengurusSako = (appState.pengurusSako || []).filter(x => x.id !== Number(btn.getAttribute('data-del-sako')));
        saveState('pengurusSako', appState.pengurusSako);
        render(container);
        showToast('Data pengurus SAKO dihapus.', 'info');
      });
    });

    container.querySelectorAll('[data-edit-ketua]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = (appState.ketuaSakocab || []).find(x => x.id === Number(btn.getAttribute('data-edit-ketua')));
        if (item) openKetuaSakocabModal(item, container);
      });
    });

    container.querySelectorAll('[data-del-ketua]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Hapus data Ketua Sakocab ini?')) return;
        appState.ketuaSakocab = (appState.ketuaSakocab || []).filter(x => x.id !== Number(btn.getAttribute('data-del-ketua')));
        saveState('ketuaSakocab', appState.ketuaSakocab);
        render(container);
        showToast('Data Ketua Sakocab dihapus.', 'info');
      });
    });
  }

  refreshIcons();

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

function openPengurusSakoModal(item, container) {
  const isEdit = Boolean(item);
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Pengurus SAKO SIT Lampung' : 'Tambah Pengurus SAKO SIT Lampung'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-pengurus-sako" class="p-6 space-y-3 text-xs">
      <div><label class="block font-bold mb-1">Nama Lengkap</label><input name="nama" required value="${(item?.nama || '').replace(/"/g, '&quot;')}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Jabatan</label><input name="jabatan" required value="${(item?.jabatan || '').replace(/"/g, '&quot;')}" placeholder="Ketua / Sekretaris / Waka" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Bidang / Komisi</label><input name="bidang" value="${(item?.bidang || '').replace(/"/g, '&quot;')}" placeholder="Pimpinan / Binamuda / Binawasa" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">No. HP / WA</label><input name="noHp" value="${item?.noHp || ''}" placeholder="0812-xxxx-xxxx" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Masa Bakti</label><input name="masaBakti" value="${item?.masaBakti || '2025–2029'}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Status</label>
          <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            <option ${item?.status !== 'Non-Aktif' ? 'selected' : ''}>Aktif</option>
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

  document.getElementById('form-pengurus-sako').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      id: isEdit ? item.id : Date.now(),
      nama: fd.get('nama'),
      jabatan: fd.get('jabatan'),
      bidang: fd.get('bidang'),
      noHp: fd.get('noHp'),
      masaBakti: fd.get('masaBakti'),
      status: fd.get('status')
    };
    if (!Array.isArray(appState.pengurusSako)) appState.pengurusSako = [];
    if (isEdit) {
      appState.pengurusSako = appState.pengurusSako.map(x => x.id === item.id ? payload : x);
    } else {
      appState.pengurusSako.push(payload);
    }
    saveState('pengurusSako', appState.pengurusSako);
    closeModal();
    render(container);
    showToast(isEdit ? 'Data pengurus diperbarui!' : 'Pengurus SAKO ditambahkan!', 'success');
  });
}

function openKetuaSakocabModal(item, container) {
  const isEdit = Boolean(item);
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Ketua SAKO Cabang' : 'Tambah Ketua SAKO Cabang'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-ketua-sakocab" class="p-6 space-y-3 text-xs">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">SAKO Cabang (Kota / Kab)</label><input name="sakocab" required value="${(item?.sakocab || '').replace(/"/g, '&quot;')}" placeholder="Bandar Lampung / Metro / ..." class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Jabatan</label><input name="jabatan" required value="${(item?.jabatan || 'Ketua SAKO Cabang').replace(/"/g, '&quot;')}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      </div>
      <div><label class="block font-bold mb-1">Nama Lengkap Ketua Sakocab</label><input name="nama" required value="${(item?.nama || '').replace(/"/g, '&quot;')}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">No. HP / WA</label><input name="noHp" value="${item?.noHp || ''}" placeholder="0812-xxxx-xxxx" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Masa Bakti</label><input name="masaBakti" value="${item?.masaBakti || '2025–2029'}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Status</label>
          <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-200">
            <option ${item?.status !== 'Non-Aktif' ? 'selected' : ''}>Aktif</option>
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

  document.getElementById('form-ketua-sakocab').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      id: isEdit ? item.id : Date.now(),
      sakocab: fd.get('sakocab'),
      nama: fd.get('nama'),
      jabatan: fd.get('jabatan'),
      noHp: fd.get('noHp'),
      masaBakti: fd.get('masaBakti'),
      status: fd.get('status')
    };
    if (!Array.isArray(appState.ketuaSakocab)) appState.ketuaSakocab = [];
    if (isEdit) {
      appState.ketuaSakocab = appState.ketuaSakocab.map(x => x.id === item.id ? payload : x);
    } else {
      appState.ketuaSakocab.push(payload);
    }
    saveState('ketuaSakocab', appState.ketuaSakocab);
    closeModal();
    render(container);
    showToast(isEdit ? 'Data Ketua Sakocab diperbarui!' : 'Ketua Sakocab ditambahkan!', 'success');
  });
}
