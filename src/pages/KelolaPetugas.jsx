import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import KanvasTtd from '../components/KanvasTtd';

export default function KelolaPetugas() {
  const pindah = useNavigate();
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [form, setForm] = useState(null);
  const [galatForm, setGalatForm] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [yakinHapus, setYakinHapus] = useState(false);
  const [ttdEdit, setTtdEdit] = useState(false);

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
      const { data } = await api.get('/kelola/petugas');
      setDaftar(data);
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

  function bukaBaru() {
    setPesan('');
    setGalatForm('');
    setYakinHapus(false);
    setTtdEdit(false);
    setForm({ id: null, nama: '', aktif: true, ttd: null, ttdAwal: null });
  }

  async function bukaUbah(p) {
    setPesan('');
    setGalatForm('');
    setYakinHapus(false);
    setTtdEdit(false);
    try {
      const { data } = await api.get(`/kelola/petugas/${p.id}`);
      setForm({
        id: p.id,
        nama: data.nama,
        aktif: data.aktif,
        ttd: data.tanda_tangan,
        ttdAwal: data.tanda_tangan,
      });
    } catch (err) {
      if (sesiHabis(err)) return;
      setGalat(err.response?.data?.pesan || 'Gagal memuat data petugas');
    }
  }

  function tutupForm() {
    setForm(null);
    setTtdEdit(false);
    setYakinHapus(false);
  }

  async function simpan(e) {
    e.preventDefault();
    setGalatForm('');
    const nama = form.nama.trim();
    if (!nama) return setGalatForm('Nama petugas wajib diisi');

    setMenyimpan(true);
    try {
      if (form.id === null) {
        await api.post('/kelola/petugas', { nama, tanda_tangan: form.ttd || undefined });
        setPesan('Petugas ditambahkan');
      } else {
        const badan = { nama, aktif: form.aktif };
        if (form.ttd !== form.ttdAwal) badan.tanda_tangan = form.ttd;
        await api.put(`/kelola/petugas/${form.id}`, badan);
        setPesan('Data petugas diperbarui');
      }
      tutupForm();
      await muat();
    } catch (err) {
      if (sesiHabis(err)) return;
      setGalatForm(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMenyimpan(false);
    }
  }

  async function hapus() {
    setGalatForm('');
    setMenyimpan(true);
    try {
      const { data } = await api.delete(`/kelola/petugas/${form.id}`);
      setPesan(data.pesan);
      tutupForm();
      await muat();
    } catch (err) {
      if (sesiHabis(err)) return;
      setGalatForm(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMenyimpan(false);
    }
  }

  if (form) {
    return (
      <form className="panel" onSubmit={simpan}>
        <h2>{form.id === null ? 'Tambah petugas' : 'Ubah petugas'}</h2>

        <label htmlFor="nama-petugas">Nama lengkap</label>
        <input
          id="nama-petugas"
          value={form.nama}
          maxLength={100}
          onChange={(e) => setForm({ ...form, nama: e.target.value })}
        />

        {form.id !== null && (
          <label className="centang" style={{ marginTop: 16 }}>
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
            />
            Aktif (muncul di pilihan form ceklist)
          </label>
        )}

        <span className="label-teks">Tanda tangan</span>
        <KanvasTtd
          nilai={form.ttd}
          onUbah={(v) => setForm({ ...form, ttd: v })}
          onSedangEdit={setTtdEdit}
        />

        {ttdEdit && <p className="redup">Selesaikan pengaturan tanda tangan di atas dulu sebelum menyimpan.</p>}
        {galatForm && <div className="galat">{galatForm}</div>}

        <div className="tumpuk">
          <button className="tombol" disabled={menyimpan || ttdEdit}>
            {menyimpan ? 'Menyimpan...' : 'Simpan'}
          </button>
          <button type="button" className="tombol sekunder" onClick={tutupForm}>
            Batal
          </button>
          {form.id !== null && (
            <button
              type="button"
              className={`tombol bahaya ${yakinHapus ? 'yakin' : ''}`}
              disabled={menyimpan}
              onClick={yakinHapus ? hapus : () => setYakinHapus(true)}
            >
              {yakinHapus ? 'Ya, hapus sekarang' : 'Hapus petugas'}
            </button>
          )}
        </div>
        {yakinHapus && (
          <p className="redup">Ceklist lama tetap menyimpan nama dan tanda tangan petugas ini.</p>
        )}
      </form>
    );
  }

  return (
    <>
      {pesan && <div className="sukses">{pesan}</div>}
      <div className="kelola-atas">
        <p className="redup">{daftar.length} petugas</p>
        <button type="button" className="tombol kecil" onClick={bukaBaru}>
          Tambah petugas
        </button>
      </div>

      {galat && <div className="galat">{galat}</div>}
      {memuat && <p className="redup">Memuat...</p>}
      {!memuat && !galat && daftar.length === 0 && (
        <p className="redup">Belum ada petugas. Tambahkan petugas pertama.</p>
      )}

      <div className="data-daftar">
        {daftar.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`data-baris ${p.aktif ? '' : 'nonaktif'} ${p.ada_ttd ? 'punya-ttd' : ''}`}
            onClick={() => bukaUbah(p)}
          >
            <span className="data-nama">{p.nama}</span>
            <span className="data-lencana">
              {!p.aktif && <span className="lencana nonaktif">Nonaktif</span>}
              <span className={`lencana ${p.ada_ttd ? 'disetujui' : 'menunggu'}`}>
                {p.ada_ttd ? 'Ada tanda tangan' : 'Belum ada tanda tangan'}
              </span>
            </span>
            <span className="data-info">Dipakai di {p.dipakai} ceklist</span>
          </button>
        ))}
      </div>
    </>
  );
}