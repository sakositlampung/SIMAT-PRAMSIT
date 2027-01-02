// State terpusat & persistensi LocalStorage (+ Firebase sync hook)
export const defaultUsers = [
  { id: 1, gudep: 'SDIT Permata Bunda 1', nama: 'Superadmin SIMAT', username: 'superadmin', email: 'superadmin@simat-lampung.id', password: 'admin123', role: 'Superadmin', sakocab: 'Semua', gudep: '', status: 'Aktif' },
  { id: 2, nama: 'Admin Sakocab Bandar Lampung', username: 'sakocab', email: 'sakocab@simat-lampung.id', password: 'sakocab123', role: 'Admin Sakocab', sakocab: 'Bandar Lampung', gudep: '', status: 'Aktif' },
  { id: 3, nama: 'Admin Gudep SDIT Permata Bunda 1', username: 'gudep', email: 'gudep@simat-lampung.id', password: 'gudep123', role: 'Admin Gudep', sakocab: 'Bandar Lampung', gudep: 'SDIT Permata Bunda 1', status: 'Aktif' },
  { id: 4, nama: 'Admin Gudep SMPIT Baitul Jannah', username: 'gudep2', email: 'gudep2@simat-lampung.id', password: 'gudep123', role: 'Admin Gudep', sakocab: 'Bandar Lampung', gudep: 'SMPIT Baitul Jannah', status: 'Aktif' }
];

export const ALL_MENUS = [
  'dashboard','organisasi','gudep','adm_gudep','kegiatan','perkemahan','pembinaan',
  'karakter','peta','prestasi','library','keuangan','monev','publikasi','laporan','pengaturan'
];

export const BUILTIN_MENU_LABELS = {
  dashboard: 'Dashboard',
  organisasi: 'Organisasi',
  gudep: 'Gudep & Pangkalan',
  adm_gudep: 'Administrasi Gudep',
  kegiatan: 'Kegiatan & Event',
  perkemahan: 'Perkemahan',
  pembinaan: 'Pembinaan & E-SKU',
  karakter: 'Karakter Islami',
  peta: 'Peta Sebaran',
  prestasi: 'Prestasi & Ranking',
  library: 'Digital Library',
  keuangan: 'Keuangan & Aset',
  monev: 'Monitoring & Evaluasi',
  publikasi: 'Publikasi & Media',
  laporan: 'Laporan & E-Letter',
  pengaturan: 'Pengaturan & RBAC'
};

export const defaultRolePermissions = {
  'Superadmin': [...ALL_MENUS],
  'Admin Sakocab': ['dashboard','organisasi','gudep','adm_gudep','kegiatan','perkemahan','pembinaan','karakter','peta','prestasi','library','keuangan','monev','publikasi','laporan'],
  'Admin Gudep': ['dashboard','gudep','adm_gudep','kegiatan','perkemahan','pembinaan','karakter','library','laporan']
};

export const defaultPengurusSako = [
  { id: 1, nama: 'H. Ahmad Fauzi, M.Pd', jabatan: 'Ketua SAKO Daerah', bidang: 'Pimpinan Daerah', noHp: '0812-7201-1101', masaBakti: '2025–2029', status: 'Aktif' },
  { id: 2, nama: 'Ust. Rahmat Hidayat, S.Pd', jabatan: 'Sekretaris Daerah', bidang: 'Kesekretariatan & SIMAT', noHp: '0813-6902-2202', masaBakti: '2025–2029', status: 'Aktif' },
  { id: 3, nama: 'Dra. Siti Maryam', jabatan: 'Bendahara Daerah', bidang: 'Keuangan & Aset', noHp: '0852-6803-3303', masaBakti: '2025–2029', status: 'Aktif' },
  { id: 4, nama: 'Kak M. Yusuf, M.Pd.I', jabatan: 'Waka Binamuda', bidang: 'Pembinaan Peserta Didik', noHp: '0812-7305-5505', masaBakti: '2025–2029', status: 'Aktif' }
];

