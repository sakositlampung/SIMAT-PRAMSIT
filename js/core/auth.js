import { appState } from './state.js';
import { showToast, refreshIcons } from './ui.js';

const scoutQuotes = [
  '"Satyaku Kudarmakan, Darmaku Kubaktikan — terus bergerak menebar manfaat."',
  '"Seorang Pramuka tidak pernah terkejut; ia tahu apa yang harus dilakukan saat sesuatu yang tak terduga terjadi."',
  '"Ikhlas Bakti Bina Bangsa, Berbudi Bawa Laksana."',
  '"Mendidik generasi Qur’ani yang tangguh, mandiri, berakhlak mulia, dan cinta tanah air."'
];

export function updateLoginGreeting() {
  const now = new Date();
  const hour = now.getHours();
  let greet = 'Selamat Malam, Pandu Hebat!';
  let icon = 'moon';
  if (hour >= 4 && hour < 11) { greet = 'Selamat Pagi, Pandu Hebat!'; icon = 'sun'; }
  else if (hour >= 11 && hour < 15) { greet = 'Selamat Siang, Pandu Hebat!'; icon = 'sun'; }
  else if (hour >= 15 && hour < 18) { greet = 'Selamat Sore, Pandu Hebat!'; icon = 'sunset'; }

  const gEl = document.getElementById('dynamic-greeting');
  const cEl = document.getElementById('dynamic-clock');
  const iEl = document.getElementById('greeting-icon');
  const qEl = document.getElementById('dynamic-quote');

  if (gEl) gEl.textContent = greet;
  if (cEl) cEl.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
  if (iEl) iEl.setAttribute('data-lucide', icon);
  if (qEl && !qEl.dataset.set) {
    qEl.textContent = scoutQuotes[Math.floor(Math.random() * scoutQuotes.length)];
    qEl.dataset.set = '1';
  }
  refreshIcons();
}

export function renderCustomSidebarMenus() {
  const navWrap = document.getElementById('custom-menus-nav');
  const section = document.getElementById('custom-menus-section');
  if (!navWrap || !section) return;

  const menus = appState.customMenus || [];
  if (!menus.length) {
    navWrap.innerHTML = '';
    section.classList.add('hidden');
    return;
  }

  navWrap.innerHTML = menus.map(m => `
    <button data-nav="${m.key}" onclick="window.SIMAT.navigate('${m.key}')" class="nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-amber-50/85 hover:bg-white/10 hover:text-white transition-all">
      <i data-lucide="${m.icon || 'folder'}" class="w-4 h-4 shrink-0"></i>
      <span class="sidebar-label truncate">${m.title}</span>
    </button>
  `).join('');

  section.classList.remove('hidden');
}

export function applyRoleVisibility() {
  renderCustomSidebarMenus();

  const allowed = appState.rolePermissions[appState.currentRole] || [];
  const isRealSuper = appState.currentUser?.role === 'Superadmin';

  // Role switcher HANYA tampil untuk akun Superadmin asli
  const rs = document.getElementById('role-switcher');
  if (rs) {
    if (isRealSuper) {
      rs.style.display = '';
      rs.classList.remove('hidden');
      rs.classList.add('xl:block');
      rs.value = appState.currentRole;
    } else {
      rs.style.display = 'none';
      rs.classList.add('hidden');
      rs.classList.remove('xl:block');
    }
  }

  document.querySelectorAll('[data-nav]').forEach(btn => {
    const key = btn.getAttribute('data-nav');
    if (appState.currentRole === 'Superadmin' || allowed.includes(key)) {
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  });

  // Sembunyikan header "Menu Tambahan" jika tidak ada menu kustom yang terlihat untuk role saat ini
  const section = document.getElementById('custom-menus-section');
  const navWrap = document.getElementById('custom-menus-nav');
  if (section && navWrap) {
    const visibleCustom = navWrap.querySelectorAll('[data-nav]:not(.hidden)').length;
    section.classList.toggle('hidden', visibleCustom === 0);
  }

  refreshIcons();
}

export function enterApp(onNavigate) {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('mobile-bottom-nav')?.classList.remove('hidden');

  const displayName = appState.currentUser?.nama || appState.currentRole;
  document.getElementById('topbar-role-name').textContent = displayName;
  document.getElementById('topbar-avatar').textContent = displayName.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

  applyRoleVisibility();
  onNavigate('dashboard');
}

export function handleLoginSubmit(e, onNavigate) {
  e.preventDefault();
  const u = document.getElementById('login-username').value.trim().toLowerCase();
  const p = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');

  const found = appState.users.find(x => (x.username.toLowerCase() === u || x.email.toLowerCase() === u) && x.password === p);
  if (!found) {
    errEl.textContent = 'Username/Email atau kata sandi tidak sesuai!';
    errEl.classList.remove('hidden');
    return;
  }
  if (found.status !== 'Aktif') {
    errEl.textContent = 'Akun ini sedang dinonaktifkan oleh Superadmin.';
    errEl.classList.remove('hidden');
    return;
  }

  errEl.classList.add('hidden');
  appState.currentUser = found;
  appState.currentRole = found.role;
  localStorage.setItem('simat_mod_session', JSON.stringify(found));
  enterApp(onNavigate);
  showToast(`Selamat datang, ${found.nama}!`, 'success');
}

export function handleLogout() {
  localStorage.removeItem('simat_mod_session');
  appState.currentUser = null;
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('mobile-bottom-nav')?.classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
  const pw = document.getElementById('login-password');
  if (pw) pw.value = '';
  showToast('Anda telah keluar dari portal.', 'info');
}
