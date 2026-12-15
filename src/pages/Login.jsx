import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Ikon from '../components/Ikon';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(false);
  const pindah = useNavigate();

  async function kirim(e) {
    e.preventDefault();
    setGalat('');
    setMemuat(true);
    try {
      const { data } = await api.post('/login', { username, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('pengguna', JSON.stringify(data.pengguna));
      pindah('/');
    } catch (err) {
      setGalat(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="masuk">
      <section className="masuk-brand">
        <div className="masuk-brand-isi">
          <div className="merek-lambang" aria-hidden="true">SP</div>
          <h1>SIPERA</h1>
          <p>
            Sistem Pemeriksaan Peralatan Elban. Pencatatan harian peralatan non keamanan penerbangan di Bandara
            DEO Sorong.
          </p>
          <ul className="masuk-poin">
            <li>
              <Ikon nama="centang" ukuran={18} />
              Catat kondisi seluruh peralatan dalam satu formulir
            </li>
            <li>
              <Ikon nama="ttd" ukuran={18} />
              Persetujuan dengan tanda tangan digital
            </li>
            <li>
              <Ikon nama="unduh" ukuran={18} />
              Unduh formulir Excel siap cetak
            </li>
          </ul>
        </div>
      </section>

      <div className="masuk-sisi">
        <form className="panel masuk-kartu" onSubmit={kirim}>
          <h2>Masuk</h2>
          <p className="redup">Gunakan akun yang diberikan admin.</p>
          <label htmlFor="username">Username</label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
          <label htmlFor="password">Kata sandi</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          {galat && <div className="galat">{galat}</div>}
          <div className="tumpuk">
            <button className="tombol" disabled={memuat}>
              {memuat ? 'Memeriksa...' : 'Masuk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}