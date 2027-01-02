import { appState } from './core/state.js';
import { updateLoginGreeting, applyRoleVisibility, enterApp, handleLoginSubmit, handleLogout } from './core/auth.js';
import { showToast, closeModal, openSmartIdModal, openQrModal, refreshIcons } from './core/ui.js';
import { firebaseSync } from './core/firebase.js';

let activeCleanup = null;

const ANALITIK_KEYS = new Set(['karakter', 'peta', 'prestasi', 'library', 'keuangan', 'monev', 'publikasi']);

function renderCustomMenuPage(container, menu) {
  container.innerHTML = `
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-2xl bg-brand-light text-brand-emerald flex items-center justify-center shrink-0">
            <i data-lucide="${menu.icon || 'folder'}" class="w-5 h-5"></i>
          </div>
          <div>
            <h1 class="text-xl font-extrabold text-brand-dark">${menu.title}</h1>
            <p class="text-xs text-slate-500">${menu.desc || 'Menu kustom portal SIMAT Pramuka SIT Lampung.'}</p>
          </div>
        </div>
        ${menu.link ? `
          <a href="${menu.link}" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl bg-brand-emerald text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm hover:opacity-90">
            <i data-lucide="external-link" class="w-4 h-4"></i> Buka Tautan
          </a>
        ` : ''}
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3 text-xs leading-relaxed text-slate-600">
        ${menu.content
          ? `<div class="whitespace-pre-line">${menu.content}</div>`
          : `<p>Halaman menu <b>${menu.title}</b> dibuat oleh Superadmin. ${menu.link ? 'Klik tombol <b>Buka Tautan</b> di atas untuk mengakses sumber daya terkait.' : 'Tambahkan deskripsi atau tautan melalui menu <b>Pengaturan & RBAC</b>.'}</p>`
        }
      </div>
    </div>
  `;
}

async function navigate(page) {
  appState.currentPage = page;
  closeMobileDrawer();

  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  // Highlight active menu
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-white/15', 'text-white', 'font-bold');
    btn.classList.add('text-amber-50/85');
    if (btn.getAttribute('data-nav') === page) {
      btn.classList.add('bg-white/15', 'text-white', 'font-bold');
      btn.classList.remove('text-amber-50/85');
    }
  });

  const container = document.getElementById('main-content');
  if (!container) return;

  try {
    const customMenu = (appState.customMenus || []).find(m => m.key === page);
    if (customMenu) {
      renderCustomMenuPage(container, customMenu);
    } else if (page === 'dashboard') {
      const mod = await import('./pages/dashboard.js');
      await mod.render(container);
      activeCleanup = mod.cleanup;
    } else if (page === 'organisasi') {
      const mod = await import('./pages/organisasi.js');
      mod.render(container);
    } else if (page === 'gudep') {
      const mod = await import('./pages/gudep.js');
      await mod.render(container);
      activeCleanup = mod.cleanup;
    } else if (page === 'adm_gudep') {
      const mod = await import('./pages/adm-gudep.js');
      mod.render(container);
    } else if (page === 'kegiatan' || page === 'perkemahan' || page === 'pembinaan') {
      const mod = await import('./pages/kegiatan.js');
      if (page === 'kegiatan') mod.renderKegiatan(container);
      else if (page === 'perkemahan') mod.renderPerkemahan(container);
      else mod.renderPembinaan(container);
    } else if (ANALITIK_KEYS.has(page)) {
      const mod = await import('./pages/analitik.js');
      await mod.render(container, page);
      activeCleanup = mod.cleanup;
    } else if (page === 'laporan') {
      const mod = await import('./pages/laporan.js');
      mod.render(container);
    } else if (page === 'pengaturan') {
      const mod = await import('./pages/pengaturan.js');
      mod.render(container);
    } else {
      const mod = await import('./pages/dashboard.js');
      await mod.render(container);
      activeCleanup = mod.cleanup;
    }
  } catch (err) {
    console.error('Gagal memuat modul:', page, err);
    container.innerHTML = `<div class="p-6 bg-white rounded-2xl border border-red-200 text-xs text-red-700 font-semibold">Gagal memuat halaman <b>${page}</b>. Pastikan dijalankan melalui server lokal (Live Server) atau GitHub Pages.</div>`;
  }

  refreshIcons();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openMobileDrawer() {
  document.getElementById('sidebar')?.classList.remove('-translate-x-full');
  document.getElementById('mobile-backdrop')?.classList.remove('hidden');
}

