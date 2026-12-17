import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Ikon from './Ikon';

export default function Layout({ children }) {
  const pindah = useNavigate();
  const { pathname } = useLocation();
  const [terbuka, setTerbuka] = useState(false);
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const admin = pengguna.peran === 'admin';
  const bolehIsi = pengguna.peran === 'operator';
  const pemberi = pengguna.peran === 'pembimbing';

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTerbuka(false);
  }, [pathname]);

  const grup = [
    {
      judul: 'Umum',
      isi: [{ ke: '/', teks: 'Beranda', ikon: 'beranda', aktif: pathname === '/' }],
    },
    {
      judul: 'Ceklist harian',
      isi: [
        ...(bolehIsi || pemberi
          ? [{ ke: '/hr/dashboard', teks: 'Dashboard', ikon: 'beranda', aktif: pathname === '/hr/dashboard' }]
          : []),
        ...(bolehIsi
          ? [{ ke: '/ceklist/baru', teks: 'Isi ceklist', ikon: 'ceklist', aktif: pathname === '/ceklist/baru' }]
          : []),
        {
          ke: '/riwayat',
          teks: 'Riwayat',
          ikon: 'riwayat',
          aktif: pathname.startsWith('/riwayat') || /^\/ceklist\/\d+/.test(pathname),
        },
      ],
    },
    {
      judul: 'Faskampen',
      isi: [
        ...(bolehIsi || pemberi
          ? [{ ke: '/fk/dashboard', teks: 'Dashboard', ikon: 'beranda', aktif: pathname === '/fk/dashboard' }]
          : []),
        ...(bolehIsi
          ? [{ ke: '/fk/baru', teks: 'Isi Faskampen', ikon: 'ceklist', aktif: pathname === '/fk/baru' }]
          : []),
        {
          ke: '/fk',
          teks: 'Riwayat Faskampen',
          ikon: 'riwayat',
          aktif: pathname === '/fk' || /^\/fk\/\d+/.test(pathname),
        },
      ],
    },
    {
      judul: 'Akun',
      isi: [
        ...(pemberi
          ? [
              { ke: '/tanda-tangan', teks: 'Tanda tangan', ikon: 'ttd', aktif: pathname === '/tanda-tangan' },
              { ke: '/akun/pin', teks: 'PIN persetujuan', ikon: 'ttd', aktif: pathname === '/akun/pin' },
            ]
          : []),
        { ke: '/unduh', teks: 'Unduh', ikon: 'unduh', aktif: pathname === '/unduh' },
        {
          ke: '/akun/password',
          teks: 'Ganti password',
          ikon: 'pengguna',
          aktif: pathname === '/akun/password',
        },
      ],
    },
    ...(admin
      ? [
          {
            judul: 'Admin',
            isi: [
              { ke: '/kelola', teks: 'Kelola data', ikon: 'pengguna', aktif: pathname.startsWith('/kelola') },
              { ke: '/log', teks: 'Log aktivitas', ikon: 'riwayat', aktif: pathname === '/log' },
            ],
          },
        ]
      : []),
  ];

  function keluar() {
    localStorage.clear();
    pindah('/login');
  }

  return (
    <div className="rangka">
      <div className="bar-mobil">
        <Link to="/" className="merek">
          <span className="merek-lambang" aria-hidden="true">SP</span>
          <span className="merek-teks">SIPERA</span>
        </Link>
        <button
          type="button"
          className="tombol-menu"
          aria-label="Buka menu"
          aria-expanded={terbuka}
          onClick={() => setTerbuka(true)}
        >
          ☰
        </button>
      </div>

      {terbuka && <div className="sisi-latar" onClick={() => setTerbuka(false)} aria-hidden="true" />}

      <aside className={`sisi ${terbuka ? 'terbuka' : ''}`} aria-label="Menu utama">
        <div className="sisi-kepala">
          <Link to="/" className="merek">
            <span className="merek-lambang" aria-hidden="true">SP</span>
            <span className="merek-teks">
              SIPERA
              <small>Elban, Bandara DEO Sorong</small>
            </span>
          </Link>
        </div>

        <nav className="sisi-menu">
          {grup.map((g) => (
            <div key={g.judul}>
              <div className="sisi-grup">{g.judul}</div>
              {g.isi.map((m) => (
                <Link
                  key={m.ke}
                  to={m.ke}
                  className={`sisi-tautan ${m.aktif ? 'aktif' : ''}`}
                  aria-current={m.aktif ? 'page' : undefined}
                >
                  <Ikon nama={m.ikon} ukuran={18} />
                  {m.teks}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="sisi-bawah">
          <div className="sisi-nama">
            Masuk sebagai
            <strong>{pengguna.nama}</strong>
          </div>
          <button type="button" className="tombol terang kecil" onClick={keluar}>
            <Ikon nama="keluar" ukuran={16} />
            Keluar
          </button>
        </div>
      </aside>

      <div className="isi-utama">
        <main className="halaman">{children}</main>
      </div>
    </div>
  );
}