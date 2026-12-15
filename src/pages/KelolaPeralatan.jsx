import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const KOSONG = { id: null, no_urut: '', nama: '', jenis_id: '', lokasi: '', aktif: true, dipakai: 0 };

export default function KelolaPeralatan() {
  const pindah = useNavigate();
  const [daftar, setDaftar] = useState([]);
  const [jenis, setJenis] = useState([]);
  const [cari, setCari] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [form, setForm] = useState(null);
  const [galatForm, setGalatForm] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [yakinHapus, setYakinHapus] = useState(false);

  function sesiHabis(err) {
    if (err.response?.status === 401) {
      localStorage.clear();
      pindah('/login');
      return true;
    }
    return false;
  }

  const muat = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([api.get('/kelola/peralatan'), api.get('/kelola/jenis')]);
      setDaftar(a.data);
      setJenis(b.data);
      setGalat('');
    } catch (err) {
      if (sesiHabis(err)) return;
      setGalat(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  function buka(data) {
    setPesan('');
    setGalatForm('');
    setYakinHapus(false);
    setForm(data);
  }

  function tutup() {
    setForm(null);
    setYakinHapus(false);
  }

  async function simpan(e) {
    e.preventDefault();
    setGalatForm('');
    if (!form.nama.trim()) return setGalatForm('Nama peralatan wajib diisi');
    if (!form.jenis_id) return setGalatForm('Pilih jenis peralatan');
    if (!form.lokasi.trim()) return setGalatForm('Lokasi wajib diisi');
    if (form.id !== null && form.no_urut === '') return setGalatForm('Nomor urut wajib diisi');

    const badan = {
      no_urut: form.no_urut,
      nama: form.nama.trim(),
      jenis_id: form.jenis_id,
      lokasi: form.lokasi.trim(),
      aktif: form.aktif,
    };
    setMenyimpan(true);
    try {
      if (form.id === null) {
        const { data } = await api.post('/kelola/peralatan', badan);
        setPesan(data.pesan);
      } else {
        const { data } = await api.put(`/kelola/peralatan/${form.id}`, badan);
        setPesan(data.pesan);
      }
      tutup();
      await muat();
    } catch (err) {
      if (sesiHabis(err)) return;
      setGalatForm(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMenyimpan(false);
    }
  }

  async function hapus() {
    setMenyimpan(true);
    try {
      const { data } = await api.delete(`/kelola/peralatan/${form.id}`);
      setPesan(data.pesan);
      tutup();
      await muat();
    } catch (err) {
      if (sesiHabis(err)) return;
      setGalatForm(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMenyimpan(false);
    }
  }

  const atur = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (form) {
    return (
      <form className="panel" onSubmit={simpan}>
        <h2>{form.id === null ? 'Tambah peralatan' : 'Ubah peralatan'}</h2>

        <label htmlFor="alat-no">Nomor urut</label>
        <input
          id="alat-no"
          type="number"
          min="1"
          value={form.no_urut}
          onChange={atur('no_urut')}
          placeholder={form.id === null ? 'Kosongkan = otomatis di urutan akhir' : ''}
        />

        <label htmlFor="alat-nama">Nama peralatan</label>
        <input id="alat-nama" value={form.nama} maxLength={150} onChange={atur('nama')} />

        <label htmlFor="alat-jenis">Jenis</label>
        <select id="alat-jenis" value={form.jenis_id} onChange={atur('jenis_id')}>
          <option value="">Pilih jenis</option>
          {jenis.map((j) => (
            <option key={j.id} value={j.id}>{j.nama}</option>
          ))}
        </select>

        <label htmlFor="alat-lokasi">Lokasi</label>
        <input id="alat-lokasi" value={form.lokasi} maxLength={150} onChange={atur('lokasi')} />

        {form.id !== null && (
          <label className="centang" style={{ marginTop: 16 }}>
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
            />
            Aktif (muncul di form ceklist baru)
          </label>
        )}

        {galatForm && <div className="galat">{galatForm}</div>}

        <div className="tumpuk">
          <button className="tombol" disabled={menyimpan}>
            {menyimpan ? 'Menyimpan...' : 'Simpan'}
          </button>
          <button type="button" className="tombol sekunder" onClick={tutup}>Batal</button>
          {form.id !== null && (
            <button
              type="button"
              className={`tombol bahaya ${yakinHapus ? 'yakin' : ''}`}
              disabled={menyimpan}
              onClick={yakinHapus ? hapus : () => setYakinHapus(true)}
            >
              {yakinHapus ? 'Ya, lanjutkan' : 'Hapus peralatan'}
            </button>
          )}
        </div>
        {yakinHapus && (
          <p className="redup">
            {form.dipakai > 0
              ? `Sudah dipakai di ${form.dipakai} pengecekan, jadi hanya dinonaktifkan. Data ceklist lama aman.`
              : 'Belum pernah dicek, jadi dihapus permanen.'}
          </p>
        )}
      </form>
    );
  }

  const kata = cari.trim().toLowerCase();
  const tampil = daftar.filter((p) =>
    `${p.no_urut} ${p.nama} ${p.lokasi} ${p.jenis}`.toLowerCase().includes(kata)
  );

  return (
    <>
      {pesan && <div className="sukses">{pesan}</div>}
      <div className="kelola-atas">
        <p className="redup">{daftar.filter((p) => p.aktif).length} aktif dari {daftar.length}</p>
        <button type="button" className="tombol kecil" onClick={() => buka({ ...KOSONG })}>
          Tambah peralatan
        </button>
      </div>

      <label htmlFor="alat-cari" className="sr-saja">Cari peralatan</label>
      <input
        id="alat-cari"
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        placeholder="Cari nama, lokasi, atau jenis"
        style={{ marginTop: 12 }}
      />

      {galat && <div className="galat">{galat}</div>}
      {memuat && <p className="redup">Memuat...</p>}
      {!memuat && !galat && tampil.length === 0 && <p className="redup">Tidak ada peralatan yang cocok.</p>}

      <div className="data-daftar">
        {tampil.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`data-baris ${p.aktif ? '' : 'nonaktif'}`}
            onClick={() => buka({ ...p, no_urut: String(p.no_urut), jenis_id: String(p.jenis_id), aktif: !!p.aktif })}
          >
            <span className="data-nama">{p.no_urut}. {p.nama}</span>
            <span className="data-lencana">
              <span className="lencana nonaktif">{p.jenis}</span>
              {!p.aktif && <span className="lencana nonaktif">Nonaktif</span>}
            </span>
            <span className="data-info">{p.lokasi}</span>
          </button>
        ))}
      </div>
    </>
  );
}