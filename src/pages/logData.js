export const AKSI = {
  LOGIN_BERHASIL: 'Login berhasil',
  LOGIN_GAGAL: 'Login gagal',
  CEKLIST_DIBUAT: 'Ceklist dibuat',
  CEKLIST_DISETUJUI: 'Ceklist disetujui',
  SETUJU_GAGAL: 'Persetujuan gagal',
  UNDUH_PDF: 'Unduh PDF',
  UNDUH_EXCEL: 'Unduh Excel',
  UNDUH_CSV: 'Unduh CSV',
  PETUGAS_TAMBAH: 'Petugas ditambah',
  PETUGAS_UBAH: 'Petugas diubah',
  PETUGAS_HAPUS: 'Petugas dihapus',
  PEMBERI_TAMBAH: 'Pemberi ditambah',
  PEMBERI_UBAH: 'Pemberi diubah',
  PEMBERI_HAPUS: 'Pemberi dihapus',
    PERALATAN_TAMBAH: 'Peralatan ditambah',
  PERALATAN_UBAH: 'Peralatan diubah',
  PERALATAN_HAPUS: 'Peralatan dihapus',
  AKUN_DIBUAT: 'Akun dibuat',
  TTD_DIPERBARUI: 'Tanda tangan diperbarui',
};

export const NAMA_PERAN = {
  admin: 'Admin',
  operator: 'Operator',
  pembimbing: 'Pemberi perintah',
};

export function warna(aksi) {
  if (aksi.endsWith('_GAGAL') || aksi.endsWith('_HAPUS')) return 'log-merah';
  if (aksi === 'CEKLIST_DISETUJUI' || aksi === 'LOGIN_BERHASIL') return 'log-hijau';
  if (aksi.endsWith('_UBAH') || aksi === 'TTD_DIPERBARUI') return 'log-kuning';
  return 'log-biru';
}