function closeMobileDrawer() {
  document.getElementById('sidebar')?.classList.add('-translate-x-full');
  document.getElementById('mobile-backdrop')?.classList.add('hidden');
}

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const labels = document.querySelectorAll('.sidebar-label');
  if (sb.classList.contains('w-64')) {
    sb.classList.replace('w-64', 'w-20');
    labels.forEach(l => l.classList.add('hidden'));
  } else {
    sb.classList.replace('w-20', 'w-64');
    labels.forEach(l => l.classList.remove('hidden'));
  }
}

function toggleGudepSubmenu() {
  document.getElementById('gudep-submenu')?.classList.toggle('hidden');
  document.getElementById('gudep-chevron')?.classList.toggle('rotate-180');
  appState.currentGudepTab = 'pangkalan';
  navigate('gudep');
}

function openGudepTab(tab) {
  appState.currentGudepTab = tab;
  const sub = document.getElementById('gudep-submenu');
  if (sub && sub.classList.contains('hidden')) {
    sub.classList.remove('hidden');
    document.getElementById('gudep-chevron')?.classList.add('rotate-180');
  }
  navigate('gudep');
}

function toggleAdmSubmenu() {
  document.getElementById('adm-submenu')?.classList.toggle('hidden');
  document.getElementById('adm-chevron')?.classList.toggle('rotate-180');
  navigate('adm_gudep');
}

function openAdmTab(tab) {
  appState.currentAdmTab = tab;
  navigate('adm_gudep');
}

function handleRoleChange(role) {
  // Hanya akun Superadmin asli yang boleh mengganti mode role
  if (appState.currentUser?.role !== 'Superadmin') {
    showToast('Fitur ganti role hanya tersedia untuk akun Superadmin.', 'error');
    return;
  }
  appState.currentRole = role;
  document.getElementById('topbar-role-name').textContent = role === 'Superadmin' ? (appState.currentUser?.nama || role) : `Simulasi: ${role}`;
  applyRoleVisibility();
  navigate(appState.currentPage);
  showToast(`Mode tampilan diubah ke ${role}`, 'info');
}

function handleRegionChange(region) {
  appState.currentRegion = region;
  navigate(appState.currentPage);
  showToast(`Filter wilayah: ${region === 'all' ? 'Semua SAKO Cabang' : region}`, 'info');
}

function handleSearch(val) {
  appState.searchQuery = val.trim().toLowerCase();
  if (['gudep', 'kegiatan', 'adm_gudep'].includes(appState.currentPage)) {
    navigate(appState.currentPage);
  }
}

function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('simat_dark_mode', isDark ? '1' : '0');
  const icon = document.getElementById('theme-icon');
  if (icon) icon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
  refreshIcons();
}

function openMySmartId() {
  openSmartIdModal(appState.currentUser?.nama || appState.currentRole, '18.00.2026.0001', appState.currentRole);
}

// Ekspos API publik ke inline onclick HTML
window.SIMAT = {
  navigate,
  openMobileDrawer,
  closeMobileDrawer,
  toggleSidebar,
  toggleGudepSubmenu,
  openGudepTab,
  toggleAdmSubmenu,
  openAdmTab,
  handleRoleChange,
  handleRegionChange,
  handleSearch,
  handleLogout,
  toggleDarkMode,
  closeModal,
  openQrModal,
  openMySmartId,
  showToast
};

// Inisialisasi Awal
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('simat_dark_mode') === '1') {
    document.body.classList.add('dark-mode');
    document.getElementById('theme-icon')?.setAttribute('data-lucide', 'sun');
  }

  updateLoginGreeting();
  setInterval(updateLoginGreeting, 30000);
  refreshIcons();

  document.getElementById('login-form')?.addEventListener('submit', (e) => handleLoginSubmit(e, navigate));

  // Cek sesi login tersimpan
  try {
    const saved = localStorage.getItem('simat_mod_session');
    if (saved) {
      appState.currentUser = JSON.parse(saved);
      appState.currentRole = appState.currentUser.role || 'Superadmin';
      enterApp(navigate);
    }
  } catch {}

  // Inisialisasi Firebase jika pernah dikonfigurasi
  firebaseSync.init();
});
