import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import HrTindak from '../components/HrTindak';
import Inventaris from '../components/Inventaris';
import { jam, tanggalPanjang } from '../services/format';

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const NAMA_STATUS = { belum: 'Belum', dikerjakan: 'Dikerjakan', selesai: 'Selesai' };
const JEDA_MS = 30000;

function geserBulan(bulan, selisih) {
  const [t, b] = bulan.split('-').map(Number);
  const d = new Date(t, b - 1 + selisih, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function keBagian(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function jamWit() {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jayapura',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(new Date())
    .replace(/\./g, ':');
}

function Kartu({ judul, angka, ket, warna, onKlik }) {
  const gaya = { margin: 0, borderTop: `4px solid ${warna}` };
  const isi = (
    <>
      <div className="redup" style={{ fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase' }}>
        {judul}
      </div>
      <div style={{ fontSize: 32, fontWeight: 700, lineHeight: 1.2 }}>{angka}</div>
      <div className="redup" style={{ fontSize: 13 }}>
        {ket}
      </div>
    </>
  );
  if (!onKlik) {
    return (
      <div className="panel" style={gaya}>
        {isi}
      </div>
    );
  }
  return (
    <button
      type="button"
      className="panel"
      onClick={onKlik}
      style={{
        ...gaya,
        width: '100%',
        textAlign: 'left',
        font: 'inherit',
        color: 'inherit',
        cursor: 'pointer',
        display: 'block',
      }}
    >
      {isi}
      <div style={{ fontSize: 12, color: '#2563eb', marginTop: 4 }}>Lihat &rsaquo;</div>
    </button>
  );
}

export default function HrDashboard() {
  const pindah = useNavigate();
  const saya = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const pemberi = saya.peran === 'pembimbing';
  const operator = saya.peran === 'operator';

  const [bulan, setBulan] = useState('');
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState('');
  const [otomatis, setOtomatis] = useState(true);
  const [tik, setTik] = useState(0);
  const [diperbarui, setDiperbarui] = useState('');
  const [tglPilih, setTglPilih] = useState('');
  const [rincian, setRincian] = useState(null);
  const [bukaInv, setBukaInv] = useState(false);

  const muat = useCallback(() => {
    setGalat('');
    api
      .get('/hr/dashboard', { params: bulan ? { bulan } : {} })
      .then(({ data: d }) => {
        setData(d);
        setDiperbarui(jamWit());
        if (!bulan) setBulan(d.bulan);
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.clear();
          pindah('/login');
          return;
        }
        setGalat(err.response?.data?.pesan || 'Dashboard tidak bisa dimuat');
      });
  }, [bulan, pindah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  // Pembaruan otomatis
  useEffect(() => {
    if (!otomatis) return undefined;
    const t = setInterval(() => {
      if (document.hidden) return;
      muat();
      setTik((n) => n + 1);
    }, JEDA_MS);
    return () => clearInterval(t);
  }, [otomatis, muat]);

  // Rincian tanggal yang dipilih di kalender
  useEffect(() => {
    if (!tglPilih) return undefined;
    let batal = false;
    api
      .get('/ceklist', { params: { dari: tglPilih, sampai: tglPilih } })
      .then(({ data: d }) => {
        if (!batal) setRincian({ tgl: tglPilih, daftar: d });
      })
      .catch(() => {
        if (!batal) setRincian({ tgl: tglPilih, daftar: [] });
      });
    return () => {
      batal = true;
    };
  }, [tglPilih, tik]);

  function muatUlang() {
    muat();
    setTik((n) => n + 1);
  }

  function gantiBulan(selisih) {
    setTglPilih('');
    setBulan(geserBulan(data.bulan, selisih));
  }

  if (galat && !data) {
    return (
      <div className="panel">
        <div className="galat">{galat}</div>
        <div className="tumpuk">
          <button className="tombol" onClick={muat}>
            Coba lagi
          </button>
        </div>
      </div>
    );
  }
  if (!data) return <p className="redup">Memuat...</p>;

  const [tahun, bln] = data.bulan.split('-').map(Number);
  const jumlahHari = new Date(tahun, bln, 0).getDate();
  const kosongAwal = new Date(tahun, bln - 1, 1).getDay();
  const peta = new Map(data.kalender.map((k) => [k.tanggal, k]));
  const sel = [];
  for (let i = 0; i < kosongAwal; i += 1) sel.push(null);
  for (let h = 1; h <= jumlahHari; h += 1) sel.push(h);

  const c = data.ceklist_hari_ini;
  const progres = c ? 100 : 0;
  const rincianSiap = rincian && rincian.tgl === tglPilih;

  function klikHariIni() {
    if (c) pindah(`/ceklist/${c.id}`);
    else if (operator) pindah('/ceklist/baru');
    else keBagian('hr-hari-ini');
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <h1>Dashboard ceklist harian</h1>
          <p className="redup">Pantau ceklist harian peralatan non keamanan penerbangan.</p>
        </div>
        {operator && !c && (
          <div>
            <button type="button" className="tombol" onClick={() => pindah('/ceklist/baru')}>
              Isi ceklist hari ini
            </button>
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          flexWrap: 'wrap',
          margin: '8px 0',
        }}
      >
        <span className="redup" style={{ fontSize: 13 }}>
          Diperbarui pukul {diperbarui || '-'} WIT
        </span>
        <label className="centang" style={{ margin: 0 }}>
          <input type="checkbox" checked={otomatis} onChange={(e) => setOtomatis(e.target.checked)} />
          Perbarui otomatis tiap 30 detik
        </label>
        <button type="button" className="tombol sekunder kecil" onClick={muatUlang}>
          Muat ulang
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
          gap: 12,
          margin: '12px 0',
        }}
      >
        <Kartu
          judul="Inventaris"
          angka={data.total_alat}
          ket="Total peralatan aktif"
          warna="#2563eb"
          onKlik={() => {
            setBukaInv((b) => !b);
            setTimeout(() => keBagian('hr-inventaris'), 60);
          }}
        />        <Kartu
          judul="Bulan ini"
          angka={data.bulan_ini.tersimpan}
          ket={`Ceklist tersimpan (${data.bulan_ini.disetujui} disetujui, ${data.bulan_ini.menunggu} menunggu)`}
          warna="#16a34a"
          onKlik={() => pindah('/riwayat')}
        />
        <Kartu
          judul="Hari ini"
          angka={c ? 'Sudah' : 'Belum'}
          ket={c ? 'Ceklist hari ini sudah diisi' : 'Ceklist hari ini belum diisi'}
          warna="#d97706"
          onKlik={klikHariIni}
        />
        <Kartu
          judul="Disetujui"
          angka={data.bulan_ini.disetujui}
          ket="Ceklist disetujui bulan ini"
          warna="#7c3aed"
          onKlik={() => pindah('/riwayat?tab=disetujui')}
        />
        <Kartu
          judul="Temuan"
          angka={data.temuan_terbuka}
          ket="Alat tidak normal belum selesai"
          warna="#dc2626"
          onKlik={() => keBagian('hr-tindak')}
        />
        <Kartu
          judul="Progres hari ini"
          angka={`${progres}%`}
          ket={c ? `${c.jumlah_normal} normal, ${c.jumlah_tidak_normal} tidak normal` : 'Belum ada ceklist'}
          warna="#0891b2"
          onKlik={() => keBagian('hr-hari-ini')}
        />
      </div>

      <section id="hr-hari-ini" className="panel">
        <h2>Ceklist hari ini</h2>
        {!c && <p className="redup">Ceklist hari ini belum diisi.</p>}
        {c && (
          <>
            <p>
              Waktu {jam(c.waktu_mulai)} sampai {jam(c.waktu_selesai)}. Pemberi perintah: {c.pemberi_perintah}.
            </p>
            <p>
              <span className={`lencana ${c.status}`}>
                {c.status === 'disetujui' ? 'Disetujui' : 'Menunggu persetujuan'}
              </span>
            </p>
            <div className="tumpuk">
              <button type="button" className="tombol sekunder" onClick={() => pindah(`/ceklist/${c.id}`)}>
                Buka ceklist hari ini
              </button>
            </div>
          </>
        )}

        <h3 style={{ marginTop: 20 }}>Alat tidak normal hari ini</h3>
        {data.tidak_normal_hari_ini.length === 0 && (
          <p className="redup">{c ? 'Semua alat normal.' : 'Belum ada data.'}</p>
        )}
        {data.tidak_normal_hari_ini.map((a) => (
          <div
            key={a.peralatan_id}
            style={{ padding: '8px 0', borderTop: '1px solid rgba(128,128,128,0.25)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <strong>
                {a.no_urut}. {a.nama}
              </strong>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Penanganan: {NAMA_STATUS[a.status_tindak]}</span>
            </div>
            <div className="redup">{a.lokasi}</div>
            {a.keterangan && <div>{a.keterangan}</div>}
          </div>
        ))}
      </section>

              {bukaInv && (
        <Inventaris id="hr-inventaris" judul="Daftar peralatan" alamat="/peralatan" />
      )}
      <div id="hr-tindak">
        <HrTindak bisaUbah={pemberi} onUbah={muatUlang} penyegar={tik} />
      </div>

      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <h2 style={{ margin: 0 }}>
            {NAMA_BULAN[bln - 1]} {tahun}
          </h2>
          <div className="tumpuk" style={{ margin: 0 }}>
            <button
              type="button"
              className="tombol sekunder kecil"
              aria-label="Bulan sebelumnya"
              onClick={() => gantiBulan(-1)}
            >
              &lt;
            </button>
            <button
              type="button"
              className="tombol sekunder kecil"
              aria-label="Bulan berikutnya"
              onClick={() => gantiBulan(1)}
            >
              &gt;
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 4,
            marginTop: 10,
            textAlign: 'center',
          }}
        >
          {NAMA_HARI.map((h) => (
            <div key={h} className="redup" style={{ fontSize: 12 }}>
              {h}
            </div>
          ))}
          {sel.map((h, i) => {
            if (h === null) return <div key={`k${i}`} />;
            const tgl = `${data.bulan}-${String(h).padStart(2, '0')}`;
            const k = peta.get(tgl);
            const latar = !k
              ? 'transparent'
              : k.status === 'disetujui'
                ? 'rgba(22, 163, 74, 0.25)'
                : 'rgba(217, 119, 6, 0.22)';
            const batas =
              tgl === tglPilih
                ? '3px solid #0a2540'
                : k && k.tidak_normal > 0
                  ? '2px solid #dc2626'
                  : tgl === data.hari_ini
                    ? '2px solid #2563eb'
                    : '1px solid rgba(128,128,128,0.35)';
            return (
              <button
                key={tgl}
                type="button"
                onClick={() => setTglPilih(tgl === tglPilih ? '' : tgl)}
                aria-pressed={tgl === tglPilih}
                title={
                  k
                    ? `${k.status === 'disetujui' ? 'Disetujui' : 'Menunggu persetujuan'}, ${k.tidak_normal} alat tidak normal`
                    : 'Belum ada ceklist'
                }
                style={{
                  background: latar,
                  border: batas,
                  borderRadius: 6,
                  padding: '4px 0',
                  minHeight: 46,
                  font: 'inherit',
                  color: 'inherit',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontWeight: 600 }}>{h}</div>
                {k && <div style={{ fontSize: 11 }}>{k.tidak_normal > 0 ? `${k.tidak_normal} !` : 'ok'}</div>}
              </button>
            );
          })}
        </div>

        <p className="redup" style={{ fontSize: 12, marginTop: 10 }}>
          Hijau = ceklist disetujui. Kuning = menunggu persetujuan. Bingkai merah = ada alat tidak normal.
          Bingkai biru = hari ini. Klik tanggal untuk melihat rinciannya.
        </p>

        {tglPilih && (
          <div style={{ marginTop: 12 }}>
            <h3 style={{ margin: '0 0 8px' }}>{tanggalPanjang(tglPilih)}</h3>
            {!rincianSiap && <p className="redup">Memuat...</p>}
            {rincianSiap && rincian.daftar.length === 0 && (
              <p className="redup">Belum ada ceklist pada tanggal ini.</p>
            )}
            {rincianSiap &&
              rincian.daftar.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className={`riwayat-item ${x.status}`}
                  onClick={() => pindah(`/ceklist/${x.id}`)}
                >
                  <span className="riwayat-judul">{tanggalPanjang(x.tanggal)}</span>
                  <span className="riwayat-info">
                    Waktu {jam(x.waktu_mulai)} sampai {jam(x.waktu_selesai)}. Pemberi perintah:{' '}
                    {x.pemberi_perintah}.
                  </span>
                  <span className="riwayat-hitung">
                    <span className="hitung-ok">{x.jumlah_normal} normal</span>
                    <span className={x.jumlah_tidak_normal > 0 ? 'hitung-tidak' : ''}>
                      {x.jumlah_tidak_normal} tidak normal
                    </span>
                  </span>
                  <span>
                    <span className={`lencana ${x.status}`}>
                      {x.status === 'disetujui' ? 'Disetujui' : 'Menunggu persetujuan'}
                    </span>
                  </span>
                </button>
              ))}
          </div>
        )}
      </section>
    </>
  );
}