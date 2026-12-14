import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const batasKosong = () => ({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

export default function TandaTangan() {
  const pindah = useNavigate();
  const kanvas = useRef(null);
  const sedangMenggambar = useRef(false);
  const batas = useRef(batasKosong());
  const [adaGoresan, setAdaGoresan] = useState(false);
  const [tersimpan, setTersimpan] = useState(null);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    const c = kanvas.current.getContext('2d');
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = '#111827';

    api
      .get('/tanda-tangan/saya')
      .then(({ data }) => setTersimpan(data.gambar))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.clear();
          pindah('/login');
          return;
        }
        setGalat(err.response?.data?.pesan || 'Gagal memuat tanda tangan');
      });
  }, []);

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
    sedangMenggambar.current = true;
    const c = k.getContext('2d');
    c.beginPath();
    c.moveTo(t.x, t.y);
    tandai(t);
  }

  function gerak(e) {
    if (!sedangMenggambar.current) return;
    const t = titik(e);
    const c = kanvas.current.getContext('2d');
    c.lineTo(t.x, t.y);
    c.stroke();
    tandai(t);
    setAdaGoresan(true);
  }

  function akhiri() {
    sedangMenggambar.current = false;
  }

  function hapus() {
    const k = kanvas.current;
    k.getContext('2d').clearRect(0, 0, k.width, k.height);
    batas.current = batasKosong();
    setAdaGoresan(false);
  }

  async function simpan() {
    setGalat('');
    setPesan('');
    setMenyimpan(true);
    try {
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
      const gambar = hasil.toDataURL('image/png');

      await api.put('/tanda-tangan/saya', { gambar });
      setTersimpan(gambar);
      hapus();
      setPesan('Tanda tangan tersimpan. Mulai sekarang dibubuhkan otomatis saat Anda menyetujui ceklist.');
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        pindah('/login');
        return;
      }
      setGalat(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <>
      <h1>Tanda tangan saya</h1>
      <p className="redup">
        Gambar tanda tangan Anda satu kali. Tanda tangan ini dibubuhkan otomatis pada ceklist yang Anda setujui.
      </p>

      <section className="panel">
        <label>Gambar di kotak ini dengan jari atau mouse</label>
        <canvas
          ref={kanvas}
          width="700"
          height="260"
          className="kanvas-ttd"
          onPointerDown={mulai}
          onPointerMove={gerak}
          onPointerUp={akhiri}
          onPointerCancel={akhiri}
        />
        {galat && <div className="galat">{galat}</div>}
        {pesan && <div className="sukses">{pesan}</div>}
        <div className="tumpuk">
          <button type="button" className="tombol" disabled={!adaGoresan || menyimpan} onClick={simpan}>
            {menyimpan ? 'Menyimpan...' : 'Simpan tanda tangan'}
          </button>
          <button type="button" className="tombol sekunder" onClick={hapus}>
            Hapus gambar
          </button>
          <button type="button" className="tombol sekunder" onClick={() => pindah('/')}>
            Kembali
          </button>
        </div>
      </section>

      {tersimpan && (
        <section className="panel">
          <h2>Tanda tangan tersimpan</h2>
          <div className="ttd-kotak">
            <img className="ttd-gambar" src={tersimpan} alt="Tanda tangan tersimpan" />
          </div>
          <p className="redup">
            Menyimpan yang baru menggantikan yang ini. Ceklist yang sudah disetujui tidak berubah.
          </p>
        </section>
      )}
    </>
  );
}