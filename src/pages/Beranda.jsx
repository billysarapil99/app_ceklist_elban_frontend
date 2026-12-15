import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import Ikon from '../components/Ikon';
import Rangka from '../components/Rangka';
import { tanggalPendek } from '../services/format';

const NAMA_PERAN = { admin: 'Administrator', petugas: 'Petugas', pembimbing: 'Pemberi perintah kerja' };

export default function Beranda() {
  const pindah = useNavigate();
  const { state } = useLocation();
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const bolehIsi = pengguna.peran === 'operator';
  const pemberi = pengguna.peran === 'pembimbing';

  const [notif, setNotif] = useState(state?.pesan || '');
  const [ringkasan, setRingkasan] = useState(null);
  const [terbaru, setTerbaru] = useState(null);
  const [galatPapan, setGalatPapan] = useState(false);

  useEffect(() => {
    if (!state?.pesan) return undefined;
    pindah('/', { replace: true, state: null });
    const t = setTimeout(() => setNotif(''), 6000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    api
      .get('/ceklist-ringkasan')
      .then(({ data }) => setRingkasan(data))
      .catch(() => {});
    api
      .get('/ceklist')
      .then(({ data }) => setTerbaru(data.slice(0, 5)))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.clear();
          pindah('/login');
          return;
        }
        setGalatPapan(true);
      });
  }, []);

  const jamIni = new Date().getHours();
  const sapa =
    jamIni < 11 ? 'Selamat pagi' : jamIni < 15 ? 'Selamat siang' : jamIni < 18 ? 'Selamat sore' : 'Selamat malam';
  const hariIni = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <p className="redup">{hariIni}</p>
      <h1>
        {sapa}, {pengguna.nama}
      </h1>
      <p className="redup">Masuk sebagai {NAMA_PERAN[pengguna.peran] || pengguna.peran}.</p>

      {notif && (
        <div className="sukses" role="status">
          {notif}
        </div>
      )}

      {pemberi && ringkasan?.menunggu_saya > 0 && (
        <button type="button" className="tanda kuning" onClick={() => pindah('/riwayat?tab=saya')}>
          <span className="tanda-ikon">
            <Ikon nama="ttd" ukuran={22} />
          </span>
          <span>
            <span className="tanda-judul">{ringkasan.menunggu_saya} ceklist menunggu persetujuan Anda</span>
            <span className="tanda-teks">Periksa isinya, lalu setujui dengan tanda tangan digital.</span>
          </span>
          <Ikon nama="panah" ukuran={20} />
        </button>
      )}

      {bolehIsi && (
        <button type="button" className="tanda navy" onClick={() => pindah('/ceklist/baru')}>
          <span className="tanda-ikon">
            <Ikon nama="ceklist" ukuran={22} />
          </span>
          <span>
            <span className="tanda-judul">Isi ceklist hari ini</span>
            <span className="tanda-teks">Catat kondisi semua peralatan Elban.</span>
          </span>
          <Ikon nama="panah" ukuran={20} />
        </button>
      )}

      <section className="papan-info" aria-label="Ceklist terbaru">
        <div className="papan-info-kepala">
          <h2>Ceklist terbaru</h2>
          <Link to="/riwayat">Lihat semua</Link>
        </div>
        {galatPapan && <p className="papan-kosong">Ceklist terbaru tidak bisa dimuat. Muat ulang halaman untuk mencoba lagi.</p>}
        {!galatPapan && terbaru === null && <Rangka jumlah={3} gelap />}
        {terbaru && terbaru.length === 0 && (
          <p className="papan-kosong">Belum ada ceklist. Ceklist pertama akan muncul di sini.</p>
        )}
        {terbaru && terbaru.length > 0 && (
          <ul className="papan-baris">
            {terbaru.map((c) => (
              <li key={c.id}>
                <Link to={`/ceklist/${c.id}`} className="papan-item">
                  <span className="papan-tgl">{tanggalPendek(c.tanggal)}</span>
                  <span className="papan-pemberi">{c.pemberi_perintah}</span>
                  <span className={`papan-tdk ${c.jumlah_tidak_normal > 0 ? 'ada' : ''}`}>
                    {c.jumlah_tidak_normal} tidak normal
                  </span>
                  <span className={`papan-status ${c.status}`}>
                    {c.status === 'disetujui' ? 'Disetujui' : 'Menunggu'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="tautan-daftar">
        <button type="button" className="tautan" onClick={() => pindah('/riwayat')}>
          <Ikon nama="riwayat" ukuran={22} />
          <span>
            <strong>Riwayat ceklist</strong>
            <small>
              {ringkasan
                ? `${ringkasan.menunggu} menunggu persetujuan, ${ringkasan.disetujui} disetujui`
                : 'Lihat ceklist yang sudah diisi.'}
            </small>
          </span>
          <Ikon nama="panah" ukuran={18} />
        </button>
        {pemberi && (
          <button type="button" className="tautan" onClick={() => pindah('/tanda-tangan')}>
            <Ikon nama="ttd" ukuran={22} />
            <span>
              <strong>Tanda tangan saya</strong>
              <small>Gambar tanda tangan untuk persetujuan otomatis.</small>
            </span>
            <Ikon nama="panah" ukuran={18} />
          </button>
        )}
        <button type="button" className="tautan" onClick={() => pindah('/unduh')}>
          <Ikon nama="unduh" ukuran={22} />
          <span>
            <strong>Unduh data ceklist</strong>
            <small>Simpan sebagai formulir Excel siap cetak atau file CSV.</small>
          </span>
          <Ikon nama="panah" ukuran={18} />
        </button>
      </div>
    </>
  );
}