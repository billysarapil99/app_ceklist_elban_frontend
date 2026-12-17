import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { siapkanFoto } from '../services/foto';

export const MAKS_FOTO_FK = 10;

function Gambar({ foto, bisaHapus, onHapus }) {
  const [url, setUrl] = useState('');
  const [yakin, setYakin] = useState(false);

  useEffect(() => {
    let batal = false;
    let objek = '';
    api
      .get(`/fk/foto/${foto.id}`, { responseType: 'blob' })
      .then((r) => {
        if (batal) return;
        objek = URL.createObjectURL(r.data);
        setUrl(objek);
      })
      .catch(() => {});
    return () => {
      batal = true;
      if (objek) URL.revokeObjectURL(objek);
    };
  }, [foto.id]);

  return (
    <figure style={{ margin: 0 }}>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img
            src={url}
            alt={`Foto ceklist ${foto.id}`}
            style={{ width: '100%', borderRadius: 8, display: 'block' }}
          />
        </a>
      ) : (
        <div className="redup">Memuat foto...</div>
      )}
      <figcaption className="redup" style={{ fontSize: 13, marginTop: 4 }}>
        {foto.dibuat_pada_teks}
      </figcaption>
      {bisaHapus && (
        <button
          type="button"
          className={`tombol bahaya kecil ${yakin ? 'yakin' : ''}`}
          onClick={yakin ? () => onHapus(foto.id) : () => setYakin(true)}
        >
          {yakin ? 'Ya, hapus' : 'Hapus foto'}
        </button>
      )}
    </figure>
  );
}

export default function FkFoto({ ceklistId, label, bisaTambah, bisaHapus }) {
  const [daftar, setDaftar] = useState([]);
  const [muat, setMuat] = useState(0);
  const [pesan, setPesan] = useState('');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const kameraRef = useRef(null);
  const galeriRef = useRef(null);

  useEffect(() => {
    let batal = false;
    api
      .get(`/fk/ceklist/${ceklistId}/foto`)
      .then((r) => {
        if (!batal) setDaftar(r.data);
      })
      .catch(() => {
        if (!batal) setGalat('Gagal memuat foto');
      });
    return () => {
      batal = true;
    };
  }, [ceklistId, muat]);

  async function pilih(e, sumber) {
    const berkas = Array.from(e.target.files || []);
    e.target.value = '';
    if (berkas.length === 0) return;
    setPesan('');
    setGalat('');
    setSibuk(true);
    let tersimpan = 0;
    try {
      for (const f of berkas) {
        const blob = await siapkanFoto(f, sumber, label);
        await api.post(`/fk/ceklist/${ceklistId}/foto?sumber=${sumber}`, blob, {
          headers: { 'Content-Type': 'image/jpeg' },
        });
        tersimpan += 1;
      }
    } catch (err) {
      setGalat(err.response?.data?.pesan || err.message || 'Gagal mengunggah foto');
    } finally {
      if (tersimpan > 0) setPesan(`${tersimpan} foto tersimpan`);
      setSibuk(false);
      setMuat((n) => n + 1);
    }
  }

  async function hapus(id) {
    setPesan('');
    setGalat('');
    try {
      await api.delete(`/fk/foto/${id}`);
      setPesan('Foto dihapus');
      setMuat((n) => n + 1);
    } catch (err) {
      setGalat(err.response?.data?.pesan || 'Gagal menghapus foto');
    }
  }

  const penuh = daftar.length >= MAKS_FOTO_FK;

  return (
    <section className="panel">
      <h2>
        Foto ({daftar.length}/{MAKS_FOTO_FK})
      </h2>

      {bisaTambah && (
        <>
          <div className="tumpuk">
            <button
              type="button"
              className="tombol"
              disabled={sibuk || penuh}
              onClick={() => kameraRef.current?.click()}
            >
              Ambil foto
            </button>
            <button
              type="button"
              className="tombol sekunder"
              disabled={sibuk || penuh}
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
            onChange={(e) => pilih(e, 'kamera')}
          />
          <input
            ref={galeriRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => pilih(e, 'galeri')}
          />
          <p className="redup">
            Tanggal dan jam (WIT) ditempel otomatis di foto. Maksimal {MAKS_FOTO_FK} foto. Foto dihapus
            otomatis setelah 10 hari.
          </p>
        </>
      )}

      {sibuk && <p role="status">Memproses dan mengunggah foto...</p>}
      {pesan && <p role="status">{pesan}</p>}
      {galat && <p role="alert">{galat}</p>}

      {daftar.length === 0 && !galat && <p className="redup">Belum ada foto.</p>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: 12,
        }}
      >
        {daftar.map((f) => (
          <Gambar key={f.id} foto={f} bisaHapus={bisaHapus} onHapus={hapus} />
        ))}
      </div>
    </section>
  );
}