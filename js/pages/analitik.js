import { appState, saveState } from '../core/state.js';
import { openModal, closeModal, showToast, loadExternalCSS, loadExternalScript } from '../core/ui.js';

let leafletMap = null;

export function cleanup() {
  if (leafletMap) {
    try { leafletMap.remove(); } catch {}
    leafletMap = null;
  }
}

export async function render(container, sectionKey) {
  cleanup();
  const cfg = appState.analitik[sectionKey];
  if (!cfg) return;
  const isSuper = appState.currentRole === 'Superadmin';

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-extrabold text-brand-dark">${cfg.title}</h1>
        <p class="text-xs text-slate-500">${cfg.desc}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        ${cfg.mainLink ? `
          <a href="${cfg.mainLink}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-brand-emerald text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i> ${cfg.mainLinkLabel || 'Buka Tautan'}
          </a>
        ` : ''}
        ${isSuper ? `
          <button id="btn-edit-header" class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-100">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Edit Header & Link
          </button>
          <button id="btn-add-card" class="px-3.5 py-2 rounded-xl bg-brand-dark text-amber-200 text-xs font-bold flex items-center gap-1.5 hover:opacity-90">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Tambah Kartu / Link
          </button>
        ` : ''}
      </div>
    </div>

    ${sectionKey === 'peta' ? `
      <div class="bg-white rounded-2xl p-2 border border-slate-200 shadow-sm">
        <div id="map-gis" class="w-full h-[380px] sm:h-[440px] rounded-xl z-10 flex items-center justify-center text-xs text-slate-400">Memuat peta interaktif Lampung...</div>
      </div>
    ` : ''}

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      ${(cfg.cards || []).map(c => `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="w-10 h-10 rounded-xl bg-brand-light text-brand-emerald flex items-center justify-center shrink-0">
                <i data-lucide="${c.icon || 'link'}" class="w-5 h-5"></i>
              </div>
              ${isSuper ? `
                <div class="flex items-center gap-1">
                  <button data-edit-card="${c.id}" class="p-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100" title="Edit Kartu & Link">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                  </button>
                  <button data-del-card="${c.id}" class="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100" title="Hapus Kartu">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              ` : ''}
            </div>
            <div class="text-sm font-extrabold text-brand-dark">${c.title}</div>
            <div class="text-xs text-slate-500 leading-relaxed">${c.desc}</div>
          </div>

          <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
            ${c.link ? `
              <a href="${c.link}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-xs font-bold text-brand-emerald hover:underline">
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i> ${c.linkLabel || 'Buka Tautan'}
              </a>
            ` : `<span class="text-[11px] text-slate-400">${isSuper ? 'Belum ada tautan (klik Edit)' : 'Informasi internal'}</span>`}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  if (isSuper) {
    container.querySelector('#btn-edit-header')?.addEventListener('click', () => openHeaderModal(sectionKey, cfg, container));
    container.querySelector('#btn-add-card')?.addEventListener('click', () => openCardModal(sectionKey, cfg, null, container));

    container.querySelectorAll('[data-edit-card]').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = cfg.cards.find(x => x.id === btn.getAttribute('data-edit-card'));
        if (card) openCardModal(sectionKey, cfg, card, container);
      });
    });

    container.querySelectorAll('[data-del-card]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Hapus kartu ini?')) return;
        cfg.cards = cfg.cards.filter(x => x.id !== btn.getAttribute('data-del-card'));
        saveState('analitik', appState.analitik);
        render(container, sectionKey);
        showToast('Kartu dihapus.', 'info');
      });
    });
  }

  // Lazy-load Leaflet hanya ketika menu Peta Sebaran dibuka
  if (sectionKey === 'peta') {
    try {
      loadExternalCSS('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
      if (!window.L) {
        await loadExternalScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');
      }
      const mapEl = document.getElementById('map-gis');
      if (mapEl && window.L) {
        mapEl.innerHTML = '';
        leafletMap = window.L.map('map-gis').setView([-5.35, 105.25], 9);
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(leafletMap);
        appState.gudep.forEach(g => {
          if (g.lat && g.lng) {
            window.L.marker([g.lat, g.lng]).addTo(leafletMap).bindPopup(`<b>${g.nama}</b><br/>${g.sakocab}<br/>Anggota: ${g.anggota}`);
          }
        });
      }
    } catch {
      showToast('Gagal memuat peta Leaflet. Periksa koneksi internet.', 'error');
    }
  }
}

function openHeaderModal(sectionKey, cfg, container) {
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">Edit Header & Tautan Utama</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-ana-header" class="p-6 space-y-3 text-xs">
      <div><label class="block font-bold mb-1">Judul Halaman</label><input name="title" required value="${cfg.title.replace(/"/g, '&quot;')}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div><label class="block font-bold mb-1">Deskripsi</label><textarea name="desc" rows="2" required class="w-full px-3 py-2 rounded-xl border border-slate-200">${cfg.desc}</textarea></div>
      <div><label class="block font-bold mb-1">Sisipkan Link Utama (Google Drive / Sheets / Looker / Web)</label><input name="mainLink" type="url" placeholder="https://..." value="${cfg.mainLink || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div><label class="block font-bold mb-1">Label Tombol Link</label><input name="mainLinkLabel" placeholder="Buka Tautan" value="${cfg.mainLinkLabel || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan Perubahan</button>
      </div>
    </form>
  `);

  document.getElementById('form-ana-header').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    cfg.title = fd.get('title');
    cfg.desc = fd.get('desc');
    cfg.mainLink = fd.get('mainLink').trim();
    cfg.mainLinkLabel = fd.get('mainLinkLabel').trim() || 'Buka Tautan';
    saveState('analitik', appState.analitik);
    closeModal();
    render(container, sectionKey);
    showToast('Header & tautan utama diperbarui!', 'success');
  });
}

