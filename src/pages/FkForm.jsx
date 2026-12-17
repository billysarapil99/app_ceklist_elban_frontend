import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { siapkanFoto } from '../services/foto';

const MIN_FOTO = 1;
const MAKS_FOTO = 10;

const hariIni = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function FkForm() {
  const pindah = useNavigate();
  const kameraRef = useRef(null);
  const galeriRef = useRef(null);

  const [daftarAlat, setDaftarAlat] = useState([]);
  const [daftarPemberi, setDaftarPemberi] = useState([]);
  const [daftarPetugas, setDaftarPetugas] = useState([]);

  const [alatId, setAlatId] = useState('');
  const [kegiatan, setKegiatan] = useState([]);
  const [memuatKegiatan, setMemuatKegiatan] = useState(false);
  const [isian, setIsian] = useState({});

  const [tanggal, setTanggal] = useState(hariIni());
  const [mulai, setMulai] = useState('');
  const [selesai, setSelesai] = useState('');
  const [petugasId, setPetugasId] = useState('');
  const [pemberiId, setPemberiId] = useState('');
  const [normal, setNormal] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [foto, setFoto] = useState([]);

  const [galat, setGalat] = useState('');
  const [sibukFoto, setSibukFoto] = useState(false);
  const [mengirim, setMengirim] = useState(false);

  function sesiHabis(err) {
    if (err.response?.status === 401) {
      localStorage.clear();
      pindah('/login');
      return true;
    }
    return false;
  }

  useEffect(() => {
    Promise.all([api.get('/fk/alat'), api.get('/pemberi'), api.get('/petugas')])
      .then(([a, p, t]) => {
        setDaftarAlat(a.data);
        setDaftarPemberi(p.data);
        setDaftarPetugas(t.data);
      })
      .catch((err) => {
        if (!sesiHabis(err)) setGalat('Gagal memuat data dari server');
      });
  }, []);

  // Bersihkan alamat pratinjau foto saat halaman ditutup
  useEffect(
    () => () => {
      foto.forEach((f) => URL.revokeObjectURL(f.url));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const alat = daftarAlat.find((a) => String(a.id) === String(alatId));

  async function pilihAlat(nilai) {
    setAlatId(nilai);
    setKegiatan([]);
    setIsian({});
    if (!nilai) return;
    setMemuatKegiatan(true);
    try {
      const { data } = await api.get(`/fk/alat/${nilai}/kegiatan`);
      setKegiatan(data.kegiatan);
    } catch (err) {
      if (!sesiHabis(err)) setGalat(err.response?.data?.pesan || 'Gagal memuat daftar kegiatan');
    } finally {
      setMemuatKegiatan(false);
    }
  }

  function aturHasil(id, hasil) {
    setIsian((lama) => {
      const sekarang = lama[id]?.hasil;
      return { ...lama, [id]: { ...lama[id], hasil: sekarang === hasil ? null : hasil } };
    });
  }

  function aturKet(id, keterangan) {
    setIsian((lama) => ({ ...lama, [id]: { ...lama[id], keterangan } }));
  }

  async function tambahFoto(e, sumber) {
    const berkas = Array.from(e.target.files || []);
    e.target.value = '';
    if (berkas.length === 0) return;
    setGalat('');
    setSibukFoto(true);
    try {
      const baru = [];
      for (const f of berkas) {
        if (foto.length + baru.length >= MAKS_FOTO) {
          setGalat(`Maksimal ${MAKS_FOTO} foto. Kelebihannya tidak dipakai.`);
          break;
        }
        const blob = await siapkanFoto(f, sumber, alat ? alat.nama : 'Faskampen');
        baru.push({ kunci: `${Date.now()}-${Math.random()}`, blob, sumber, url: URL.createObjectURL(blob) });
      }
      setFoto((lama) => [...lama, ...baru]);
    } catch (err) {
      setGalat(err.message || 'Gagal memproses foto');
    } finally {
      setSibukFoto(false);
    }
  }

  function hapusFoto(kunci) {
    setFoto((lama) => {
      const f = lama.find((x) => x.kunci === kunci);
      if (f) URL.revokeObjectURL(f.url);
      return lama.filter((x) => x.kunci !== kunci);
    });
  }

  function periksa() {
    if (!alatId) return 'Pilih peralatan dulu.';
    if (!tanggal) return 'Isi tanggal pelaksanaan.';
    if (!mulai) return 'Isi waktu mulai.';
    if (!selesai) return 'Isi waktu selesai.';
    if (!petugasId) return 'Pilih petugas pelaksana.';
    if (!pemberiId) return 'Pilih pemberi perintah kerja.';
    if (normal === null) return 'Pilih kondisi peralatan: normal Ya atau Tidak.';
    if (!normal && !catatan.trim()) return 'Catatan wajib diisi kalau peralatan tidak normal.';
    if (foto.length < MIN_FOTO) return `Minimal ${MIN_FOTO} foto untuk ceklist ini.`;
    return '';
  }

  async function simpan(e) {
    e.preventDefault();
    setGalat('');
    const masalah = periksa();
    if (masalah) {
      setGalat(masalah);
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      return;
    }

    setMengirim(true);
    let idBaru = null;
    try {
      const detail = Object.entries(isian)
        .map(([kid, v]) => ({
          kegiatan_id: Number(kid),
          hasil: v.hasil || null,
          keterangan: (v.keterangan || '').trim(),
        }))
        .filter((d) => d.hasil || d.keterangan);

      const { data } = await api.post('/fk/ceklist', {
        alat_id: Number(alatId),
        tanggal,
        waktu_mulai: mulai,
        waktu_selesai: selesai,
        petugas_id: Number(petugasId),
        pemberi_id: Number(pemberiId),
        normal,
        catatan: catatan.trim(),
        detail,
      });
      idBaru = data.id;

      for (const f of foto) {
        await api.post(`/fk/ceklist/${idBaru}/foto?sumber=${f.sumber}`, f.blob, {
          headers: { 'Content-Type': 'image/jpeg' },
        });
      }
      pindah('/fk', { state: { pesan: 'Ceklist Faskampen tersimpan dan menunggu persetujuan' } });
    } catch (err) {
      if (sesiHabis(err)) return;
      const pesan = err.response?.data?.pesan || 'Tidak bisa terhubung ke server';
      if (idBaru) {
        // Ceklist sudah tersimpan, hanya foto yang gagal: arahkan ke halaman detail
        pindah(`/fk/${idBaru}`);
        return;
      }
      setGalat(pesan);
    } finally {
      setMengirim(false);
    }
  }

  const terisi = Object.values(isian).filter((v) => v.hasil).length;
  const jumlahKegiatan = kegiatan.filter((k) => !k.judul).length;

  return (
    <form onSubmit={simpan} noValidate>
      <h1>Ceklist Faskampen harian</h1>
      <p className="redup">Satu ceklist untuk satu peralatan, satu kali per hari.</p>

      <section className="panel">
        <h2>Peralatan</h2>
        <label htmlFor="fk-alat">Pilih peralatan</label>
        <select id="fk-alat" value={alatId} onChange={(e) => pilihAlat(e.target.value)}>
          <option value="">Pilih peralatan</option>
          {daftarAlat.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nama}
            </option>
          ))}
        </select>
        {alat && (
          <>
            <p>
              <strong>ID peralatan:</strong> {alat.id_alat}
            </p>
            <p>
              <strong>Lokasi penempatan:</strong> {alat.lokasi || '-'}
            </p>
          </>
        )}
      </section>

      <section className="panel">
        <h2>Waktu dan penanggung jawab</h2>
        <label htmlFor="fk-tanggal">Tanggal pelaksanaan</label>
        <input
          id="fk-tanggal"
          type="date"
          max={hariIni()}
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
        />
        <div className="baris">
          <div>
            <label htmlFor="fk-mulai">Waktu mulai</label>
            <input id="fk-mulai" type="time" value={mulai} onChange={(e) => setMulai(e.target.value)} />
          </div>
          <div>
            <label htmlFor="fk-selesai">Waktu selesai</label>
            <input id="fk-selesai" type="time" value={selesai} onChange={(e) => setSelesai(e.target.value)} />
          </div>
        </div>

        <label htmlFor="fk-petugas">Petugas pelaksana</label>
        <select id="fk-petugas" value={petugasId} onChange={(e) => setPetugasId(e.target.value)}>
          <option value="">Pilih petugas</option>
          {daftarPetugas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>

        <label htmlFor="fk-pemberi">Pemberi perintah kerja</label>
        <select id="fk-pemberi" value={pemberiId} onChange={(e) => setPemberiId(e.target.value)}>
          <option value="">Pilih pemberi perintah kerja</option>
          {daftarPemberi.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
      </section>

      {alatId && (
        <section className="panel">
          <h2>Kegiatan yang dilaksanakan</h2>
          <p className="redup">
            Tekan ✓ kalau kegiatan dilaksanakan, atau tekan - kalau peralatan tidak dipakai. Tekan lagi
            untuk membatalkan. Kegiatan tidak wajib diisi semua.
          </p>
          {memuatKegiatan && <p className="redup">Memuat daftar kegiatan...</p>}
          {!memuatKegiatan && jumlahKegiatan > 0 && (
            <p role="status">
              <strong>{terisi}</strong> dari {jumlahKegiatan} kegiatan diisi
            </p>
          )}

          {kegiatan.map((k) => {
            const geser = (Number(k.tingkat) || 0) * 14;
            if (k.judul) {
              return (
                <p key={k.id} style={{ marginLeft: geser, marginBottom: 4, marginTop: 14 }}>
                  <strong>{k.nama}</strong>
                </p>
              );
            }
            const d = isian[k.id] || {};
            return (
              <div
                key={k.id}
                style={{
                  marginLeft: geser,
                  padding: '8px 0',
                  borderTop: '1px solid rgba(128,128,128,0.25)',
                }}
              >
                <div>{k.nama}</div>
                <div className="pilih" role="group" aria-label={`Hasil: ${k.nama}`}>
                  <button
                    type="button"
                    className={`pilihan ${d.hasil === 'ya' ? 'normal' : ''}`}
                    aria-pressed={d.hasil === 'ya'}
                    onClick={() => aturHasil(k.id, 'ya')}
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    className={`pilihan ${d.hasil === 'tidak_dipakai' ? 'tidak' : ''}`}
                    aria-pressed={d.hasil === 'tidak_dipakai'}
                    onClick={() => aturHasil(k.id, 'tidak_dipakai')}
                  >
                    -
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={300}
                  placeholder="Keterangan (boleh dikosongkan)"
                  aria-label={`Keterangan: ${k.nama}`}
                  value={d.keterangan || ''}
                  onChange={(e) => aturKet(k.id, e.target.value)}
                />
              </div>
            );
          })}
        </section>
      )}

      <section className="panel">
        <h2>Kondisi peralatan</h2>
        <p>Peralatan dalam kondisi normal?</p>
        <div className="pilih" role="group" aria-label="Peralatan dalam kondisi normal">
          <button
            type="button"
            className={`pilihan ${normal === true ? 'normal' : ''}`}
            aria-pressed={normal === true}
            onClick={() => setNormal(true)}
          >
            Ya
          </button>
          <button
            type="button"
            className={`pilihan ${normal === false ? 'tidak' : ''}`}
            aria-pressed={normal === false}
            onClick={() => setNormal(false)}
          >
            Tidak
          </button>
        </div>
        <label htmlFor="fk-catatan">Catatan {normal === false ? '(wajib)' : '(boleh dikosongkan)'}</label>
        <textarea
          id="fk-catatan"
          rows="3"
          maxLength={2000}
          placeholder={normal === false ? 'Jelaskan kondisi atau kerusakan alat' : 'Catatan tambahan'}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
        />
      </section>

      <section className="panel">
        <h2>
          Foto ({foto.length}/{MAKS_FOTO})
        </h2>
        <p className="redup">
          Wajib minimal {MIN_FOTO} foto, maksimal {MAKS_FOTO}. Tanggal dan jam (WIT) ditempel otomatis.
        </p>
        <div className="tumpuk">
          <button
            type="button"
            className="tombol"
            disabled={sibukFoto || foto.length >= MAKS_FOTO}
            onClick={() => kameraRef.current?.click()}
          >
            Ambil foto
          </button>
          <button
            type="button"
            className="tombol sekunder"
            disabled={sibukFoto || foto.length >= MAKS_FOTO}
            onClick={() => galeriRef.current?.click()}
          >
            Pilih dari galeri
          </button>
        </div>
        <input
          ref={kameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => tambahFoto(e, 'kamera')}
        />
        <input
          ref={galeriRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => tambahFoto(e, 'galeri')}
        />
        {sibukFoto && <p role="status">Memproses foto...</p>}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 12,
            marginTop: 8,
          }}
        >
          {foto.map((f) => (
            <figure key={f.kunci} style={{ margin: 0 }}>
              <img src={f.url} alt="Foto" style={{ width: '100%', borderRadius: 8, display: 'block' }} />
              <button type="button" className="tombol bahaya kecil" onClick={() => hapusFoto(f.kunci)}>
                Hapus
              </button>
            </figure>
          ))}
        </div>
      </section>

      {galat && <div className="galat">{galat}</div>}

      <div className="tumpuk">
        <button className="tombol" disabled={mengirim || sibukFoto} aria-busy={mengirim}>
          {mengirim ? 'Menyimpan...' : 'Simpan ceklist'}
        </button>
        <button type="button" className="tombol sekunder" disabled={mengirim} onClick={() => pindah('/fk')}>
          Batal
        </button>
      </div>
    </form>
  );
}