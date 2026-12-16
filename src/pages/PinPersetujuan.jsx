import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const KOSONG = { password: '', pin_lama: '', pin_baru: '', ulang: '' };
const angka = (teks) => teks.replace(/\D/g, '').slice(0, 6);

export default function PinPersetujuan() {
  const [adaPin, setAdaPin] = useState(null);
  const [muat, setMuat] = useState(0);
  const [form, setForm] = useState(KOSONG);
  const [pesan, setPesan] = useState('');
  const [galat, setGalat] = useState('');
  const [proses, setProses] = useState(false);

  useEffect(() => {
    let batal = false;
    api
      .get('/akun/pin')
      .then((r) => {
        if (!batal) setAdaPin(r.data.ada_pin);
      })
      .catch(() => {
        if (!batal) setGalat('Gagal memuat status PIN');
      });
    return () => {
      batal = true;
    };
  }, [muat]);

  const isiTeks = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const isiAngka = (k) => (e) => setForm({ ...form, [k]: angka(e.target.value) });

  async function simpan(e) {
    e.preventDefault();
    setPesan('');
    setGalat('');
    if (form.pin_baru.length !== 6) {
      setGalat('PIN harus 6 angka');
      return;
    }
    if (form.pin_baru !== form.ulang) {
      setGalat('Ulangi PIN baru tidak sama');
      return;
    }
    setProses(true);
    try {
      const { data } = await api.put('/akun/pin', {
        password: form.password,
        pin_lama: form.pin_lama,
        pin_baru: form.pin_baru,
      });
      setForm(KOSONG);
      setPesan(data.pesan);
      setMuat((n) => n + 1);
    } catch (err) {
      setGalat(err.response?.data?.pesan || 'Gagal menyimpan PIN');
    } finally {
      setProses(false);
    }
  }

  return (
    <>
      <h1>PIN persetujuan</h1>
      <p className="redup">
        PIN 6 angka ini dipakai untuk menyetujui ceklist. PIN harus berbeda dari password akun,
        dan tidak bisa dilihat siapa pun, termasuk admin.
      </p>

      {adaPin === null && !galat && <p className="redup">Memuat...</p>}

      {adaPin !== null && (
        <form className="panel" onSubmit={simpan}>
          <h2>{adaPin ? 'Ganti PIN' : 'Buat PIN'}</h2>
          <label>
            Password akun Anda
            <input
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={isiTeks('password')}
              required
            />
          </label>
          {adaPin && (
            <label>
              PIN lama
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={form.pin_lama}
                onChange={isiAngka('pin_lama')}
                required
              />
            </label>
          )}
          <label>
            PIN baru (6 angka)
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={form.pin_baru}
              onChange={isiAngka('pin_baru')}
              required
            />
          </label>
          <label>
            Ulangi PIN baru
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={form.ulang}
              onChange={isiAngka('ulang')}
              required
            />
          </label>
          <button className="tombol" type="submit" disabled={proses}>
            {proses ? 'Menyimpan...' : 'Simpan PIN'}
          </button>
        </form>
      )}

      {pesan && <p role="status">{pesan}</p>}
      {galat && <p role="alert">{galat}</p>}

      <p className="redup">
        Tanda tangan diatur di menu <Link to="/tanda-tangan">Tanda tangan</Link>.
      </p>
    </>
  );
}