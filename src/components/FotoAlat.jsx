import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { siapkanFoto } from '../services/foto';

const MAKS_FOTO = 10;

// Satu foto di daftar, gambar dimuat lewat API karena butuh token
function FotoItem({ foto, nomor, alat, bisaHapus, onHapus, onGalat }) {
  const [url, setUrl] = useState('');
  const [yakin, setYakin] = useState(false);

  useEffect(() => {
    let batal = false;
    let objek = '';
    api
      .get(`/foto-alat/${foto.id}`, { responseType: 'blob' })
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

  async function hapus() {
    try {
      await api.delete(`/foto-alat/${foto.id}`);
      setYakin(false);
      onHapus();
    } catch (err) {
      onGalat(err.response?.data?.pesan || 'Gagal menghapus foto');
    }
  }

  return (
    <div style={{ width: 160 }}>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img
            src={url}
            alt={`Foto ${nomor} alat nomor ${alat.no_urut}`}
            style={{ width: 160, height: 120, objectFit: 'cover', borderRadius: 8, display: 'block' }}
          />
        </a>
      ) : (
        <span className="redup">Memuat foto...</span>
      )}
      <div className="redup" style={{ fontSize: 12, marginTop: 4 }}>
        {foto.dibuat_pada_teks}
      </div>
      {bisaHapus && (
        <button
          type="button"
          className={`tombol bahaya kecil ${yakin ? 'yakin' : ''}`}
          onClick={yakin ? hapus : () => setYakin(true)}
        >
          {yakin ? 'Ya, hapus' : 'Hapus'}
        </button>
      )}
    </div>
  );
}

// Foto satu peralatan pada halaman detail ceklist (maksimal 10 foto per alat).
export default function FotoAlat({ ceklistId, alat, daftarFoto, bisaUbah, bisaHapus, onUbah }) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const kameraRef = useRef(null);
  const galeriRef = useRef(null);
  const penuh = daftarFoto.length >= MAKS_FOTO;

  async function pilih(e, sumber) {
    const berkas = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!berkas) return;
    setGalat('');
    setSibuk(true);
    try {
      const label = `No. ${alat.no_urut} - ${alat.nama} - ${alat.lokasi}`;
      const blob = await siapkanFoto(berkas, sumber, label);
      await api.put(`/ceklist/${ceklistId}/foto-alat/${alat.peralatan_id}?sumber=${sumber}`, blob, {
        headers: { 'Content-Type': 'image/jpeg' },
      });
      onUbah();
    } catch (err) {
      setGalat(err.response?.data?.pesan || err.message || 'Gagal mengunggah foto');
    } finally {
      setSibuk(false);
    }
  }

  if (daftarFoto.length === 0 && !bisaUbah) return null;

  return (
    <div style={{ gridColumn: '1 / -1' }}>
      {daftarFoto.length > 0 && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
          {daftarFoto.map((f, i) => (
            <FotoItem
              key={f.id}
              foto={f}
              nomor={i + 1}
              alat={alat}
              bisaHapus={bisaHapus}
              onHapus={onUbah}
              onGalat={setGalat}
            />
          ))}
        </div>
      )}

      {bisaUbah && (
        <div className="tumpuk">
          <button
            type="button"
            className="tombol kecil"
            disabled={sibuk || penuh}
            onClick={() => kameraRef.current?.click()}
          >
            Ambil foto
          </button>
          <button
            type="button"
            className="tombol sekunder kecil"
            disabled={sibuk || penuh}
            onClick={() => galeriRef.current?.click()}
          >
            Galeri
          </button>
          <span className="redup" style={{ fontSize: 13 }}>
            {daftarFoto.length}/{MAKS_FOTO}
          </span>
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
            hidden
            onChange={(e) => pilih(e, 'galeri')}
          />
        </div>
      )}

      {sibuk && <p role="status">Memproses dan mengunggah...</p>}
      {galat && <p role="alert">{galat}</p>}
    </div>
  );
}