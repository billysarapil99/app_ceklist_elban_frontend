import { Link, useNavigate } from 'react-router-dom';

export default function Layout({ children }) {
  const pindah = useNavigate();
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');

  function keluar() {
    localStorage.clear();
    pindah('/login');
  }

  return (
    <>
      <header className="bar">
        <div className="bar-isi">
          <Link to="/" className="merek">
            Ceklist Elban
            <small>Bandara DEO Sorong</small>
          </Link>
          <div className="bar-kanan">
            <span className="bar-nama">{pengguna.nama}</span>
            <button className="tombol terang kecil" onClick={keluar}>
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main className="halaman">{children}</main>
    </>
  );
}