export const defaultKetuaSakocab = [
  { id: 1, sakocab: 'Bandar Lampung', nama: 'Kak Dr. Hendra Wijaya, M.Pd', jabatan: 'Ketua SAKO Cabang', noHp: '0812-7100-1001', masaBakti: '2025–2029', status: 'Aktif' },
  { id: 2, sakocab: 'Metro', nama: 'Kak Drs. H. Sulaiman', jabatan: 'Ketua SAKO Cabang', noHp: '0852-7200-2002', masaBakti: '2025–2029', status: 'Aktif' },
  { id: 3, sakocab: 'Lampung Selatan', nama: 'Kak Budi Santoso, S.Pd', jabatan: 'Ketua SAKO Cabang', noHp: '0821-7300-3003', masaBakti: '2025–2029', status: 'Aktif' },
  { id: 4, sakocab: 'Lampung Tengah', nama: 'Kak M. Irfan, M.Pd.I', jabatan: 'Ketua SAKO Cabang', noHp: '0813-7400-4004', masaBakti: '2025–2029', status: 'Aktif' },
  { id: 5, sakocab: 'Pringsewu', nama: 'Kak Rina Marlina, S.Pd', jabatan: 'Ketua SAKO Cabang', noHp: '0853-7500-5005', masaBakti: '2025–2029', status: 'Aktif' }
];

export const defaultCustomMenus = [];

export const defaultGudep = [
  { id: 1, gudep: 'SDIT Permata Bunda 1', kode: '18.01.001-002', nama: 'SDIT Permata Bunda 1', sakocab: 'Bandar Lampung', jenjang: 'Siaga & Penggalang', kamabigus: 'H. Ahmad Fauzi, M.Pd', noHpKaGudep: '0812-7201-1101', anggota: 245, garuda: 12, status: 'Aktif', lat: -5.3824, lng: 105.2581, akreditasi: 'A' },
  { id: 2, kode: '18.01.015-016', nama: 'SMPIT Baitul Jannah', sakocab: 'Bandar Lampung', jenjang: 'Penggalang', kamabigus: 'Ust. Rahmat Hidayat', noHpKaGudep: '0813-6902-2202', anggota: 312, garuda: 18, status: 'Aktif', lat: -5.3941, lng: 105.2145, akreditasi: 'A' },
  { id: 3, kode: '18.02.003-004', nama: 'SMAIT Al-Kautsar Metro', sakocab: 'Metro', jenjang: 'Penegak', kamabigus: 'Dra. Siti Maryam', noHpKaGudep: '0852-6803-3303', anggota: 198, garuda: 15, status: 'Aktif', lat: -5.1131, lng: 105.3067, akreditasi: 'A' },
  { id: 4, kode: '18.03.007-008', nama: 'SDIT Harapan Insani', sakocab: 'Lampung Selatan', jenjang: 'Siaga', kamabigus: 'Budi Santoso, S.Pd', noHpKaGudep: '0821-7704-4404', anggota: 140, garuda: 6, status: 'Aktif', lat: -5.7336, lng: 105.5952, akreditasi: 'B' },
  { id: 5, kode: '18.04.011-012', nama: 'SMPIT Insan Kamil', sakocab: 'Lampung Tengah', jenjang: 'Penggalang', kamabigus: 'M. Yusuf, M.Pd.I', noHpKaGudep: '0812-7305-5505', anggota: 215, garuda: 9, status: 'Aktif', lat: -4.9625, lng: 105.2163, akreditasi: 'A' },
  { id: 6, kode: '18.05.005-006', nama: 'SDIT Cahaya Madani', sakocab: 'Pringsewu', jenjang: 'Siaga & Penggalang', kamabigus: 'Rina Marlina, S.Pd', noHpKaGudep: '0853-7906-6606', anggota: 164, garuda: 5, status: 'Perlu Update', lat: -5.3589, lng: 104.9746, akreditasi: 'B' },
  { id: 7, kode: '18.01.021-022', nama: 'TKIT Permata Bunda', sakocab: 'Bandar Lampung', jenjang: 'Pra Siaga', kamabigus: 'Bunda Siti Aminah, S.Pd', noHpKaGudep: '0819-7807-7707', anggota: 85, garuda: 0, status: 'Aktif', lat: -5.3850, lng: 105.2602, akreditasi: 'A' },
  { id: 8, kode: '18.02.019-020', nama: 'PAUDIT & TKIT Al-Muhsin Metro', sakocab: 'Metro', jenjang: 'Pra Siaga', kamabigus: 'Bunda Nurhayati, S.Pd.AUD', noHpKaGudep: '0822-8108-8808', anggota: 72, garuda: 0, status: 'Aktif', lat: -5.1180, lng: 105.3110, akreditasi: 'A' }
];

