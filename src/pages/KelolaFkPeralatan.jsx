import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const KOSONG = { id: null, nama: '', id_alat: '', jenis_id: '', lokasi: '', aktif: true, dipakai: 0 };

export default function KelolaFkPeralatan() {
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
      const [a, b] = await Promise.all([api.get('/kelola/fk-peralatan'), api.get('/kelola/fk-jenis')]);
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
    if (!form.id_alat.trim()) return setGalatForm('ID peralatan wajib diisi');
    if (!form.jenis_id) return setGalatForm('Pilih jenis peralatan');

    const badan = {
      nama: form.nama.trim(),
      id_alat: form.id_alat.trim(),
      jenis_id: form.jenis_id,
      lokasi: form.lokasi.trim(),
      aktif: form.aktif,
    };
    setMenyimpan(true);
    try {
      if (form.id === null) {
        const { data } = await api.post('/kelola/fk-peralatan', badan);
        setPesan(data.pesan);
      } else {
        const { data } = await api.put(`/kelola/fk-peralatan/${form.id}`, badan);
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
      const { data } = await api.delete(`/kelola/fk-peralatan/${form.id}`);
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
        <h2>{form.id === null ? 'Tambah peralatan Faskampen' : 'Ubah peralatan Faskampen'}</h2>

        <label htmlFor="fkalat-nama">Nama peralatan</label>
        <input id="fkalat-nama" value={form.nama} maxLength={120} onChange={atur('nama')} />

        <label htmlFor="fkalat-id">ID peralatan</label>
        <input id="fkalat-id" value={form.id_alat} maxLength={80} onChange={atur('id_alat')} />

        <label htmlFor="fkalat-jenis">Jenis (menentukan daftar kegiatan)</label>
        <select id="fkalat-jenis" value={form.jenis_id} onChange={atur('jenis_id')}>
          <option value="">Pilih jenis</option>
          {jenis.map((j) => (
            <option key={j.id} value={j.id}>
              {j.nama}
            </option>
          ))}
        </select>
        {form.id !== null && form.dipakai > 0 && (
          <p className="redup">
            Sudah punya {form.dipakai} riwayat ceklist, jadi jenis tidak bisa diubah.
          </p>
        )}

        <label htmlFor="fkalat-lokasi">Lokasi penempatan (boleh dikosongkan)</label>
        <input id="fkalat-lokasi" value={form.lokasi} maxLength={100} onChange={atur('lokasi')} />

        {form.id !== null && (
          <label className="centang" style={{ marginTop: 16 }}>
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
            />
            Aktif (muncul di form Faskampen dan dashboard)
          </label>
        )}

        {galatForm && <div className="galat">{galatForm}</div>}

        <div className="tumpuk">
          <button className="tombol" disabled={menyimpan}>
            {menyimpan ? 'Menyimpan...' : 'Simpan'}
          </button>
          <button type="button" className="tombol sekunder" onClick={tutup}>
            Batal
          </button>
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
              ? `Sudah punya ${form.dipakai} riwayat ceklist, jadi hanya dinonaktifkan. Riwayat aman.`
              : 'Belum pernah dipakai, jadi dihapus permanen.'}
          </p>
        )}
      </form>
    );
  }

  const kata = cari.trim().toLowerCase();
  const tampil = daftar.filter((p) =>
    `${p.nama} ${p.id_alat} ${p.lokasi} ${p.jenis}`.toLowerCase().includes(kata)
  );

  return (
    <>
      {pesan && <div className="sukses">{pesan}</div>}
      <div className="kelola-atas">
        <p className="redup">
          {daftar.filter((p) => p.aktif).length} aktif dari {daftar.length}
        </p>
        <button type="button" className="tombol kecil" onClick={() => buka({ ...KOSONG })}>
          Tambah peralatan
        </button>
      </div>

      <label htmlFor="fkalat-cari" className="sr-saja">
        Cari peralatan
      </label>
      <input
        id="fkalat-cari"
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        placeholder="Cari nama, ID, lokasi, atau jenis"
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
            onClick={() =>
              buka({ ...p, jenis_id: String(p.jenis_id), aktif: !!p.aktif, lokasi: p.lokasi || '' })
            }
          >
            <span className="data-nama">{p.nama}</span>
            <span className="data-lencana">
              <span className="lencana nonaktif">{p.jenis}</span>
              {!p.aktif && <span className="lencana nonaktif">Nonaktif</span>}
            </span>
            <span className="data-info">
              ID: {p.id_alat}
              {p.lokasi ? `. Lokasi: ${p.lokasi}` : ''}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}