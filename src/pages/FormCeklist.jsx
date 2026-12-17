import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { tanggalPanjang } from '../services/format';
import { siapkanFoto } from '../services/foto';

const hariIni = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const MIN_FOTO = 1;
const MAKS_FOTO = 10; // per peralatan

const URUTAN_KOLOM = [
  ['tanggal', 'tanggal'],
  ['mulai', 'mulai'],
  ['selesai', 'selesai'],
  ['pemberi', 'pemberi'],
  ['petugas', 'petugas-0'],
];

export default function FormCeklist() {
  const pindah = useNavigate();
  const dialogRef = useRef(null);

  const [alat, setAlat] = useState([]);
  const [daftarPemberi, setDaftarPemberi] = useState([]);
  const [daftarPetugas, setDaftarPetugas] = useState([]);
  const [tanggal, setTanggal] = useState('');
  const [mulai, setMulai] = useState('');
  const [selesai, setSelesai] = useState('');
  const [pemberiId, setPemberiId] = useState('');
  const [petugasId, setPetugasId] = useState(['', '', '', '']);
  const [isian, setIsian] = useState({});
  const [galat, setGalat] = useState('');
  const [galatKirim, setGalatKirim] = useState('');
  const [dicoba, setDicoba] = useState(false);
  const [tinjau, setTinjau] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const [foto, setFoto] = useState({});
  const [galatFoto, setGalatFoto] = useState('');
  const [memprosesFoto, setMemprosesFoto] = useState(false);
  const [progres, setProgres] = useState('');
  const kameraRef = useRef(null);
  const galeriRef = useRef(null);
  const targetRef = useRef(null);
  const fotoRef = useRef({});

  useEffect(() => {
    fotoRef.current = foto;
  }, [foto]);

  useEffect(
    () => () => {
      Object.values(fotoRef.current).forEach((daftar) =>
        daftar.forEach((f) => URL.revokeObjectURL(f.url))
      );
    },
    []
  );

  useEffect(() => {
    Promise.all([api.get('/peralatan'), api.get('/pemberi'), api.get('/petugas')])
      .then(([a, p, t]) => {
        setAlat(a.data);
        setDaftarPemberi(p.data);
        setDaftarPetugas(t.data);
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

  useEffect(() => {
    const d = dialogRef.current;
    if (!d || typeof d.showModal !== 'function') return;
    if (tinjau && !d.open) d.showModal();
    if (!tinjau && d.open) d.close();
  }, [tinjau]);

  function atur(id, perubahan) {
    setIsian((lama) => ({ ...lama, [id]: { ...lama[id], ...perubahan } }));
  }

  function ambilFoto(a, jenis) {
    if ((foto[a.id] || []).length >= MAKS_FOTO) {
      setGalatFoto(`Maksimal ${MAKS_FOTO} foto per peralatan.`);
      return;
    }
    setGalatFoto('');
    targetRef.current = a;
    (jenis === 'kamera' ? kameraRef : galeriRef).current?.click();
  }

  async function pilihFoto(e, sumber) {
    const berkas = e.target.files && e.target.files[0];
    e.target.value = '';
    const a = targetRef.current;
    if (!berkas || !a) return;
    setGalatFoto('');
    setMemprosesFoto(true);
    try {
      const label = `No. ${a.no_urut} - ${a.nama} - ${a.lokasi}`;
      const blob = await siapkanFoto(berkas, sumber, label);
      if ((fotoRef.current[a.id] || []).length >= MAKS_FOTO) {
        throw new Error(`Maksimal ${MAKS_FOTO} foto per peralatan.`);
      }
      const baru = { kunci: `${Date.now()}-${Math.random()}`, blob, sumber, url: URL.createObjectURL(blob) };
      setFoto((prev) => ({ ...prev, [a.id]: [...(prev[a.id] || []), baru] }));
    } catch (err) {
      setGalatFoto(err.message || 'Gagal memproses foto');
    } finally {
      setMemprosesFoto(false);
    }
  }

  function hapusFoto(id, kunci) {
    const lama = (fotoRef.current[id] || []).find((f) => f.kunci === kunci);
    if (lama) URL.revokeObjectURL(lama.url);
    setFoto((prev) => {
      const baru = { ...prev };
      const sisa = (prev[id] || []).filter((f) => f.kunci !== kunci);
      if (sisa.length === 0) delete baru[id];
      else baru[id] = sisa;
      return baru;
    });
  }

  function gantiPetugas(urutan, nilai) {
    setPetugasId((lama) => lama.map((n, i) => (i === urutan ? nilai : n)));
  }

  function tampilkan(a) {
    document.getElementById(`alat-${a.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function keBelum() {
    const belum = alat.find((a) => !isian[a.id]?.kondisi);
    if (belum) tampilkan(belum);
  }

  function hitungKesalahan() {
    const k = {};
    if (!tanggal) k.tanggal = 'Isi tanggal pelaksanaan.';
    if (!mulai) k.mulai = 'Isi waktu mulai.';
    if (!selesai) k.selesai = 'Isi waktu selesai.';
    if (!pemberiId) k.pemberi = 'Pilih pemberi perintah kerja.';
    if (!petugasId.some(Boolean)) k.petugas = 'Pilih minimal 1 petugas pelaksana.';
    return k;
  }

  function keKolom(k) {
    const pertama = URUTAN_KOLOM.find(([nama]) => k[nama]);
    if (!pertama) return false;
    const el = document.getElementById(pertama[1]);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus({ preventScroll: true });
    return true;
  }

  const kesalahan = dicoba ? hitungKesalahan() : {};
  const terisi = alat.filter((a) => isian[a.id]?.kondisi).length;
  const tidakNormal = alat.filter((a) => isian[a.id]?.kondisi === 'tidak_normal');
  const jumlahTidak = tidakNormal.length;
  const persen = alat.length ? Math.round((terisi / alat.length) * 100) : 0;
  const lengkap = alat.length > 0 && terisi === alat.length;
  const jumlahFoto = Object.values(foto).reduce((n, daftar) => n + daftar.length, 0);

  const namaPemberi = daftarPemberi.find((p) => String(p.id) === String(pemberiId))?.nama || '';
  const namaPetugas = petugasId
    .filter(Boolean)
    .map((id) => daftarPetugas.find((p) => String(p.id) === id)?.nama)
    .filter(Boolean);

  function siapSimpan(e) {
    e.preventDefault();
    setGalat('');
    setGalatKirim('');
    setDicoba(true);

    if (alat.length === 0) return setGalat('Daftar peralatan belum termuat');
    if (keKolom(hitungKesalahan())) return undefined;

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

    if (jumlahFoto < MIN_FOTO) {
      return setGalat(`Foto peralatan wajib minimal ${MIN_FOTO}. Ambil foto pada salah satu alat.`);
    }

    if (typeof dialogRef.current?.showModal !== 'function') {
      kirim();
      return undefined;
    }
    setTinjau(true);
    return undefined;
  }

  async function kirim() {
    setGalatKirim('');
    setMengirim(true);
    try {
      const { data: hasil } = await api.post('/ceklist', {
        tanggal,
        waktu_mulai: mulai,
        waktu_selesai: selesai,
        pemberi_id: Number(pemberiId),
        petugas_ids: petugasId.filter(Boolean).map(Number),
        detail: alat.map((a) => ({
          peralatan_id: a.id,
          kondisi: isian[a.id].kondisi,
          keterangan: isian[a.id].keterangan || '',
        })),
      });
      let gagal = 0;
      let nomorFoto = 0;
      for (const a of alat) {
        for (const f of foto[a.id] || []) {
          nomorFoto += 1;
          setProgres(`Mengunggah foto ${nomorFoto} dari ${jumlahFoto}...`);
          try {
            await api.put(`/ceklist/${hasil.id}/foto-alat/${a.id}?sumber=${f.sumber}`, f.blob, {
              headers: { 'Content-Type': 'image/jpeg' },
            });
          } catch {
            gagal += 1;
          }
        }
      }
      pindah('/', {
        state: {
          pesan:
            gagal > 0
              ? `Ceklist tersimpan, tetapi ${gagal} foto gagal diunggah. Tambahkan lewat halaman detail ceklist.`
              : 'Ceklist tersimpan dan menunggu persetujuan',
        },
      });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        pindah('/login');
        return;
      }
      const pesan = err.response?.data?.pesan || 'Tidak bisa terhubung ke server';
      setGalatKirim(pesan);
      setGalat(pesan);
    } finally {
      setMengirim(false);
      setProgres('');
    }
  }

  return (
    <>
      <form onSubmit={siapSimpan} noValidate>
        <h1>Ceklist harian</h1>
        <p className="redup">Peralatan non keamanan penerbangan</p>
        <p className="redup">
          Foto peralatan: minimal {MIN_FOTO} foto di ceklist, maksimal {MAKS_FOTO} foto per peralatan.
          Foto dihapus otomatis setelah 10 hari.
        </p>

        <section className="panel">
          <h2>Waktu pelaksanaan</h2>

          <label htmlFor="tanggal">Tanggal pelaksanaan</label>
          <input
            id="tanggal"
            type="date"
            max={hariIni()}
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className={kesalahan.tanggal ? 'salah' : ''}
            aria-invalid={!!kesalahan.tanggal}
            aria-describedby={kesalahan.tanggal ? 'err-tanggal' : undefined}
          />
          {kesalahan.tanggal && (
            <p id="err-tanggal" className="pesan-salah" role="alert">
              {kesalahan.tanggal}
            </p>
          )}

          <div className="baris">
            <div>
              <label htmlFor="mulai">Waktu mulai</label>
              <input
                id="mulai"
                type="time"
                value={mulai}
                onChange={(e) => setMulai(e.target.value)}
                className={kesalahan.mulai ? 'salah' : ''}
                aria-invalid={!!kesalahan.mulai}
                aria-describedby={kesalahan.mulai ? 'err-mulai' : undefined}
              />
              {kesalahan.mulai && (
                <p id="err-mulai" className="pesan-salah" role="alert">
                  {kesalahan.mulai}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="selesai">Waktu selesai</label>
              <input
                id="selesai"
                type="time"
                value={selesai}
                onChange={(e) => setSelesai(e.target.value)}
                className={kesalahan.selesai ? 'salah' : ''}
                aria-invalid={!!kesalahan.selesai}
                aria-describedby={kesalahan.selesai ? 'err-selesai' : undefined}
              />
              {kesalahan.selesai && (
                <p id="err-selesai" className="pesan-salah" role="alert">
                  {kesalahan.selesai}
                </p>
              )}
            </div>
          </div>
        </section>
        
        <section className="panel">
          <h2>Penanggung jawab</h2>

          <label htmlFor="pemberi">Pemberi perintah kerja</label>
          <select
            id="pemberi"
            value={pemberiId}
            onChange={(e) => setPemberiId(e.target.value)}
            className={kesalahan.pemberi ? 'salah' : ''}
            aria-invalid={!!kesalahan.pemberi}
            aria-describedby={kesalahan.pemberi ? 'err-pemberi' : undefined}
          >
            <option value="">Pilih pemberi perintah kerja</option>
            {daftarPemberi.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </select>
          {kesalahan.pemberi && (
            <p id="err-pemberi" className="pesan-salah" role="alert">
              {kesalahan.pemberi}
            </p>
          )}
          {daftarPemberi.length === 0 && (
            <p className="redup">
              Belum ada pemberi perintah kerja. Minta developer menambahkannya di menu Kelola data.
            </p>
          )}

          <label htmlFor="petugas-0">Petugas pelaksana (pilih 1 sampai 4)</label>
          <div className="dua">
            {petugasId.map((nilai, i) => (
              <select
                key={i}
                id={`petugas-${i}`}
                value={nilai}
                onChange={(e) => gantiPetugas(i, e.target.value)}
                className={kesalahan.petugas && i === 0 ? 'salah' : ''}
                aria-invalid={!!kesalahan.petugas && i === 0}
                aria-describedby={kesalahan.petugas && i === 0 ? 'err-petugas' : undefined}
                aria-label={`Petugas ${i + 1}`}
              >
                <option value="">{i === 0 ? 'Petugas 1 (wajib)' : `Petugas ${i + 1}`}</option>
                {daftarPetugas.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={petugasId.some((x, j) => j !== i && x === String(p.id))}
                  >
                    {p.nama}
                  </option>
                ))}
              </select>
            ))}
          </div>
          {kesalahan.petugas && (
            <p id="err-petugas" className="pesan-salah" role="alert">
              {kesalahan.petugas}
            </p>
          )}
          {daftarPetugas.length === 0 && (
            <p className="redup">
              Belum ada data petugas. Minta developer menambahkannya di menu Kelola data.
            </p>
          )}
        </section>

        <div className="papan-bungkus">
          <div className="papan" role="status" aria-live="polite">
            <div className="papan-angka">
              {terisi}
              <span>/ {alat.length}</span>
            </div>
            <div className="papan-label">alat terisi</div>
            <div className={`papan-tidak ${jumlahTidak > 0 ? 'ada' : ''}`}>{jumlahTidak} tidak normal</div>
            <div className={`papan-batang ${lengkap ? 'lengkap' : ''}`}>
              <i style={{ width: `${persen}%` }} />
            </div>
            {!lengkap && alat.length > 0 && (
              <button type="button" className="papan-lompat" onClick={keBelum}>
                Lompat ke alat yang belum diisi
              </button>
            )}
          </div>
          {galat && <div className="galat papan-galat">{galat}</div>}
          {galatFoto && <div className="galat papan-galat">{galatFoto}</div>}
          {memprosesFoto && <div className="redup">Memproses foto...</div>}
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
              <div className="alat-ket">
                {(foto[a.id] || []).length > 0 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    {foto[a.id].map((f, i) => (
                      <div key={f.kunci} style={{ textAlign: 'center' }}>
                        <img
                          src={f.url}
                          alt={`Foto ${i + 1} alat nomor ${a.no_urut}`}
                          style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 6, display: 'block' }}
                        />
                        <button
                          type="button"
                          className="tombol bahaya kecil"
                          disabled={mengirim}
                          onClick={() => hapusFoto(a.id, f.kunci)}
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="tumpuk">
                  <button
                    type="button"
                    className="tombol kecil"
                    disabled={memprosesFoto || mengirim || (foto[a.id] || []).length >= MAKS_FOTO}
                    onClick={() => ambilFoto(a, 'kamera')}
                  >
                    Ambil foto
                  </button>
                  <button
                    type="button"
                    className="tombol sekunder kecil"
                    disabled={memprosesFoto || mengirim || (foto[a.id] || []).length >= MAKS_FOTO}
                    onClick={() => ambilFoto(a, 'galeri')}
                  >
                    Galeri
                  </button>
                  <span className="redup" style={{ fontSize: 13 }}>
                    {(foto[a.id] || []).length}/{MAKS_FOTO}
                  </span>
                </div>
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

        <input
          ref={kameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => pilihFoto(e, 'kamera')}
        />
        <input
          ref={galeriRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => pilihFoto(e, 'galeri')}
        />

        <div className="bar-aksi">
          <div className="bar-aksi-isi">
            <div className="bar-aksi-info">
              <strong>{terisi}</strong> dari {alat.length} terisi, {jumlahFoto} foto
            </div>
            <button type="button" className="tombol sekunder" onClick={() => pindah('/')}>
              Batal
            </button>
            <button className="tombol">Periksa dan simpan</button>
          </div>
        </div>
      </form>

      <dialog
        ref={dialogRef}
        className="tinjau"
        aria-labelledby="judul-tinjau"
        onClose={() => setTinjau(false)}
      >
        <div className="tinjau-isi">
          <h2 id="judul-tinjau">Periksa sebelum menyimpan</h2>
          <p className="redup">Setelah disimpan, ceklist menunggu persetujuan pemberi perintah kerja.</p>

          <dl className="tinjau-baris">
            <dt>Tanggal</dt>
            <dd>{tanggal ? tanggalPanjang(tanggal) : ''}</dd>
            <dt>Waktu</dt>
            <dd>
              {mulai} sampai {selesai}
            </dd>
            <dt>Pemberi perintah</dt>
            <dd>{namaPemberi}</dd>
            <dt>Petugas</dt>
            <dd>{namaPetugas.join(', ')}</dd>
            <dt>Foto alat</dt>
            <dd>{jumlahFoto} foto</dd>
          </dl>

          <div className="tinjau-hitung">
            <span className="hitung-ok">{terisi - jumlahTidak} normal</span>
            <span className={jumlahTidak > 0 ? 'hitung-tidak' : ''}>{jumlahTidak} tidak normal</span>
          </div>

          {tidakNormal.length > 0 && (
            <>
              <p className="redup">Alat yang tidak normal:</p>
              <ul className="tinjau-daftar">
                {tidakNormal.map((a) => (
                  <li key={a.id}>
                    <strong>
                      {a.no_urut}. {a.nama}
                    </strong>
                    <small>{a.lokasi}</small>
                    <span>{isian[a.id]?.keterangan}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {galatKirim && <div className="galat">{galatKirim}</div>}
        </div>
        <div className="tinjau-aksi">
          <button type="button" className="tombol sekunder" disabled={mengirim} onClick={() => setTinjau(false)}>
            Periksa lagi
          </button>
          <button type="button" className="tombol" disabled={mengirim} aria-busy={mengirim} onClick={kirim}>
            {mengirim ? progres || 'Menyimpan...' : 'Simpan ceklist'}
          </button>
        </div>
      </dialog>
    </>
  );
}