export const defaultPembina = [
  { id: 1, gudep: 'SDIT Permata Bunda 1', nta: '18.01.1985.0001', nama: 'Kak Ahmad Fauzi, M.Pd', gudep: 'SDIT Permata Bunda 1', sakocab: 'Bandar Lampung', jabatan: 'Pembina Gudep', kualifikasi: 'KML', noHp: '0812-7201-1101', status: 'Aktif' },
  { id: 2, nta: '18.01.1990.0014', nama: 'Kak Rahmat Hidayat, S.Pd', gudep: 'SMPIT Baitul Jannah', sakocab: 'Bandar Lampung', jabatan: 'Pembina Penggalang', kualifikasi: 'KML', noHp: '0813-6902-2202', status: 'Aktif' },
  { id: 3, nta: '18.02.1987.0008', nama: 'Kak Siti Maryam, M.Pd', gudep: 'SMAIT Al-Kautsar Metro', sakocab: 'Metro', jabatan: 'Pembina Penegak', kualifikasi: 'KPD', noHp: '0852-6803-3303', status: 'Aktif' },
  { id: 4, nta: '18.03.1992.0021', nama: 'Kak Budi Santoso, S.Pd', gudep: 'SDIT Harapan Insani', sakocab: 'Lampung Selatan', jabatan: 'Pembina Siaga', kualifikasi: 'KMD', noHp: '0821-7704-4404', status: 'Aktif' },
  { id: 5, nta: '18.04.1989.0019', nama: 'Kak M. Yusuf, M.Pd.I', gudep: 'SMPIT Insan Kamil', sakocab: 'Lampung Tengah', jabatan: 'Pembina Penggalang', kualifikasi: 'KML', noHp: '0812-7305-5505', status: 'Aktif' },
  { id: 6, nta: '18.05.1993.0005', nama: 'Kak Rina Marlina, S.Pd', gudep: 'SDIT Cahaya Madani', sakocab: 'Pringsewu', jabatan: 'Pembina Siaga', kualifikasi: 'KMD', noHp: '0853-7906-6606', status: 'Aktif' },
  { id: 7, nta: '18.01.1994.0032', nama: 'Bunda Siti Aminah, S.Pd', gudep: 'TKIT Permata Bunda', sakocab: 'Bandar Lampung', jabatan: 'Pembina Pra Siaga', kualifikasi: 'KMD', noHp: '0819-7807-7707', status: 'Aktif' },
  { id: 8, nta: '18.02.1991.0027', nama: 'Bunda Nurhayati, S.Pd.AUD', gudep: 'PAUDIT & TKIT Al-Muhsin Metro', sakocab: 'Metro', jabatan: 'Pembina Pra Siaga', kualifikasi: 'KMD', noHp: '0822-8108-8808', status: 'Aktif' }
];

