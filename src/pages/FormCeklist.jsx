import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const hariIni = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function FormCeklist() {
  const pindah = useNavigate();

  const [alat, setAlat] = useState([]);
  const [daftarPemberi, setDaftarPemberi] = useState([]);
  const [tanggal, setTanggal] = useState('');
  const [mulai, setMulai] = useState('');
  const [selesai, setSelesai] = useState('');
  const [pemberiId, setPemberiId] = useState('');
  const [petugas, setPetugas] = useState(['', '', '', '']);
  const [isian, setIsian] = useState({});
  const [galat, setGalat] = useState('');
  const [dicoba, setDicoba] = useState(false);
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/peralatan'), api.get('/pemberi')])
      .then(([a, p]) => {
        setAlat(a.data);
        setDaftarPemberi(p.data);
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.clear();
          pindah('/login');
          return;
        }
        setGalat('Gagal memuat data dari server');
      });
  }, []);

  function atur(id, perubahan) {
    setIsian((lama) => ({ ...lama, [id]: { ...lama[id], ...perubahan } }));
  }

  function gantiNama(urutan, nilai) {
    setPetugas((lama) => lama.map((n, i) => (i === urutan ? nilai : n)));
  }

  function tampilkan(a) {
    document.getElementById(`alat-${a.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const terisi = alat.filter((a) => isian[a.id]?.kondisi).length;
  const jumlahTidak = alat.filter((a) => isian[a.id]?.kondisi === 'tidak_normal').length;
  const persen = alat.length ? Math.round((terisi / alat.length) * 100) : 0;
  const lengkap = alat.length > 0 && terisi === alat.length;

  async function simpan(e) {
    e.preventDefault();
    setGalat('');
    setDicoba(true);

    const daftarPetugas = petugas.map((n) => n.trim()).filter(Boolean);

    if (alat.length === 0) return setGalat('Daftar peralatan belum termuat');
    if (!tanggal) return setGalat('Tanggal pelaksanaan wajib diisi');
    if (!mulai || !selesai) return setGalat('Waktu mulai dan waktu selesai wajib diisi');
    if (!pemberiId) return setGalat('Pilih pemberi perintah kerja');
    if (daftarPetugas.length < 1) return setGalat('Isi minimal 1 nama petugas pelaksana');

    const belum = alat.find((a) => !isian[a.id]?.kondisi);
    if (belum) {
      tampilkan(belum);
      return setGalat(
        `Masih ada ${alat.length - terisi} peralatan yang belum diisi. Mulai dari nomor ${belum.no_urut}.`
      );
    }
    const kosong = alat.find(
      (a) => isian[a.id].kondisi === 'tidak_normal' && !(isian[a.id].keterangan || '').trim()
    );
    if (kosong) {
      tampilkan(kosong);
      return setGalat(`Keterangan wajib diisi untuk nomor ${kosong.no_urut} (${kosong.nama})`);
    }

    setMengirim(true);
    try {
      await api.post('/ceklist', {
        tanggal,
        waktu_mulai: mulai,
        waktu_selesai: selesai,
        pemberi_id: Number(pemberiId),
        petugas: daftarPetugas,
        detail: alat.map((a) => ({
          peralatan_id: a.id,
          kondisi: isian[a.id].kondisi,
          keterangan: isian[a.id].keterangan || '',
        })),
      });
      pindah('/', { state: { pesan: 'Ceklist tersimpan dan menunggu persetujuan' } });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        pindah('/login');
        return;
      }
      setGalat(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMengirim(false);
    }
  }

  return (
    <form onSubmit={simpan}>
      <h1>Ceklist harian</h1>
      <p className="redup">Peralatan non keamanan penerbangan</p>

      <section className="panel">
        <label htmlFor="tanggal">Tanggal pelaksanaan</label>
        <input
          id="tanggal"
          type="date"
          max={hariIni()}
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
        />

        <div className="baris">
          <div>
            <label htmlFor="mulai">Waktu mulai</label>
            <input id="mulai" type="time" value={mulai} onChange={(e) => setMulai(e.target.value)} />
          </div>
          <div>
            <label htmlFor="selesai">Waktu selesai</label>
            <input id="selesai" type="time" value={selesai} onChange={(e) => setSelesai(e.target.value)} />
          </div>
        </div>

        <label htmlFor="pemberi">Pemberi perintah kerja</label>
        <select id="pemberi" value={pemberiId} onChange={(e) => setPemberiId(e.target.value)}>
          <option value="">Pilih pemberi perintah kerja</option>
          {daftarPemberi.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
        {daftarPemberi.length === 0 && (
          <p className="redup">Belum ada akun pemberi perintah kerja. Minta admin membuatnya.</p>
        )}

        <label htmlFor="petugas-0">Petugas pelaksana (isi 1 sampai 4 nama)</label>
        <div className="dua">
          {petugas.map((nama, i) => (
            <input
              key={i}
              id={`petugas-${i}`}
              maxLength={100}
              placeholder={`Petugas ${i + 1}${i === 0 ? ' (wajib)' : ''}`}
              value={nama}
              onChange={(e) => gantiNama(i, e.target.value)}
              aria-label={`Petugas ${i + 1}`}
            />
          ))}
        </div>
      </section>

      <div className="papan-bungkus">
        <div className="papan" role="status" aria-live="polite">
          <div className="papan-angka">
            {terisi}
            <span>/ {alat.length}</span>
          </div>
          <div className="papan-label">alat terisi</div>
          <div className="papan-tidak">{jumlahTidak} tidak normal</div>
          <div className={`papan-batang ${lengkap ? 'lengkap' : ''}`}>
            <i style={{ width: `${persen}%` }} />
          </div>
        </div>
        {galat && <div className="galat papan-galat">{galat}</div>}
      </div>

      {alat.map((a) => {
        const d = isian[a.id] || {};
        const status =
          d.kondisi === 'normal' ? 'ok' : d.kondisi === 'tidak_normal' ? 'bermasalah' : dicoba ? 'belum' : '';
        return (
          <article key={a.id} id={`alat-${a.id}`} className={`alat ${status}`}>
            <div className="alat-no">{a.no_urut}</div>
            <div>
              <div className="alat-nama">{a.nama}</div>
              <div className="alat-lokasi">{a.lokasi}</div>
            </div>
            <div className="pilih" role="group" aria-label={`Kondisi ${a.nama}, ${a.lokasi}`}>
              <button
                type="button"
                className={`pilihan ${d.kondisi === 'normal' ? 'normal' : ''}`}
                aria-pressed={d.kondisi === 'normal'}
                onClick={() => atur(a.id, { kondisi: 'normal' })}
              >
                Normal
              </button>
              <button
                type="button"
                className={`pilihan ${d.kondisi === 'tidak_normal' ? 'tidak' : ''}`}
                aria-pressed={d.kondisi === 'tidak_normal'}
                onClick={() => atur(a.id, { kondisi: 'tidak_normal' })}
              >
                Tidak normal
              </button>
            </div>
            {d.kondisi === 'tidak_normal' && (
              <div className="alat-ket">
                <label htmlFor={`ket-${a.id}`}>Keterangan (wajib)</label>
                <textarea
                  id={`ket-${a.id}`}
                  rows="2"
                  placeholder="Jelaskan kondisi atau kerusakan alat"
                  value={d.keterangan || ''}
                  onChange={(e) => atur(a.id, { keterangan: e.target.value })}
                />
              </div>
            )}
          </article>
        );
      })}

      <div className="tumpuk">
        <button className="tombol" disabled={mengirim}>
          {mengirim ? 'Menyimpan...' : 'Simpan ceklist'}
        </button>
        <button type="button" className="tombol sekunder" onClick={() => pindah('/')}>
          Batal
        </button>
      </div>
    </form>
  );
}