// Helper UI, Toast, Modal, Smart ID, QR, dan Lazy-Loader Library Berat
const loadedScripts = new Set();

export function loadExternalScript(src) {
  if (loadedScripts.has(src)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => { loadedScripts.add(src); resolve(); };
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

export function loadExternalCSS(href) {
  if (loadedScripts.has(href)) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = href;
  document.head.appendChild(l);
  loadedScripts.add(href);
}

export function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

export function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const colors = {
    success: 'bg-brand-dark text-white border-amber-400',
    error: 'bg-red-700 text-white border-red-300',
    info: 'bg-amber-600 text-white border-amber-200'
  };
  el.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-xl border-l-4 text-xs font-semibold flex items-center gap-2 transition-all ${colors[type] || colors.success}`;
  el.innerHTML = `<i data-lucide="${type === 'error' ? 'alert-circle' : type === 'info' ? 'info' : 'check-circle-2'}" class="w-4 h-4 shrink-0"></i><span>${msg}</span>`;
  container.appendChild(el);
  refreshIcons();
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3000);
}

export function openModal(html) {
  const overlay = document.getElementById('modal-overlay');
  const content = document.getElementById('modal-content');
  content.innerHTML = html;
  overlay.classList.remove('hidden');
  overlay.classList.add('flex');
  refreshIcons();
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;
  overlay.classList.add('hidden');
  overlay.classList.remove('flex');
}

export function openSmartIdModal(nama, nta, role) {
  openModal(`
    <div class="p-6 text-center space-y-4">
      <div class="rounded-2xl p-5 text-white text-left shadow-lg relative overflow-hidden" style="background: linear-gradient(135deg, #5C0A0A 0%, #B91C1C 60%, #F59E0B 100%);">
        <div class="flex items-center justify-between mb-4">
          <div class="text-[10px] font-bold uppercase tracking-widest text-amber-200">Kartu Tanda Anggota Digital</div>
          <i data-lucide="compass" class="w-5 h-5 text-amber-200"></i>
        </div>
        <div class="text-lg font-extrabold">${nama}</div>
        <div class="text-xs font-mono text-amber-100 mt-1">NTA: ${nta}</div>
        <div class="mt-4 inline-block px-2.5 py-1 rounded-lg bg-white/20 text-[10px] font-bold uppercase">${role} • SAKO SIT LAMPUNG</div>
      </div>
      <button onclick="window.SIMAT.closeModal()" class="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">Tutup</button>
    </div>
  `);
}

export function openQrModal() {
  openModal(`
    <div class="p-6 text-center space-y-3">
      <div class="w-14 h-14 mx-auto rounded-2xl bg-brand-light text-brand-emerald flex items-center justify-center"><i data-lucide="qr-code" class="w-8 h-8"></i></div>
      <h3 class="font-extrabold text-brand-dark text-base">Pemindai QR Absensi</h3>
      <p class="text-xs text-slate-500">Arahkan kamera ke Smart ID Card anggota untuk mencatat kehadiran otomatis.</p>
      <button onclick="window.SIMAT.closeModal(); window.SIMAT.showToast('Simulasi scan QR berhasil dicatat!', 'success')" class="w-full py-2.5 rounded-xl bg-brand-emerald text-white font-bold text-xs">Simulasikan Scan Berhasil</button>
      <button onclick="window.SIMAT.closeModal()" class="w-full py-2 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs">Batal</button>
    </div>
  `);
}

export async function exportToExcel(data, filename = 'data-simat') {
  try {
    if (!window.XLSX) {
      showToast('Memuat modul Excel...', 'info');
      await loadExternalScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
    }
    const ws = window.XLSX.utils.json_to_sheet(data);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'Data');
    window.XLSX.writeFile(wb, `${filename}.xlsx`);
    showToast(`Berhasil mengunduh ${filename}.xlsx`, 'success');
  } catch {
    showToast('Gagal memuat modul Excel. Periksa koneksi internet.', 'error');
  }
}

export async function exportToPDF(title, headers, rows, filename = 'laporan-simat') {
  try {
    if (!window.jspdf) {
      showToast('Memuat modul PDF...', 'info');
      await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      await loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js');
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFillColor(153, 27, 27);
    doc.rect(0, 0, 210, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text('SIMAT PRAMUKA SIT LAMPUNG', 14, 10);
    doc.setFontSize(9);
    doc.text(title, 14, 16);
    doc.autoTable({ startY: 28, head: [headers], body: rows, headStyles: { fillColor: [185, 28, 28] }, styles: { fontSize: 8 } });
    doc.save(`${filename}.pdf`);
    showToast(`Berhasil mengunduh ${filename}.pdf`, 'success');
  } catch {
    showToast('Gagal memuat modul PDF. Periksa koneksi internet.', 'error');
  }
}