export const defaultAnggota = [
  { id: 1, gudep: 'SDIT Permata Bunda 1', nta: '18.01.2026.0101', nama: 'Muhammad Al-Fatih', gudep: 'SMPIT Baitul Jannah', sakocab: 'Bandar Lampung', golongan: 'Penggalang', tingkatan: 'Terap', status: 'Aktif' },
  { id: 2, nta: '18.01.2026.0102', nama: 'Aisyah Nur Rahma', gudep: 'SDIT Permata Bunda 1', sakocab: 'Bandar Lampung', golongan: 'Siaga', tingkatan: 'Tata', status: 'Aktif' },
  { id: 3, nta: '18.02.2026.0201', nama: 'Fajar Ramadhan', gudep: 'SMAIT Al-Kautsar Metro', sakocab: 'Metro', golongan: 'Penegak', tingkatan: 'Laksana', status: 'Aktif' },
  { id: 4, nta: '18.03.2026.0301', nama: 'Zahra Amelia', gudep: 'SDIT Harapan Insani', sakocab: 'Lampung Selatan', golongan: 'Siaga', tingkatan: 'Bantu', status: 'Aktif' },
  { id: 5, nta: '18.04.2026.0401', nama: 'Rizky Pratama', gudep: 'SMPIT Insan Kamil', sakocab: 'Lampung Tengah', golongan: 'Penggalang', tingkatan: 'Rakit', status: 'Aktif' },
  { id: 6, nta: '18.05.2026.0501', nama: 'Nadia Safira', gudep: 'SDIT Cahaya Madani', sakocab: 'Pringsewu', golongan: 'Penggalang', tingkatan: 'Ramu', status: 'Aktif' }
];

export const defaultKegiatan = [
  { id: 1, gudep: 'SDIT Permata Bunda 1', nama: 'Kemah Ukhuwah Wilayah Lampung 2026', tanggal: '2026-11-12', lokasi: 'Bumi Perkemahan Tahura', sakocab: 'Semua', peserta: 1250, status: 'Terjadwal' },
  { id: 2, nama: 'Kursus Mahir Dasar (KMD) Pembina SIT', tanggal: '2026-09-20', lokasi: 'Bandar Lampung', sakocab: 'Bandar Lampung', peserta: 120, status: 'Selesai' },
  { id: 3, nama: 'Jambore Daerah Sako SIT Metro', tanggal: '2026-12-05', lokasi: 'Kota Metro', sakocab: 'Metro', peserta: 480, status: 'Pendaftaran' },
  { id: 4, nama: 'Bakti Sosial & Ekspedisi Peduli Lingkungan', tanggal: '2026-10-18', lokasi: 'Kalianda, Lamsel', sakocab: 'Lampung Selatan', peserta: 320, status: 'Berjalan' }
];

export const defaultAdmData = {
  pendaftaran: [{ id: 1, gudep: 'SDIT Permata Bunda 1', nama: 'Hamzah Al-Ayyubi', ttl: 'Bandar Lampung, 12-03-2013', alamat: 'Jl. Pramuka No. 10', ortu: 'H. Sulaiman', tanggal: '2026-08-01' }],
  induk: [{ id: 1, gudep: 'SDIT Permata Bunda 1', nta: '18.01.001.0012', nama: 'Muhammad Al-Fatih', golongan: 'Penggalang', tglMasuk: '2024-07-15', regu: 'Rajawali' }],
  inventaris: [{ id: 1, gudep: 'SDIT Permata Bunda 1', kode: 'INV-001', barang: 'Tenda Dome Kapasitas 6', jumlah: 8, kondisi: 'Baik', lokasi: 'Gudang Gudep' }],
  tku: [{ id: 1, gudep: 'SDIT Permata Bunda 1', nama: 'Aisyah Nur Rahma', tingkatan: 'Siaga Tata', tglLantik: '2026-05-10', penguji: 'Bunda Rina' }],
  tkk: [{ id: 1, gudep: 'SDIT Permata Bunda 1', nama: 'Fajar Ramadhan', jenis: 'TKK P3K (Purwa)', tglLantik: '2026-06-14', penguji: 'Kak Rahmat' }],
  bagan: [{ id: 1, gudep: 'SDIT Permata Bunda 1', jabatan: 'Kamabigus', nama: 'H. Ahmad Fauzi, M.Pd', masaBakti: '2025–2028' }],
  logbook: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tanggal: '2026-08-17', peristiwa: 'Upacara Hari Kemerdekaan RI ke-81 & Pengibaran Bendera', catatan: 'Berjalan khidmat' }],
  kas: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tanggal: '2026-08-05', uraian: 'Iuran Regu Bulan Agustus', masuk: 450000, keluar: 0 }],
  agenda: [{ id: 1, gudep: 'SDIT Permata Bunda 1', noSurat: '012/Gudep-001/VIII/2026', jenis: 'Keluar', perihal: 'Undangan Kemah Ukhuwah', tujuan: 'Orang Tua Wali' }],
  ekspedisi: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tanggal: '2026-08-06', noSurat: '012/Gudep-001/VIII/2026', penerima: 'Wali Murid Kelas 7', paraf: 'Terkirim' }],
  notulen: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tanggal: '2026-08-02', agenda: 'Rapat Persiapan Perkemahan', keputusan: 'Disepakati lokasi di Tahura' }],
  tamu: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tanggal: '2026-08-10', nama: 'Kak Dr. Hendra', instansi: 'Kwarcab Bandar Lampung', keperluan: 'Visitasi Akreditasi' }],
  hadir: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tanggal: '2026-08-14', regu: 'Rajawali', hadir: 9, tabungan: 90000 }],
  mingguan: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tanggal: '2026-08-14', materi: 'Pionering & Tali Temali', pembina: 'Kak Rahmat', keterangan: 'Terlaksana' }],
  triwulan: [{ id: 1, gudep: 'SDIT Permata Bunda 1', periode: 'Triwulan III 2026', program: 'Ujian SKU Ramu & Rakit', target: '80% Peserta', status: 'Berjalan' }],
  tahunan: [{ id: 1, gudep: 'SDIT Permata Bunda 1', tahun: '2026/2027', program: 'Kemah Ukhuwah Wilayah & Pelantikan', anggaran: 'Rp 15.000.000', status: 'Terjadwal' }]
};

