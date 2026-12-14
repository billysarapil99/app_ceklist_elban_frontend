import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

const NAMA_PERAN = { admin: 'Administrator', petugas: 'Petugas', pembimbing: 'Pemberi perintah kerja' };

export default function Beranda() {
  const pindah = useNavigate();
  const { state } = useLocation();
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const bolehIsi = ['admin', 'petugas'].includes(pengguna.peran);
  const pemberi = pengguna.peran === 'pembimbing';
  const [ringkasan, setRingkasan] = useState(null);

  useEffect(() => {
    api
      .get('/ceklist-ringkasan')
      .then(({ data }) => setRingkasan(data))
      .catch(() => {});
  }, []);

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
        {pemberi && ringkasan?.menunggu_saya > 0 && (
          <button className="aksi utama" onClick={() => pindah('/riwayat?tab=saya')}>
            <strong>{ringkasan.menunggu_saya} ceklist menunggu persetujuan Anda</strong>
            <span>Periksa isinya, lalu setujui dengan tanda tangan digital.</span>
          </button>
        )}
        {bolehIsi && (
          <button className="aksi utama" onClick={() => pindah('/ceklist/baru')}>
            <strong>Isi ceklist hari ini</strong>
            <span>Catat kondisi semua peralatan Elban.</span>
          </button>
        )}
        <button className="aksi" onClick={() => pindah('/riwayat')}>
          <strong>Riwayat ceklist</strong>
          <span>
            {ringkasan
              ? `${ringkasan.menunggu} menunggu persetujuan, ${ringkasan.disetujui} disetujui`
              : 'Lihat ceklist yang sudah diisi.'}
          </span>
        </button>
        {pemberi && (
          <button className="aksi" onClick={() => pindah('/tanda-tangan')}>
            <strong>Tanda tangan saya</strong>
            <span>Gambar tanda tangan untuk persetujuan otomatis.</span>
          </button>
        )}
        <button className="aksi" onClick={() => pindah('/unduh')}>
          <strong>Unduh data ceklist</strong>
          <span>Simpan ceklist sebagai formulir Excel atau file CSV.</span>
        </button>
      </div>
    </>
  );
}