function openCardModal(sectionKey, cfg, card, container) {
  const isEdit = Boolean(card);
  const icons = ['link', 'file-text', 'book-open', 'trophy', 'wallet', 'bar-chart-3', 'newspaper', 'heart-handshake', 'map-pin', 'image', 'share-2', 'award'];
  openModal(`
    <div class="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
      <h3 class="font-bold text-sm">${isEdit ? 'Edit Kartu & Tautan' : 'Tambah Kartu / Tautan Baru'}</h3>
      <button onclick="window.SIMAT.closeModal()" class="text-white/70 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form id="form-ana-card" class="p-6 space-y-3 text-xs">
      <div class="grid grid-cols-3 gap-3">
        <div class="col-span-2"><label class="block font-bold mb-1">Judul Kartu</label><input name="title" required value="${(card?.title || '').replace(/"/g, '&quot;')}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
        <div><label class="block font-bold mb-1">Ikon</label>
          <select name="icon" class="w-full px-2.5 py-2 rounded-xl border border-slate-200">
            ${icons.map(ic => `<option value="${ic}" ${card?.icon === ic ? 'selected' : ''}>${ic}</option>`).join('')}
          </select>
        </div>
      </div>
      <div><label class="block font-bold mb-1">Deskripsi Singkat</label><textarea name="desc" rows="2" required class="w-full px-3 py-2 rounded-xl border border-slate-200">${card?.desc || ''}</textarea></div>
      <div><label class="block font-bold mb-1">Sisipkan Link URL (Opsional)</label><input name="link" type="url" placeholder="https://drive.google.com/..." value="${card?.link || ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div><label class="block font-bold mb-1">Label Tombol Link</label><input name="linkLabel" placeholder="Buka Tautan" value="${card?.linkLabel || 'Buka Tautan'}" class="w-full px-3 py-2 rounded-xl border border-slate-200" /></div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SIMAT.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-600">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-brand-emerald text-white font-bold">Simpan</button>
      </div>
    </form>
  `);

  document.getElementById('form-ana-card').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      id: isEdit ? card.id : 'c_' + Date.now(),
      icon: fd.get('icon'),
      title: fd.get('title'),
      desc: fd.get('desc'),
      link: fd.get('link').trim(),
      linkLabel: fd.get('linkLabel').trim() || 'Buka Tautan'
    };
    if (!Array.isArray(cfg.cards)) cfg.cards = [];
    if (isEdit) {
      cfg.cards = cfg.cards.map(x => x.id === card.id ? payload : x);
    } else {
      cfg.cards.push(payload);
    }
    saveState('analitik', appState.analitik);
    closeModal();
    render(container, sectionKey);
    showToast(isEdit ? 'Kartu & tautan diperbarui!' : 'Kartu baru ditambahkan!', 'success');
  });
}
