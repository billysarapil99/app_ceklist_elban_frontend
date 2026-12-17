import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { tanggalPanjang, jam } from '../services/format';
import FkFoto from '../components/FkFoto';

export default function FkDetail() {
  const { id } = useParams();
  const pindah = useNavigate();
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState('');
  const [galatSetuju, setGalatSetuju] = useState('');
  const [pin, setPin] = useState('');
  const [menyetujui, setMenyetujui] = useState(false);
  const [galatUnduh, setGalatUnduh] = useState('');
  const [mengunduh, setMengunduh] = useState(false);

  const muat = useCallback(async () => {
    try {
      const { data: d } = await api.get(`/fk/ceklist/${id}`);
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
      await api.post(`/fk/ceklist/${id}/setujui`, { pin });
      setPin('');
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

  async function unduhPdf() {
    setGalatUnduh('');
    setMengunduh(true);
    try {
      const tgl = String(data.tanggal).slice(0, 10);
      const res = await api.get('/fk/export/pdf', {
        params: { dari: tgl, sampai: tgl, alat_id: data.alat_id },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ceklist_faskampen_${data.alat_nama.replace(/[^A-Za-z0-9]+/g, '_')}_${tgl}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      let pesan = 'Gagal mengunduh PDF';
      if (err.response?.data instanceof Blob) {
        try {
          pesan = JSON.parse(await err.response.data.text()).pesan || pesan;
        } catch {
          // pakai pesan bawaan
        }
      }
      setGalatUnduh(pesan);
    } finally {
      setMengunduh(false);
    }
  }

  if (galat && !data) {
    return (
      <div className="panel">
        <div className="galat">{galat}</div>
        <div className="tumpuk">
          <button className="tombol sekunder" onClick={() => pindah('/fk')}>
            Kembali ke riwayat
          </button>
        </div>
      </div>
    );
  }
  if (!data) return <p className="redup">Memuat...</p>;

  const disetujui = data.status === 'disetujui';
  const bisaTambahFoto = pengguna.peran === 'operator' && !disetujui;
  const bisaHapusFoto = bisaTambahFoto || pengguna.peran === 'admin';

  return (
    <>
      <button className="tombol sekunder kecil" onClick={() => pindah('/fk')}>
        Kembali ke riwayat
      </button>

      <h1 style={{ marginTop: 16 }}>{data.alat_nama}</h1>
      <p className="redup">{data.jenis_nama}</p>
      <span className={`lencana ${data.status}`}>
        {disetujui ? 'Disetujui' : 'Menunggu persetujuan'}
      </span>

      <section className="panel">
        <p>
          <strong>Tanggal:</strong> {tanggalPanjang(data.tanggal)}
        </p>
        <p>
          <strong>ID peralatan:</strong> {data.id_alat}
        </p>
        <p>
          <strong>Lokasi penempatan:</strong> {data.lokasi || '-'}
        </p>
        <p>
          <strong>Waktu:</strong> {jam(data.waktu_mulai)} sampai {jam(data.waktu_selesai)}
        </p>
        <p>
          <strong>Petugas pelaksana:</strong> {data.petugas_nama}
        </p>
        <p>
          <strong>Pemberi perintah kerja:</strong> {data.pemberi_perintah}
        </p>
        <p>
          <strong>Peralatan dalam kondisi normal:</strong>{' '}
          <span className={data.normal ? 'hitung-ok' : 'hitung-tidak'}>
            {data.normal ? 'Ya' : 'Tidak'}
          </span>
        </p>
        {data.catatan && (
          <p>
            <strong>Catatan:</strong> {data.catatan}
          </p>
        )}
        <p className="redup">Dicatat oleh {data.dibuat_oleh_nama}</p>
        <div className="tumpuk">
          <button type="button" className="tombol sekunder" disabled={mengunduh} onClick={unduhPdf}>
            {mengunduh ? 'Menyiapkan PDF...' : 'Unduh PDF lembar ini'}
          </button>
        </div>
        {galatUnduh && <div className="galat">{galatUnduh}</div>}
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
        ) : data.bisa_disetujui && !data.ada_pin ? (
          <>
            <p>
              Anda belum membuat PIN persetujuan. Buat PIN 6 angka dulu, lalu kembali ke halaman ini
              untuk menyetujui.
            </p>
            <div className="tumpuk">
              <Link to="/akun/pin" className="tombol">
                Buat PIN persetujuan
              </Link>
            </div>
          </>
        ) : data.bisa_disetujui ? (
          <form onSubmit={setujui}>
            <p>
              Periksa isi ceklist di bawah. Kalau sudah sesuai, masukkan PIN persetujuan Anda untuk
              menyetujui. Tanda tangan Anda akan dibubuhkan otomatis.
            </p>
            <label htmlFor="fk-pin-setuju">PIN persetujuan (6 angka)</label>
            <input
              id="fk-pin-setuju"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
            {galatSetuju && <div className="galat">{galatSetuju}</div>}
            <div className="tumpuk">
              <button className="tombol" disabled={menyetujui || pin.length !== 6}>
                {menyetujui ? 'Menyetujui...' : 'Setujui ceklist ini'}
              </button>
              <Link to="/tanda-tangan" className="tombol sekunder">
                Atur tanda tangan saya
              </Link>
              <Link to="/akun/pin" className="tombol sekunder">
                Ganti PIN
              </Link>
            </div>
          </form>
        ) : (
          <p>Menunggu persetujuan dari {data.pemberi_perintah}.</p>
        )}
      </section>

      <FkFoto
        ceklistId={data.id}
        label={data.alat_nama}
        bisaTambah={bisaTambahFoto}
        bisaHapus={bisaHapusFoto}
      />

      <h3>Kegiatan yang dilaksanakan</h3>
      <section className="panel">
        {data.kegiatan.map((k) => {
          const geser = (Number(k.tingkat) || 0) * 16;
          if (k.judul) {
            return (
              <p key={k.kegiatan_id} style={{ marginLeft: geser, marginBottom: 4 }}>
                <strong>{k.nama}</strong>
              </p>
            );
          }
          return (
            <div
              key={k.kegiatan_id}
              style={{
                marginLeft: geser,
                padding: '6px 0',
                borderTop: '1px solid rgba(128,128,128,0.25)',
              }}
            >
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span
                  aria-label={
                    k.hasil === 'ya' ? 'Dicentang' : k.hasil === 'tidak_dipakai' ? 'Tidak dipakai' : 'Kosong'
                  }
                  style={{ minWidth: 22, fontWeight: 700 }}
                >
                  {k.hasil === 'ya' ? '✓' : k.hasil === 'tidak_dipakai' ? '-' : '○'}
                </span>
                <span>{k.nama}</span>
              </div>
              {k.keterangan && (
                <div className="redup" style={{ marginLeft: 32 }}>
                  Keterangan: {k.keterangan}
                </div>
              )}
            </div>
          );
        })}
        <p className="redup" style={{ marginTop: 12 }}>
          ✓ = dilaksanakan. - = peralatan tidak dipakai. ○ = tidak diisi.
        </p>
      </section>
    </>
  );
}