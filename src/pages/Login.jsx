import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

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
    <div>
      <div className="masuk-atas">
        <h1>Ceklist Elban</h1>
        <p>Pencatatan harian peralatan non keamanan penerbangan di Bandara DEO Sorong.</p>
      </div>
      <form className="panel masuk-form" onSubmit={kirim}>
        <h2>Masuk</h2>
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
  );
}