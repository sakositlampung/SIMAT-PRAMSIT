export function render(container) {
  container.innerHTML = `
    <div>
      <h1 class="text-xl font-extrabold text-brand-dark">Struktur Organisasi Digital</h1>
      <p class="text-xs text-slate-500">Hierarki tata kelola & susunan pengurus SAKO Pramuka SIT Daerah Lampung.</p>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3 text-center">
      <div class="max-w-sm mx-auto px-5 py-3 rounded-xl bg-brand-dark text-amber-200 font-bold text-xs shadow-sm">SAKO PRAMUKA SIT INDONESIA (Nasional)</div>
      <div class="text-slate-400 font-bold">↓</div>
      <div class="max-w-md mx-auto px-5 py-3 rounded-xl bg-brand-emerald text-white font-bold text-xs shadow-sm">SAKO PRAMUKA SIT LAMPUNG (Daerah)</div>
      <div class="text-slate-400 font-bold">↓</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
        <div class="px-4 py-3 rounded-xl bg-brand-light text-brand-dark font-bold text-xs border border-red-200">SAKO Cabang Kota / Kabupaten</div>
        <div class="px-4 py-3 rounded-xl bg-amber-50 text-amber-900 font-bold text-xs border border-amber-200">Koordinasi Wilayah Kecamatan</div>
      </div>
      <div class="text-slate-400 font-bold">↓</div>
      <div class="max-w-xl mx-auto px-5 py-3 rounded-xl bg-slate-50 text-brand-dark font-bold text-xs border border-slate-200">Gugus Depan SIT / Pangkalan Sekolah (PAUDIT • TKIT • SDIT • SMPIT • SMAIT • SMKIT)</div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      ${[
        { jab: 'Ketua SAKO Daerah', nama: 'H. Ahmad Fauzi, M.Pd', ket: 'Masa Bakti 2025–2029' },
        { jab: 'Sekretaris Daerah', nama: 'Ust. Rahmat Hidayat, S.Pd', ket: 'Koordinator Data & SIMAT' },
        { jab: 'Bendahara Daerah', nama: 'Dra. Siti Maryam', ket: 'Keuangan & Aset Daerah' }
      ].map(o => `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2">
          <div class="w-10 h-10 rounded-xl bg-brand-light text-brand-emerald flex items-center justify-center"><i data-lucide="shield-check" class="w-5 h-5"></i></div>
          <div class="text-[11px] font-bold text-amber-700 uppercase">${o.jab}</div>
          <div class="text-base font-extrabold text-brand-dark">${o.nama}</div>
          <div class="text-xs text-slate-500">${o.ket}</div>
        </div>
      `).join('')}
    </div>
  `;
}
