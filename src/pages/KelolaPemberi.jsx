import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import KanvasTtd from '../components/KanvasTtd';

const POLA_USERNAME = /^[a-zA-Z0-9._-]{3,50}$/;

export default function KelolaPemberi() {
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
      const { data } = await api.get('/kelola/pemberi');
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
    setForm({ id: null, nama: '', username: '', password: '', aktif: true, ttd: null, ttdAwal: null });
  }

  async function bukaUbah(p) {
    setPesan('');
    setGalatForm('');
    setYakinHapus(false);
    setTtdEdit(false);
    try {
      const { data } = await api.get(`/kelola/pemberi/${p.id}`);
      setForm({
        id: p.id,
        nama: data.nama,
        username: data.username,
        password: '',
        aktif: data.aktif,
        ttd: data.tanda_tangan,
        ttdAwal: data.tanda_tangan,
      });
    } catch (err) {
      if (sesiHabis(err)) return;
      setGalat(err.response?.data?.pesan || 'Gagal memuat data pemberi perintah');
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
    const username = form.username.trim();

    if (!nama) return setGalatForm('Nama wajib diisi');
    if (!POLA_USERNAME.test(username)) {
      return setGalatForm('Username 3 sampai 50 karakter: huruf, angka, titik, strip, atau garis bawah');
    }
    if (form.id === null && form.password.length < 8) {
      return setGalatForm('Kata sandi awal minimal 8 karakter');
    }
    if (form.id !== null && form.password && form.password.length < 8) {
      return setGalatForm('Kata sandi baru minimal 8 karakter');
    }

    setMenyimpan(true);
    try {
      if (form.id === null) {
        await api.post('/kelola/pemberi', {
          nama,
          username,
          password: form.password,
          tanda_tangan: form.ttd || undefined,
        });
        setPesan('Pemberi perintah ditambahkan');
      } else {
        const badan = { nama, username, aktif: form.aktif };
        if (form.password) badan.password = form.password;
        if (form.ttd !== form.ttdAwal) badan.tanda_tangan = form.ttd;
        await api.put(`/kelola/pemberi/${form.id}`, badan);
        setPesan('Data pemberi perintah diperbarui');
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
      const { data } = await api.delete(`/kelola/pemberi/${form.id}`);
      setPesan(data.pesan);
      tutupForm();
      await muat();
    } catch (err) {
      if (sesiHabis(err)) return;
      setYakinHapus(false);
      setGalatForm(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMenyimpan(false);
    }
  }

  if (form) {
    const baru = form.id === null;
    return (
      <form className="panel" onSubmit={simpan}>
        <h2>{baru ? 'Tambah pemberi perintah kerja' : 'Ubah pemberi perintah kerja'}</h2>

        <label htmlFor="nama-pemberi">Nama lengkap</label>
        <input
          id="nama-pemberi"
          value={form.nama}
          maxLength={100}
          onChange={(e) => setForm({ ...form, nama: e.target.value })}
        />

        <label htmlFor="username-pemberi">Username untuk login</label>
        <input
          id="username-pemberi"
          value={form.username}
          maxLength={50}
          autoComplete="off"
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />

        <label htmlFor="sandi-pemberi">{baru ? 'Kata sandi awal' : 'Kata sandi baru (kosongkan jika tidak diganti)'}</label>
        <input
          id="sandi-pemberi"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <p className="redup">Minimal 8 karakter. Serahkan ke orangnya lewat cara yang aman.</p>

        {!baru && (
          <label className="centang" style={{ marginTop: 16 }}>
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
            />
            Aktif (bisa login dan muncul di pilihan form)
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
          {!baru && (
            <button
              type="button"
              className={`tombol bahaya ${yakinHapus ? 'yakin' : ''}`}
              disabled={menyimpan}
              onClick={yakinHapus ? hapus : () => setYakinHapus(true)}
            >
              {yakinHapus ? 'Ya, hapus sekarang' : 'Hapus pemberi perintah'}
            </button>
          )}
        </div>
        {yakinHapus && (
          <p className="redup">
            Akun yang sudah tercatat pada ceklist tidak bisa dihapus. Kalau begitu, nonaktifkan saja.
          </p>
        )}
      </form>
    );
  }

  return (
    <>
      {pesan && <div className="sukses">{pesan}</div>}
      <div className="kelola-atas">
        <p className="redup">{daftar.length} pemberi perintah</p>
        <button type="button" className="tombol kecil" onClick={bukaBaru}>
          Tambah pemberi perintah
        </button>
      </div>

      {galat && <div className="galat">{galat}</div>}
      {memuat && <p className="redup">Memuat...</p>}
      {!memuat && !galat && daftar.length === 0 && (
        <p className="redup">Belum ada pemberi perintah kerja. Tambahkan yang pertama.</p>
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
              {p.menunggu > 0 && <span className="lencana menunggu">{p.menunggu} menunggu persetujuan</span>}
            </span>
            <span className="data-info">
              Username {p.username}. Tercatat di {p.jumlah_ceklist} ceklist.
            </span>
          </button>
        ))}
      </div>
    </>
  );
}