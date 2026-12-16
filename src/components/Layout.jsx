import { Link, useLocation, useNavigate } from 'react-router-dom';
import Ikon from './Ikon';

export default function Layout({ children }) {
  const pindah = useNavigate();
  const { pathname } = useLocation();
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const admin = pengguna.peran === 'admin';
  const bolehIsi = pengguna.peran === 'operator';
  const pemberi = pengguna.peran === 'pembimbing';

  const menu = [
    { ke: '/', teks: 'Beranda', ikon: 'beranda', aktif: pathname === '/' },
    ...(bolehIsi
      ? [{ ke: '/ceklist/baru', teks: 'Isi ceklist', ikon: 'ceklist', aktif: pathname === '/ceklist/baru' }]
      : []),
    {
      ke: '/riwayat',
      teks: 'Riwayat',
      ikon: 'riwayat',
      aktif: pathname.startsWith('/riwayat') || /^\/ceklist\/\d+/.test(pathname),
    },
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
    ...(admin
      ? [
          { ke: '/kelola', teks: 'Kelola data', ikon: 'pengguna', aktif: pathname.startsWith('/kelola') },
          { ke: '/log', teks: 'Log aktivitas', ikon: 'riwayat', aktif: pathname === '/log' },
        ]
      : []),
  ];

  function keluar() {
    localStorage.clear();
    pindah('/login');
  }

  return (
    <>
      <header className="bar">
        <div className="bar-isi">
          <Link to="/" className="merek">
            <span className="merek-lambang" aria-hidden="true">SP</span>
            <span className="merek-teks">
              SIPERA
              <small>Elban, Bandara DEO Sorong</small>
            </span>
          </Link>
          <div className="bar-kanan">
            <span className="bar-nama">{pengguna.nama}</span>
            <button type="button" className="tombol terang kecil" onClick={keluar}>
              <Ikon nama="keluar" ukuran={16} />
              Keluar
            </button>
          </div>
        </div>
        <nav className="nav" aria-label="Menu utama">
          <div className="nav-isi">
            {menu.map((m) => (
              <Link
                key={m.ke}
                to={m.ke}
                className={`nav-tautan ${m.aktif ? 'aktif' : ''}`}
                aria-current={m.aktif ? 'page' : undefined}
              >
                <Ikon nama={m.ikon} ukuran={18} />
                {m.teks}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <main className="halaman">{children}</main>
    </>
  );
}