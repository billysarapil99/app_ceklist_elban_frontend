import { useState } from 'react';
import api from '../services/api';

const KOSONG = { lama: '', baru: '', ulang: '' };

export default function GantiPassword() {
  const [form, setForm] = useState(KOSONG);
  const [pesan, setPesan] = useState('');
  const [galat, setGalat] = useState('');
  const [proses, setProses] = useState(false);

  const isi = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function simpan(e) {
    e.preventDefault();
    setPesan('');
    setGalat('');
    if (form.baru.length < 8) {
      setGalat('Password baru minimal 8 karakter');
      return;
    }
    if (form.baru !== form.ulang) {
      setGalat('Ulangi password baru tidak sama');
      return;
    }
    setProses(true);
    try {
      await api.put('/akun/password', {
        password_lama: form.lama,
        password_baru: form.baru,
      });
      setForm(KOSONG);
      setPesan('Password berhasil diganti. Gunakan password baru saat login dan saat menyetujui.');
    } catch (err) {
      setGalat(err.response?.data?.pesan || 'Gagal mengganti password');
    } finally {
      setProses(false);
    }
  }

  return (
    <>
      <h1>Ganti password</h1>
      <p className="redup">
        Password ini dipakai untuk login dan untuk persetujuan ceklist.
      </p>

      <form className="panel" onSubmit={simpan}>
        <label>
          Password lama
          <input
            type="password"
            autoComplete="current-password"
            value={form.lama}
            onChange={isi('lama')}
            required
          />
        </label>
        <label>
          Password baru (minimal 8 karakter)
          <input
            type="password"
            autoComplete="new-password"
            value={form.baru}
            onChange={isi('baru')}
            required
          />
        </label>
        <label>
          Ulangi password baru
          <input
            type="password"
            autoComplete="new-password"
            value={form.ulang}
            onChange={isi('ulang')}
            required
          />
        </label>
        <button className="tombol" type="submit" disabled={proses}>
          {proses ? 'Menyimpan...' : 'Simpan password'}
        </button>
      </form>

      {pesan && <p role="status">{pesan}</p>}
      {galat && <p role="alert">{galat}</p>}
    </>
  );
}