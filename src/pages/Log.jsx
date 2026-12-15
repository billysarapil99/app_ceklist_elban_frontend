import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AKSI, NAMA_PERAN, warna } from './logData';

const KOSONG = { aksi: '', pengguna: '', dari: '', sampai: '' };

export default function Log() {
  const pindah = useNavigate();
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [batas, setBatas] = useState(50);
  const [halaman, setHalaman] = useState(1);
  const [f, setF] = useState(KOSONG);
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(true);

  const isi = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function muat(h, filter) {
    setMemuat(true);
    setGalat('');
    try {
      const { data: res } = await api.get('/log', { params: { halaman: h, ...filter } });
      setData(res.data);
      setTotal(res.total);
      setBatas(res.batas);
      setHalaman(res.halaman);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        pindah('/login');
        return;
      }
      setGalat(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMemuat(false);
    }
  }

  useEffect(() => {
    muat(1, KOSONG);
  }, []);

  function cari(e) {
    e.preventDefault();
    muat(1, f);
  }

  function atur() {
    setF(KOSONG);
    muat(1, KOSONG);
  }

  const jumlahHalaman = Math.max(1, Math.ceil(total / batas));

  return (
    <>
      <h1>Log aktivitas</h1>
      <p className="redup">
        Catatan siapa melakukan apa dan kapan. Hanya admin yang bisa melihat.
      </p>

      <form className="panel" onSubmit={cari}>
        <h2>Saring catatan</h2>
        <div className="baris">
          <div>
            <label htmlFor="l-aksi">Jenis aksi</label>
            <select id="l-aksi" value={f.aksi} onChange={isi('aksi')}>
              <option value="">Semua</option>
              {Object.entries(AKSI).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="l-nama">Nama pengguna</label>
            <input id="l-nama" value={f.pengguna} onChange={isi('pengguna')} placeholder="Cari nama" />
          </div>
          <div>
            <label htmlFor="l-dari">Dari tanggal</label>
            <input id="l-dari" type="date" value={f.dari} onChange={isi('dari')} />
          </div>
          <div>
            <label htmlFor="l-sampai">Sampai tanggal</label>
            <input id="l-sampai" type="date" value={f.sampai} onChange={isi('sampai')} />
          </div>
        </div>
        <div className="log-tombol">
          <button type="submit" className="tombol">Terapkan</button>
          <button type="button" className="tombol sekunder" onClick={atur}>Atur ulang</button>
        </div>
      </form>

      {galat && <div className="galat" role="alert">{galat}</div>}

      <div className="panel log-panel">
        <div className="log-ringkas">{memuat ? 'Memuat...' : `${total} catatan`}</div>
        <table className="log-tabel">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Pengguna</th>
              <th>Aksi</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {!memuat && data.length === 0 && (
              <tr className="log-kosong"><td colSpan="4">Belum ada catatan.</td></tr>
            )}
            {data.map((b) => (
              <tr key={b.id}>
                <td data-label="Waktu" className="log-waktu">{b.waktu}</td>
                <td data-label="Pengguna">
                  <strong>{b.nama_pengguna || '-'}</strong>
                  <span className="log-kecil">{NAMA_PERAN[b.peran] || b.peran || ''}</span>
                </td>
                <td data-label="Aksi">
                  <span className={`log-lencana ${warna(b.aksi)}`}>{AKSI[b.aksi] || b.aksi}</span>
                </td>
                <td data-label="Keterangan">
                  {b.keterangan || '-'}
                  {b.ip && <span className="log-kecil">IP {b.ip}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="log-halaman">
          <button
            type="button"
            className="tombol sekunder kecil"
            disabled={halaman <= 1 || memuat}
            onClick={() => muat(halaman - 1, f)}
          >
            Sebelumnya
          </button>
          <span className="redup">Halaman {halaman} dari {jumlahHalaman}</span>
          <button
            type="button"
            className="tombol sekunder kecil"
            disabled={halaman >= jumlahHalaman || memuat}
            onClick={() => muat(halaman + 1, f)}
          >
            Berikutnya
          </button>
        </div>
      </div>
    </>
  );
}