import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import Rangka from '../components/Rangka';
import Kosong from '../components/Kosong';
import { tanggalPanjang, jam } from '../services/format';

export default function Riwayat() {
  const pindah = useNavigate();
  const [params, setParams] = useSearchParams();
  const saya = JSON.parse(localStorage.getItem('pengguna') || '{}');
  const pemberi = saya.peran === 'pembimbing';
  const bolehIsi = saya.peran === 'operator';

  const tab = params.get('tab') || 'semua';
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [data, setData] = useState([]);
  const [ringkasan, setRingkasan] = useState({ menunggu: 0, disetujui: 0, menunggu_saya: 0 });
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [percobaan, setPercobaan] = useState(0);

  function sesiHabis(err) {
    if (err.response?.status === 401) {
      localStorage.clear();
      pindah('/login');
      return true;
    }
    return false;
  }

  useEffect(() => {
    api
      .get('/ceklist-ringkasan')
      .then(({ data: r }) => setRingkasan(r))
      .catch((err) => sesiHabis(err));
  }, [percobaan]);

  useEffect(() => {
    const query = {};
    if (tab === 'menunggu' || tab === 'disetujui') query.status = tab;
    if (tab === 'saya') {
      query.status = 'menunggu';
      query.pemberi_id = saya.id;
    }
    if (dari) query.dari = dari;
    if (sampai) query.sampai = sampai;

    setMemuat(true);
    setGalat('');
    api
      .get('/ceklist', { params: query })
      .then(({ data: d }) => setData(d))
      .catch((err) => {
        if (!sesiHabis(err)) setGalat(err.response?.data?.pesan || 'Riwayat tidak bisa dimuat.');
      })
      .finally(() => setMemuat(false));
  }, [tab, dari, sampai, percobaan]);

  const tabs = [
    ...(pemberi ? [{ id: 'saya', teks: 'Untuk saya', n: ringkasan.menunggu_saya }] : []),
    { id: 'semua', teks: 'Semua', n: ringkasan.menunggu + ringkasan.disetujui },
    { id: 'menunggu', teks: 'Menunggu', n: ringkasan.menunggu },
    { id: 'disetujui', teks: 'Disetujui', n: ringkasan.disetujui },
  ];

  const adaPenyaring = tab !== 'semua' || dari || sampai;

  function resetPenyaring() {
    setParams({});
    setDari('');
    setSampai('');
  }

  return (
    <>
      <h1>Riwayat ceklist</h1>
      <p className="redup">Pilih salah satu untuk melihat isi lengkapnya.</p>

      <div className="tab-baris" role="group" aria-label="Penyaring status">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className="tab"
            aria-pressed={tab === t.id}
            onClick={() => setParams(t.id === 'semua' ? {} : { tab: t.id })}
          >
            {t.teks}
            <span>({t.n})</span>
          </button>
        ))}
      </div>

      <div className="baris" style={{ marginTop: 8 }}>
        <div>
          <label htmlFor="dari">Dari tanggal</label>
          <input id="dari" type="date" value={dari} onChange={(e) => setDari(e.target.value)} />
        </div>
        <div>
          <label htmlFor="sampai">Sampai tanggal</label>
          <input id="sampai" type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} />
        </div>
      </div>

      {galat && (
        <div className="galat">
          {galat}
          <div>
            <button type="button" className="tombol sekunder kecil" onClick={() => setPercobaan((n) => n + 1)}>
              Coba lagi
            </button>
          </div>
        </div>
      )}

      {memuat && <Rangka jumlah={4} />}

      {!memuat && !galat && data.length === 0 && (
        <Kosong
          judul={adaPenyaring ? 'Tidak ada ceklist pada pilihan ini' : 'Belum ada ceklist'}
          teks={
            adaPenyaring
              ? 'Ubah status atau rentang tanggal, atau tampilkan semuanya.'
              : 'Ceklist yang sudah diisi akan muncul di sini.'
          }
          aksi={
            adaPenyaring ? (
              <button type="button" className="tombol sekunder" onClick={resetPenyaring}>
                Tampilkan semua
              </button>
            ) : bolehIsi ? (
              <button type="button" className="tombol" onClick={() => pindah('/ceklist/baru')}>
                Isi ceklist
              </button>
            ) : null
          }
        />
      )}

      {!memuat &&
        data.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`riwayat-item ${c.status}`}
            onClick={() => pindah(`/ceklist/${c.id}`)}
          >
            <span className="riwayat-judul">{tanggalPanjang(c.tanggal)}</span>
            <span className="riwayat-info">
              Waktu {jam(c.waktu_mulai)} sampai {jam(c.waktu_selesai)}. Pemberi perintah: {c.pemberi_perintah}.
            </span>
            <span className="riwayat-hitung">
              <span className="hitung-ok">{c.jumlah_normal} normal</span>
              <span className={c.jumlah_tidak_normal > 0 ? 'hitung-tidak' : ''}>
                {c.jumlah_tidak_normal} tidak normal
              </span>
            </span>
            <span>
              <span className={`lencana ${c.status}`}>
                {c.status === 'disetujui' ? 'Disetujui' : 'Menunggu persetujuan'}
              </span>
              {c.status === 'disetujui' && c.disetujui_pada_teks && (
                <span className="riwayat-info"> {c.disetujui_pada_teks}</span>
              )}
            </span>
          </button>
        ))}

      <div className="tumpuk">
        <button type="button" className="tombol sekunder" onClick={() => pindah('/')}>
          Kembali
        </button>
      </div>
    </>
  );
}