import { useNavigate, useLocation } from 'react-router-dom';

const NAMA_PERAN = { admin: 'Administrator', petugas: 'Petugas', pembimbing: 'Pembimbing' };

export default function Beranda() {
  const pindah = useNavigate();
  const { state } = useLocation();
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const bolehIsi = ['admin', 'petugas'].includes(pengguna.peran);
  const tanggal = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <p className="redup">{tanggal}</p>
      <h1>Halo, {pengguna.nama}</h1>
      <p className="redup">Masuk sebagai {NAMA_PERAN[pengguna.peran] || pengguna.peran}.</p>

      {state?.pesan && <div className="sukses">{state.pesan}</div>}

      <div className="aksi-daftar">
        {bolehIsi && (
          <button className="aksi utama" onClick={() => pindah('/ceklist/baru')}>
            <strong>Isi ceklist hari ini</strong>
            <span>Catat kondisi semua peralatan Elban.</span>
          </button>
        )}
        <button className="aksi" onClick={() => pindah('/unduh')}>
          <strong>Unduh data ceklist</strong>
          <span>Simpan ceklist sebagai file CSV untuk spreadsheet.</span>
        </button>
      </div>
    </>
  );
}