// Konten 7 Menu High Level & Analitik (Editable + Sisipkan Link oleh Superadmin)
export const defaultAnalitikConfig = {
  karakter: {
    title: 'Karakter Islami',
    desc: 'Pemantauan pembiasaan ibadah & akhlak khas Pramuka SIT Lampung.',
    mainLink: '',
    mainLinkLabel: 'Buka Form Mutaba’ah',
    cards: [
      { id: 'k1', icon: 'heart-handshake', title: 'Mutaba’ah Yaumiyah', desc: 'Sholat berjamaah, tilawah, dan dzikir pagi-petang.', link: '', linkLabel: 'Buka Tautan' },
      { id: 'k2', icon: 'book-open', title: 'Hafalan Al-Qur’an', desc: 'Capaian juziyah terhubung dengan kenaikan tingkat.', link: '', linkLabel: 'Buka Tautan' },
      { id: 'k3', icon: 'smile', title: 'Adab & Kepedulian Sosial', desc: 'Jurnal kebaikan harian dan bakti masyarakat.', link: '', linkLabel: 'Buka Tautan' }
    ]
  },
  peta: {
    title: 'Peta Sebaran GIS',
    desc: 'Titik koordinat pangkalan Gudep SIT se-Provinsi Lampung.',
    mainLink: '',
    mainLinkLabel: 'Buka Google Maps / GIS',
    cards: [
      { id: 'p1', icon: 'map-pin', title: 'Sebaran SAKO Cabang', desc: '5 SAKO Cabang aktif terhubung dalam peta interaktif.', link: '', linkLabel: 'Detail Peta' }
    ]
  },
  prestasi: {
    title: 'Prestasi & Ranking',
    desc: 'Papan peringkat Gudep berprestasi & perolehan kejuaraan.',
    mainLink: '',
    mainLinkLabel: 'Lihat Rekap Spreadsheet',
    cards: [
      { id: 'pr1', icon: 'trophy', title: 'Juara Umum Kemah Ukhuwah', desc: 'SMPIT Baitul Jannah — Bandar Lampung (980 Poin).', link: '', linkLabel: 'Lihat Sertifikat' },
      { id: 'pr2', icon: 'medal', title: 'Gudep Teraktif Administrasi', desc: 'SDIT Permata Bunda 1 — Akreditasi A (945 Poin).', link: '', linkLabel: 'Lihat Detail' },
      { id: 'pr3', icon: 'award', title: 'Pembina Teladan 2026', desc: 'Kak Rahmat Hidayat, S.Pd — SAKO Cabang Bandar Lampung.', link: '', linkLabel: 'Profil' }
    ]
  },
  library: {
    title: 'Digital Library',
    desc: 'Kumpulan modul, Jukran Kwarnas, dan materi latihan Pramuka SIT.',
    mainLink: '',
    mainLinkLabel: 'Buka Google Drive Library',
    cards: [
      { id: 'l1', icon: 'file-text', title: 'Jukran Administrasi Gudep', desc: 'Panduan resmi buku administrasi satuan Kwarnas.', link: '', linkLabel: 'Unduh PDF' },
      { id: 'l2', icon: 'book', title: 'Kurikulum Pramuka SIT', desc: 'Silabus pembinaan Siaga, Penggalang, dan Penegak.', link: '', linkLabel: 'Unduh Modul' },
      { id: 'l3', icon: 'music', title: 'Mars & Hymne Pramuka', desc: 'Arsip audio dan lirik upacara resmi.', link: '', linkLabel: 'Buka Arsip' }
    ]
  },
  keuangan: {
    title: 'Keuangan & Aset',
    desc: 'Ringkasan kas daerah, iuran, realisasi program, dan inventaris sarana.',
    mainLink: '',
    mainLinkLabel: 'Buka Laporan Kas (Sheets)',
    cards: [
      { id: 'ke1', icon: 'wallet', title: 'Saldo Kas Daerah', desc: 'Rp 48.750.000 (Terkendali & Transparan).', link: '', linkLabel: 'Lihat Rincian' },
      { id: 'ke2', icon: 'trending-up', title: 'Realisasi Program', desc: '78% anggaran terserap untuk kegiatan pembinaan.', link: '', linkLabel: 'Laporan Realisasi' },
      { id: 'ke3', icon: 'package', title: 'Aset & Perlengkapan', desc: '32 unit tenda, HT, dan perangkat sound system.', link: '', linkLabel: 'Daftar Aset' }
    ]
  },
  monev: {
    title: 'Monitoring & Evaluasi',
    desc: 'Evaluasi berkala kualitas pembinaan, akreditasi, dan pelaporan Gudep.',
    mainLink: '',
    mainLinkLabel: 'Buka Dashboard Looker / Form',
    cards: [
      { id: 'm1', icon: 'bar-chart-3', title: 'Kelengkapan Data', desc: '92% pangkalan telah memperbarui data semester ini.', link: '', linkLabel: 'Lihat Progres' },
      { id: 'm2', icon: 'check-circle-2', title: 'Visitasi Akreditasi', desc: '14 Gudep dijadwalkan visitasi Triwulan IV.', link: '', linkLabel: 'Jadwal Visitasi' },
      { id: 'm3', icon: 'alert-triangle', title: 'Tindak Lanjut', desc: '1 Gudep perlu pembaruan data Kamabigus.', link: '', linkLabel: 'Detail' }
    ]
  },
  publikasi: {
    title: 'Publikasi & Media',
    desc: 'Berita resmi, dokumentasi foto, dan kanal media sosial Pramuka SIT Lampung.',
    mainLink: '',
    mainLinkLabel: 'Buka Portal Berita / Drive',
    cards: [
      { id: 'pu1', icon: 'newspaper', title: 'Rilis Kemah Ukhuwah 2026', desc: 'Publikasi resmi portal berita daerah Lampung.', link: '', linkLabel: 'Baca Berita' },
      { id: 'pu2', icon: 'image', title: 'Galeri Dokumentasi', desc: 'Arsip foto resolusi tinggi kegiatan cabang.', link: '', linkLabel: 'Buka Galeri' },
      { id: 'pu3', icon: 'share-2', title: 'Kanal Sosial Media', desc: 'Integrasi Instagram, YouTube, & Website resmi.', link: '', linkLabel: 'Kunjungi Kanal' }
    ]
  }
};

