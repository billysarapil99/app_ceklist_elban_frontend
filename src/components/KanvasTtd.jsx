import { useEffect, useRef, useState } from 'react';

const LEBAR = 700;
const TINGGI = 260;
const MAKS_PANJANG = 280000;
const batasKosong = () => ({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

export default function KanvasTtd({ nilai, onUbah, onSedangEdit }) {
  const kanvas = useRef(null);
  const menggambar = useRef(false);
  const batas = useRef(batasKosong());
  const [mode, setMode] = useState(null); // null | 'gambar' | 'unggah'
  const [adaGoresan, setAdaGoresan] = useState(false);
  const [calon, setCalon] = useState(null);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    if (onSedangEdit) onSedangEdit(mode !== null);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'gambar' || !kanvas.current) return;
    const c = kanvas.current.getContext('2d');
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = '#111827';
    batas.current = batasKosong();
    setAdaGoresan(false);
  }, [mode]);

  function titik(e) {
    const k = kanvas.current;
    const r = k.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (k.width / r.width),
      y: (e.clientY - r.top) * (k.height / r.height),
    };
  }

  function tandai(t) {
    const b = batas.current;
    b.minX = Math.min(b.minX, t.x);
    b.minY = Math.min(b.minY, t.y);
    b.maxX = Math.max(b.maxX, t.x);
    b.maxY = Math.max(b.maxY, t.y);
  }

  function mulai(e) {
    const k = kanvas.current;
    const t = titik(e);
    k.setPointerCapture(e.pointerId);
    menggambar.current = true;
    const c = k.getContext('2d');
    c.beginPath();
    c.moveTo(t.x, t.y);
    tandai(t);
  }

  function gerak(e) {
    if (!menggambar.current) return;
    const t = titik(e);
    const c = kanvas.current.getContext('2d');
    c.lineTo(t.x, t.y);
    c.stroke();
    tandai(t);
    setAdaGoresan(true);
  }

  function akhiri() {
    menggambar.current = false;
  }

  function hapusCoretan() {
    const k = kanvas.current;
    k.getContext('2d').clearRect(0, 0, k.width, k.height);
    batas.current = batasKosong();
    setAdaGoresan(false);
  }

  function pakaiGambar() {
    const k = kanvas.current;
    const b = batas.current;
    const pad = 12;
    const x = Math.max(0, Math.floor(b.minX - pad));
    const y = Math.max(0, Math.floor(b.minY - pad));
    const lebar = Math.min(k.width, Math.ceil(b.maxX + pad)) - x;
    const tinggi = Math.min(k.height, Math.ceil(b.maxY + pad)) - y;
    const hasil = document.createElement('canvas');
    hasil.width = lebar;
    hasil.height = tinggi;
    hasil.getContext('2d').drawImage(k, x, y, lebar, tinggi, 0, 0, lebar, tinggi);
    onUbah(hasil.toDataURL('image/png'));
    setMode(null);
  }

  function pilihBerkas(e) {
    const berkas = e.target.files && e.target.files[0];
    e.target.value = '';
    setGalat('');
    setCalon(null);
    if (!berkas) return;
    if (!berkas.type.startsWith('image/')) {
      setGalat('Berkas harus berupa gambar');
      return;
    }
    if (berkas.size > 8 * 1024 * 1024) {
      setGalat('Ukuran gambar maksimal 8 MB');
      return;
    }
    const url = URL.createObjectURL(berkas);
    const img = new Image();
    img.onload = () => {
      const skala = Math.min(1, 600 / img.width, 240 / img.height);
      const w = Math.max(1, Math.round(img.width * skala));
      const h = Math.max(1, Math.round(img.height * skala));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      setCalon(c.toDataURL('image/png'));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setGalat('Gambar tidak bisa dibaca');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function pakaiUnggahan() {
    onUbah(calon);
    setCalon(null);
    setMode(null);
  }

  function batal() {
    setCalon(null);
    setGalat('');
    setMode(null);
  }

  const terlaluBesar = calon && calon.length > MAKS_PANJANG;

  return (
    <div className="ttd-editor">
      {mode === null && (
        <>
          {nilai ? (
            <div className="ttd-kotak">
              <img className="ttd-gambar" src={nilai} alt="Tanda tangan saat ini" />
            </div>
          ) : (
            <p className="redup">Belum ada tanda tangan.</p>
          )}
          <div className="ttd-aksi">
            <button
              type="button"
              className="tombol sekunder kecil"
              onClick={() => {
                setGalat('');
                setMode('gambar');
              }}
            >
              {nilai ? 'Gambar ulang' : 'Gambar langsung'}
            </button>
            <button
              type="button"
              className="tombol sekunder kecil"
              onClick={() => {
                setGalat('');
                setCalon(null);
                setMode('unggah');
              }}
            >
              Unggah gambar
            </button>
            {nilai && (
              <button type="button" className="tombol sekunder kecil" onClick={() => onUbah(null)}>
                Hapus tanda tangan
              </button>
            )}
          </div>
        </>
      )}

      {mode === 'gambar' && (
        <>
          <canvas
            ref={kanvas}
            width={LEBAR}
            height={TINGGI}
            className="kanvas-ttd"
            onPointerDown={mulai}
            onPointerMove={gerak}
            onPointerUp={akhiri}
            onPointerCancel={akhiri}
          />
          <p className="redup">Gambar dengan jari atau mouse, lalu tekan Pakai tanda tangan ini.</p>
          <div className="ttd-aksi">
            <button type="button" className="tombol kecil" disabled={!adaGoresan} onClick={pakaiGambar}>
              Pakai tanda tangan ini
            </button>
            <button type="button" className="tombol sekunder kecil" onClick={hapusCoretan}>
              Hapus coretan
            </button>
            <button type="button" className="tombol sekunder kecil" onClick={batal}>
              Batal
            </button>
          </div>
        </>
      )}

      {mode === 'unggah' && (
        <>
          <input type="file" accept="image/*" onChange={pilihBerkas} />
          <p className="redup">
            Foto atau pindaian tanda tangan di kertas putih. Gambar diperkecil dan diubah ke PNG otomatis.
          </p>
          {calon && (
            <div className="ttd-kotak">
              <img className="ttd-gambar" src={calon} alt="Pratinjau tanda tangan" />
            </div>
          )}
          {terlaluBesar && (
            <div className="galat">
              Gambar terlalu besar atau rumit. Pakai foto di kertas putih dengan cahaya merata, atau gambar
              langsung.
            </div>
          )}
          <div className="ttd-aksi">
            <button
              type="button"
              className="tombol kecil"
              disabled={!calon || terlaluBesar}
              onClick={pakaiUnggahan}
            >
              Pakai gambar ini
            </button>
            <button type="button" className="tombol sekunder kecil" onClick={batal}>
              Batal
            </button>
          </div>
        </>
      )}

      {galat && <div className="galat">{galat}</div>}
    </div>
  );
}