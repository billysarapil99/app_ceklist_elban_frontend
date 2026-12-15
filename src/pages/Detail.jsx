import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { tanggalPanjang, jam } from '../services/format';

export default function Detail() {
  const { id } = useParams();
  const pindah = useNavigate();
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState('');
  const [galatSetuju, setGalatSetuju] = useState('');
  const [password, setPassword] = useState('');
  const [menyetujui, setMenyetujui] = useState(false);
  const [hanyaTidak, setHanyaTidak] = useState(false);

  const muat = useCallback(async () => {
    try {
      const { data: d } = await api.get(`/ceklist/${id}`);
      setData(d);
      setGalat('');
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        pindah('/login');
        return;
      }
      setGalat(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    }
  }, [id]);

    useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function setujui(e) {
    e.preventDefault();
    setGalatSetuju('');
    setMenyetujui(true);
    try {
      await api.post(`/ceklist/${id}/setujui`, { password });
      setPassword('');
      await muat();
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        pindah('/login');
        return;
      }
      setGalatSetuju(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setMenyetujui(false);
    }
  }

  if (galat && !data) {
    return (
      <div className="panel">
        <div className="galat">{galat}</div>
        <div className="tumpuk">
          <button className="tombol sekunder" onClick={() => pindah('/riwayat')}>
            Kembali ke riwayat
          </button>
        </div>
      </div>
    );
  }
  if (!data) return <p className="redup">Memuat...</p>;

  const disetujui = data.status === 'disetujui';
  const jumlahNormal = data.detail.filter((d) => d.kondisi === 'normal').length;
  const jumlahTidak = data.detail.length - jumlahNormal;
  const tampil = hanyaTidak ? data.detail.filter((d) => d.kondisi === 'tidak_normal') : data.detail;

  return (
    <>
      <button className="tombol sekunder kecil" onClick={() => pindah('/riwayat')}>
        Kembali ke riwayat
      </button>

      <h1 style={{ marginTop: 16 }}>{tanggalPanjang(data.tanggal)}</h1>
      <span className={`lencana ${data.status}`}>
        {disetujui ? 'Disetujui' : 'Menunggu persetujuan'}
      </span>

      <section className="panel">
        <p>
          <strong>Waktu:</strong> {jam(data.waktu_mulai)} sampai {jam(data.waktu_selesai)}
        </p>
        <p>
          <strong>Petugas pelaksana:</strong> {data.petugas.map((p) => p.nama).join(', ')}
        </p>
        <p>
          <strong>Pemberi perintah kerja:</strong> {data.pemberi_perintah}
        </p>
        <p className="redup">Dicatat oleh {data.dibuat_oleh_nama}</p>
        <div className="riwayat-hitung">
          <span className="hitung-ok">{jumlahNormal} normal</span>
          <span className={jumlahTidak > 0 ? 'hitung-tidak' : ''}>{jumlahTidak} tidak normal</span>
        </div>
      </section>

      <section className={`persetujuan ${disetujui ? 'disetujui' : ''}`}>
        <h2>Persetujuan</h2>
        {disetujui ? (
          <>
            <p>Disetujui secara digital oleh pemberi perintah kerja pada {data.disetujui_pada_teks}.</p>
            {data.tanda_tangan && (
              <div className="ttd-kotak">
                <img
                  className="ttd-gambar"
                  src={data.tanda_tangan}
                  alt={`Tanda tangan ${data.pemberi_perintah}`}
                />
                <div className="ttd-nama">{data.pemberi_perintah}</div>
              </div>
            )}
          </>
        ) : data.bisa_disetujui ? (
          <form onSubmit={setujui}>
            <p>
              Periksa isi ceklist di bawah. Kalau sudah sesuai, masukkan kata sandi Anda untuk menyetujui.
              Tanda tangan Anda akan dibubuhkan otomatis.
            </p>
            <label htmlFor="kata-sandi">Kata sandi Anda</label>
            <input
              id="kata-sandi"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {galatSetuju && <div className="galat">{galatSetuju}</div>}
            <div className="tumpuk">
              <button className="tombol" disabled={menyetujui || !password}>
                {menyetujui ? 'Menyetujui...' : 'Setujui ceklist ini'}
              </button>
              <Link to="/tanda-tangan" className="tombol sekunder">
                Atur tanda tangan saya
              </Link>
            </div>
          </form>
        ) : (
          <p>Menunggu persetujuan dari {data.pemberi_perintah}.</p>
        )}
      </section>

      <h3>Daftar peralatan ({data.detail.length})</h3>
      <label className="centang">
        <input type="checkbox" checked={hanyaTidak} onChange={(e) => setHanyaTidak(e.target.checked)} />
        Tampilkan hanya yang tidak normal
      </label>

      {tampil.map((d) => {
        const normal = d.kondisi === 'normal';
        return (
          <article key={d.peralatan_id} className={`baca ${normal ? 'ok' : 'bermasalah'}`}>
            <div className="alat-no">{d.no_urut}</div>
            <div>
              <div className="alat-nama">{d.nama}</div>
              <div className="alat-lokasi">{d.lokasi}</div>
            </div>
            <div className={`kondisi ${normal ? 'ok' : 'tidak'}`}>{normal ? 'Normal' : 'Tidak normal'}</div>
            {d.keterangan && <div className="baca-ket">{d.keterangan}</div>}
          </article>
        );
      })}
      {tampil.length === 0 && <p className="redup">Tidak ada alat yang tidak normal.</p>}
    </>
  );
}