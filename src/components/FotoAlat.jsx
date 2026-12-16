import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { siapkanFoto } from '../services/foto';

// Foto satu peralatan pada halaman detail ceklist (1 foto per alat).
export default function FotoAlat({ ceklistId, alat, foto, bisaUbah, bisaHapus, onUbah }) {
  const [url, setUrl] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const [yakin, setYakin] = useState(false);
  const kameraRef = useRef(null);
  const galeriRef = useRef(null);
  const fotoId = foto?.id;
  const fotoWaktu = foto?.dibuat_pada_teks;

  useEffect(() => {
    if (!fotoId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUrl('');
      return undefined;
    }
    let batal = false;
    let objek = '';
    api
      .get(`/foto-alat/${fotoId}`, { responseType: 'blob' })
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
  }, [fotoId, fotoWaktu]);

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

  async function hapus() {
    setGalat('');
    try {
      await api.delete(`/foto-alat/${fotoId}`);
      setYakin(false);
      onUbah();
    } catch (err) {
      setGalat(err.response?.data?.pesan || 'Gagal menghapus foto');
    }
  }

  if (!foto && !bisaUbah) return null;

  return (
    <div style={{ gridColumn: '1 / -1' }}>
      {foto && (
        <div style={{ marginBottom: 8 }}>
          {url ? (
            <a href={url} target="_blank" rel="noreferrer">
              <img
                src={url}
                alt={`Foto alat nomor ${alat.no_urut}`}
                style={{ width: '100%', maxWidth: 360, borderRadius: 8, display: 'block' }}
              />
            </a>
          ) : (
            <span className="redup">Memuat foto...</span>
          )}
          <div className="redup" style={{ fontSize: 13, marginTop: 4 }}>
            {foto.dibuat_pada_teks}
          </div>
        </div>
      )}

      {bisaUbah && (
        <div className="tumpuk">
          <button
            type="button"
            className="tombol kecil"
            disabled={sibuk}
            onClick={() => kameraRef.current?.click()}
          >
            {foto ? 'Foto ulang' : 'Ambil foto'}
          </button>
          <button
            type="button"
            className="tombol sekunder kecil"
            disabled={sibuk}
            onClick={() => galeriRef.current?.click()}
          >
            Galeri
          </button>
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

      {foto && bisaHapus && (
        <div className="tumpuk">
          <button
            type="button"
            className={`tombol bahaya kecil ${yakin ? 'yakin' : ''}`}
            onClick={yakin ? hapus : () => setYakin(true)}
          >
            {yakin ? 'Ya, hapus' : 'Hapus foto'}
          </button>
        </div>
      )}

      {sibuk && <p role="status">Memproses dan mengunggah...</p>}
      {galat && <p role="alert">{galat}</p>}
    </div>
  );
}