export function loadState(key, fallback) {
  try {
    const v = localStorage.getItem('simat_mod_' + key);
    return v ? JSON.parse(v) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

export function saveState(key, val) {
  try {
    localStorage.setItem('simat_mod_' + key, JSON.stringify(val));
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }
  if (window.firebaseSync && window.firebaseSync.enabled) {
    window.firebaseSync.pushState(key, val);
  }
}

export const appState = {
  users: loadState('users', defaultUsers),
  rolePermissions: loadState('roles', defaultRolePermissions),
  gudep: loadState('gudep', defaultGudep),
  anggota: loadState('anggota', defaultAnggota),
  pembina: loadState('pembina', defaultPembina),
  kegiatan: loadState('kegiatan', defaultKegiatan),
  admData: loadState('admData', defaultAdmData),
  analitik: loadState('analitik', defaultAnalitikConfig),
  pengurusSako: loadState('pengurusSako', defaultPengurusSako),
  ketuaSakocab: loadState('ketuaSakocab', defaultKetuaSakocab),
  customMenus: loadState('customMenus', defaultCustomMenus),
  currentUser: null,
  currentRole: 'Superadmin',
  currentRegion: 'all',
  currentPage: 'dashboard',
  currentAdmTab: 'pendaftaran',
  currentGudepTab: 'pangkalan',
  searchQuery: ''
};


// =========================================================================
// ACCOUNT-BASED ACCESS SCOPE HELPERS (Superadmin / Admin Sakocab / Admin Gudep)
// =========================================================================
export function getUserScope() {
  const user = appState.currentUser || {};
  const role = appState.currentRole || user.role || 'Superadmin';
  const isSuper = role === 'Superadmin';
  const isSakocab = role === 'Admin Sakocab';
  const isGudep = role === 'Admin Gudep';

  // Fallback jika akun lama di localStorage belum punya field gudep
  let userGudep = user.gudep || '';
  if (isGudep && !userGudep) {
    const matched = appState.gudep.find(g =>
      user.nama && user.nama.toLowerCase().includes(g.nama.toLowerCase().split(' ').slice(0, 2).join(' '))
    );
    userGudep = matched ? matched.nama : (appState.gudep[0]?.nama || '');
  }

  let userSakocab = user.sakocab || 'Bandar Lampung';
  if (isGudep && userGudep) {
    const gObj = appState.gudep.find(g => g.nama === userGudep);
    if (gObj?.sakocab) userSakocab = gObj.sakocab;
  }

  return {
    role,
    isSuper,
    isSakocab,
    isGudep,
    sakocab: isSuper ? appState.currentRegion : userSakocab,
    gudep: isGudep ? userGudep : ''
  };
}

export function getScopedGudep() {
  const scope = getUserScope();
  return appState.gudep.filter(g => {
    if (scope.isGudep) return g.nama === scope.gudep;
    if (scope.isSakocab) return g.sakocab === scope.sakocab;
    return scope.sakocab === 'all' || g.sakocab === scope.sakocab;
  });
}

export function getScopedAnggota() {
  const scope = getUserScope();
  return appState.anggota.filter(a => {
    if (scope.isGudep) return a.gudep === scope.gudep;
    if (scope.isSakocab) return a.sakocab === scope.sakocab;
    return scope.sakocab === 'all' || a.sakocab === scope.sakocab;
  });
}

export function getScopedPembina() {
  const scope = getUserScope();
  return (appState.pembina || []).filter(p => {
    if (scope.isGudep) return p.gudep === scope.gudep;
    if (scope.isSakocab) return p.sakocab === scope.sakocab;
    return scope.sakocab === 'all' || p.sakocab === scope.sakocab;
  });
}

export function getScopedAdm(tab) {
  const scope = getUserScope();
  const list = appState.admData[tab] || [];
  if (scope.isGudep) {
    return list.filter(r => !r.gudep || r.gudep === scope.gudep);
  }
  if (scope.isSakocab) {
    const allowedGudep = new Set(appState.gudep.filter(g => g.sakocab === scope.sakocab).map(g => g.nama));
    return list.filter(r => !r.gudep || allowedGudep.has(r.gudep));
  }
  return list;
}
