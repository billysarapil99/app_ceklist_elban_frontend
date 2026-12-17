import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import FkTindak from '../components/FkTindak';
import Inventaris from '../components/Inventaris';
import { tanggalPanjang } from '../services/format';

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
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

export default function FkDashboard() {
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
      .get('/fk/dashboard', { params: bulan ? { bulan } : {} })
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
      .get('/fk/ceklist', { params: { dari: tglPilih, sampai: tglPilih } })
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

  const rincianSiap = rincian && rincian.tgl === tglPilih;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <h1>Dashboard Faskampen</h1>
          <p className="redup">Pantau ceklist pemeliharaan pencegahan harian.</p>
        </div>
        {operator && (
          <div>
            <button type="button" className="tombol" onClick={() => pindah('/fk/baru')}>
              Mulai pemeriksaan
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
          ket="Total peralatan Faskampen"
          warna="#2563eb"
          onKlik={() => {
            setBukaInv((b) => !b);
            setTimeout(() => keBagian('fk-inventaris'), 60);
          }}
        />
        <Kartu
          judul="Bulan ini"
          angka={data.bulan_ini.tersimpan}
          ket={`Ceklist tersimpan (${data.bulan_ini.disetujui} disetujui, ${data.bulan_ini.menunggu} menunggu)`}
          warna="#16a34a"
          onKlik={() => pindah('/fk')}
        />
        <Kartu
          judul="Hari ini"
          angka={data.belum_hari_ini}
          ket="Peralatan belum diperiksa"
          warna="#d97706"
          onKlik={() => keBagian('fk-status')}
        />
        <Kartu
          judul="Disetujui"
          angka={data.bulan_ini.disetujui}
          ket="Ceklist disetujui bulan ini"
          warna="#7c3aed"
          onKlik={() => pindah('/fk?tab=disetujui')}
        />
        <Kartu
          judul="Temuan"
          angka={data.temuan_terbuka}
          ket="Temuan tidak normal belum selesai"
          warna="#dc2626"
          onKlik={() => keBagian('fk-tindak')}
        />
        <Kartu
          judul="Progres hari ini"
          angka={`${data.progres_persen}%`}
          ket={`${data.sudah_hari_ini} dari ${data.total_alat} peralatan sudah diperiksa`}
          warna="#0891b2"
          onKlik={() => keBagian('fk-status')}
        />
      </div>

            {bukaInv && (
        <Inventaris
          id="fk-inventaris"
          judul="Daftar peralatan Faskampen"
          daftar={data.alat_hari_ini.map((a) => ({
            id: a.alat_id,
            nama: a.nama,
            id_alat: a.id_alat,
            lokasi: a.lokasi,
          }))}
        />
      )}
      <div id="fk-tindak">
        <FkTindak bisaUbah={pemberi} onUbah={muatUlang} penyegar={tik} />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 12,
          alignItems: 'start',
        }}
      >
        <section className="panel" style={{ margin: 0 }}>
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
              const penuh = k && k.jumlah >= data.total_alat;
              const latar = !k
                ? 'transparent'
                : penuh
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
                      ? `${k.jumlah} dari ${data.total_alat} alat, ${k.tidak_normal} tidak normal`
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
                  {k && (
                    <div style={{ fontSize: 11 }}>
                      {k.jumlah}/{data.total_alat}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <p className="redup" style={{ fontSize: 12, marginTop: 10 }}>
            Hijau = semua alat diceklist. Kuning = sebagian. Bingkai merah = ada alat tidak normal. Bingkai
            biru = hari ini. Klik tanggal untuk melihat rinciannya.
          </p>

          {tglPilih && (
            <div style={{ marginTop: 12 }}>
              <h3 style={{ margin: '0 0 8px' }}>{tanggalPanjang(tglPilih)}</h3>
              {!rincianSiap && <p className="redup">Memuat...</p>}
              {rincianSiap && rincian.daftar.length === 0 && (
                <p className="redup">Belum ada ceklist pada tanggal ini.</p>
              )}
              {rincianSiap &&
                rincian.daftar.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`riwayat-item ${c.status}`}
                    onClick={() => pindah(`/fk/${c.id}`)}
                  >
                    <span className="riwayat-judul">{c.alat_nama}</span>
                    <span className="riwayat-info">Petugas: {c.petugas_nama}.</span>
                    <span>
                      <span className={`lencana ${c.status}`}>
                        {c.status === 'disetujui' ? 'Disetujui' : 'Menunggu persetujuan'}
                      </span>{' '}
                      {c.normal ? (
                        <span className="hitung-ok">Normal</span>
                      ) : (
                        <span className="hitung-tidak">Tidak normal</span>
                      )}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </section>

        <section id="fk-status" className="panel" style={{ margin: 0 }}>
          <h2>Status hari ini</h2>
          {data.alat_hari_ini.map((a) => {
            const sudah = Boolean(a.ceklist_id);
            const teks = !sudah ? 'Belum' : a.normal ? 'Normal' : 'Tidak normal';
            const warna = !sudah
              ? 'rgba(217, 119, 6, 0.2)'
              : a.normal
                ? 'rgba(22, 163, 74, 0.2)'
                : 'rgba(220, 38, 38, 0.2)';
            return (
              <button
                key={a.alat_id}
                type="button"
                className="riwayat-item"
                disabled={!sudah}
                onClick={() => sudah && pindah(`/fk/${a.ceklist_id}`)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  cursor: sudah ? 'pointer' : 'default',
                }}
              >
                <span>{a.nama}</span>
                <span
                  style={{
                    background: warna,
                    padding: '2px 10px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {teks}
                </span>
              </button>
            );
          })}
        </section>
      </div>
    </>
  );
}