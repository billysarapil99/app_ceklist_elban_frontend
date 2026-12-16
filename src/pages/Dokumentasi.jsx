import { useEffect, useRef, useState } from 'react';
import api from '../services/api';

const MAKS_SISI = 1280;
const MAKS_BYTE = 900 * 1024;
const MAKS_FOTO = 6;

function stempel() {
  const t = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jayapura',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(new Date())
    .replace(',', '')
    .replace(/\./g, ':');
  return `${t} WIT`;
}

async function bukaGambar(berkas) {
  if (window.createImageBitmap) {
    try {
      return await createImageBitmap(berkas, { imageOrientation: 'from-image' });
    } catch {
      // lanjut ke cara biasa
    }
  }
  return new Promise((selesai, gagal) => {
    const url = URL.createObjectURL(berkas);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      selesai(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      gagal(new Error('Gambar tidak bisa dibaca'));
    };
    img.src = url;
  });
}

async function siapkan(berkas, sumber) {
  const img = await bukaGambar(berkas);
  const skala = Math.min(1, MAKS_SISI / Math.max(img.width, img.height));
  const w = Math.round(img.width * skala);
  const h = Math.round(img.height * skala);

  const kanvas = document.createElement('canvas');
  kanvas.width = w;
  kanvas.height = h;
  const g = kanvas.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  if (img.close) img.close();

  const tinggiBar = Math.max(28, Math.round(h * 0.06));
  g.fillStyle = 'rgba(0, 0, 0, 0.55)';
  g.fillRect(0, h - tinggiBar, w, tinggiBar);
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';

  const teks = `${stempel()}  |  SIPERA Elban DEO Sorong`;
  let ukuran = Math.round(tinggiBar * 0.42);
  g.font = `bold ${ukuran}px sans-serif`;
  while (g.measureText(teks).width > w - 24 && ukuran > 9) {
    ukuran -= 1;
    g.font = `bold ${ukuran}px sans-serif`;
  }
  g.fillText(teks, 12, h - tinggiBar / 2);

  let mutu = 0.8;
  let blob = null;
  do {
    blob = await new Promise((selesai) => kanvas.toBlob(selesai, 'image/jpeg', mutu));
    if (!blob) throw new Error('Gagal memproses foto');
    mutu -= 0.1;
  } while (blob.size > MAKS_BYTE && mutu >= 0.4);
  return blob;
}

function Gambar({ foto, bisaHapus, onHapus }) {
  const [url, setUrl] = useState('');
  const [yakin, setYakin] = useState(false);

  useEffect(() => {
    let batal = false;
    let objek = '';
    api
      .get(`/foto/${foto.id}`, { responseType: 'blob' })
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
            alt={`Foto dokumentasi ${foto.id}`}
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

export default function Dokumentasi({ ceklistId, bisaTambah, bisaHapus }) {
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
      .get(`/ceklist/${ceklistId}/foto`)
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
        const blob = await siapkan(f, sumber);
        await api.post(`/ceklist/${ceklistId}/foto?sumber=${sumber}`, blob, {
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
      await api.delete(`/foto/${id}`);
      setPesan('Foto dihapus');
      setMuat((n) => n + 1);
    } catch (err) {
      setGalat(err.response?.data?.pesan || 'Gagal menghapus foto');
    }
  }

  return (
    <section className="panel">
      <h2>
        Dokumentasi foto (opsional) ({daftar.length}/{MAKS_FOTO})
      </h2>

      {bisaTambah && (
        <>
          <div className="tumpuk">
            <button
              type="button"
              className="tombol"
              disabled={sibuk || daftar.length >= MAKS_FOTO}
              onClick={() => kameraRef.current?.click()}
            >
              Ambil foto
            </button>
            <button
              type="button"
              className="tombol sekunder"
              disabled={sibuk || daftar.length >= MAKS_FOTO}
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
            Tanggal dan jam (WIT) ditempel otomatis di foto. Maksimal {MAKS_FOTO} foto. Foto dihapus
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