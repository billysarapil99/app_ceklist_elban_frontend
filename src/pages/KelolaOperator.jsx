import { useEffect, useState } from 'react';
import api from '../services/api';

const KOSONG = { nama: '', username: '', password: '' };

export default function KelolaOperator() {
  const [daftar, setDaftar] = useState([]);
  const [form, setForm] = useState(KOSONG);
  const [pesan, setPesan] = useState('');
  const [galat, setGalat] = useState('');
  const [muat, setMuat] = useState(0);
  const [sandi, setSandi] = useState({});

  useEffect(() => {
    let batal = false;
    api
      .get('/kelola/operator')
      .then((r) => {
        if (!batal) setDaftar(r.data);
      })
      .catch(() => {
        if (!batal) setGalat('Gagal memuat daftar operator');
      });
    return () => {
      batal = true;
    };
  }, [muat]);

  const info = (teks) => {
    setPesan(teks);
    setGalat('');
  };
  const gagal = (e) => {
    setGalat(e.response?.data?.pesan || 'Terjadi kesalahan');
    setPesan('');
  };

  async function tambah(e) {
    e.preventDefault();
    try {
      await api.post('/kelola/operator', form);
      setForm(KOSONG);
      info('Operator ditambahkan');
      setMuat((n) => n + 1);
    } catch (err) {
      gagal(err);
    }
  }

  async function ubah(id, data, teks) {
    try {
      await api.put(`/kelola/operator/${id}`, data);
      info(teks);
      setMuat((n) => n + 1);
    } catch (err) {
      gagal(err);
    }
  }

  function gantiSandi(id) {
    const baru = sandi[id] || '';
    ubah(id, { password: baru }, 'Kata sandi diganti').then(() =>
      setSandi((s) => ({ ...s, [id]: '' }))
    );
  }

  const isi = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <form className="panel" onSubmit={tambah}>
        <h2>Tambah akun operator</h2>
        <label>
          Nama lengkap
          <input value={form.nama} onChange={isi('nama')} required />
        </label>
        <label>
          Username
          <input value={form.username} onChange={isi('username')} required />
        </label>
        <label>
          Kata sandi (minimal 8 karakter)
          <input
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={isi('password')}
            required
          />
        </label>
        <button className="tombol" type="submit">Simpan operator</button>
      </form>

      {pesan && <p role="status">{pesan}</p>}
      {galat && <p role="alert">{galat}</p>}

      <div className="panel">
        <h2>Daftar operator</h2>
        {daftar.length === 0 && <p className="redup">Belum ada operator.</p>}
        {daftar.map((o) => (
          <div className="data-baris" key={o.id}>
            <div>
              <strong>{o.nama}</strong> <span className="redup">({o.username})</span>{' '}
              <span className="lencana">{o.aktif ? 'Aktif' : 'Nonaktif'}</span>
            </div>
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Kata sandi baru"
              value={sandi[o.id] || ''}
              onChange={(e) => setSandi({ ...sandi, [o.id]: e.target.value })}
            />
            <button type="button" className="tombol sekunder kecil" onClick={() => gantiSandi(o.id)}>
              Ganti sandi
            </button>
            <button
              type="button"
              className="tombol sekunder kecil"
              onClick={() =>
                ubah(o.id, { aktif: !o.aktif }, o.aktif ? 'Akun dinonaktifkan' : 'Akun diaktifkan')
              }
            >
              {o.aktif ? 'Nonaktifkan' : 'Aktifkan'}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}