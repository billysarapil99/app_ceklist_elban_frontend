import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { tanggalPanjang } from '../services/format';

const NAMA_STATUS = { belum: 'Belum', dikerjakan: 'Dikerjakan', selesai: 'Selesai' };
const WARNA = {
  belum: 'rgba(220, 38, 38, 0.15)',
  dikerjakan: 'rgba(217, 119, 6, 0.18)',
  selesai: 'rgba(22, 163, 74, 0.18)',
};

function Temuan({ t, bisaUbah, onSimpan }) {
  const kunci = `${t.ceklist_id}-${t.peralatan_id}`;
  const [buka, setBuka] = useState(false);
  const [status, setStatus] = useState(t.status_tindak);
  const [catatan, setCatatan] = useState(t.catatan_tindak || '');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [riwayat, setRiwayat] = useState(null);

  async function simpan(e) {
    e.preventDefault();
    setGalat('');
    if (status === 'selesai' && !catatan.trim()) {
      setGalat('Catatan penanganan wajib diisi saat status Selesai.');
      return;
    }
    setSibuk(true);
    try {
      await api.put(`/hr/temuan/${t.ceklist_id}/${t.peralatan_id}`, { status, catatan });
      setBuka(false);
      setRiwayat(null);
      onSimpan();
    } catch (err) {
      setGalat(err.response?.data?.pesan || 'Tidak bisa terhubung ke server');
    } finally {
      setSibuk(false);
    }
  }

  async function lihatRiwayat() {
    if (riwayat) {
      setRiwayat(null);
      return;
    }
    try {
      const { data } = await api.get(`/hr/temuan/${t.ceklist_id}/${t.peralatan_id}/riwayat`);
      setRiwayat(data);
    } catch {
      setRiwayat([]);
    }
  }

  return (
    <article className="panel" style={{ margin: '8px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <strong>
          {t.no_urut}. {t.alat_nama}
        </strong>
        <span
          style={{
            background: WARNA[t.status_tindak],
            padding: '2px 10px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {NAMA_STATUS[t.status_tindak]}
        </span>
      </div>
      <div className="redup">
        {tanggalPanjang(t.tanggal)}. {t.lokasi}
      </div>
      {t.catatan && (
        <p>
          <strong>Temuan:</strong> {t.catatan}
        </p>
      )}
      {t.catatan_tindak && (
        <p>
          <strong>Penanganan:</strong> {t.catatan_tindak}
        </p>
      )}
      {t.status_tindak === 'selesai' && t.selesai_pada_teks && (
        <div className="redup">Selesai pada {t.selesai_pada_teks}</div>
      )}

      <div className="tumpuk">
        <Link to={`/ceklist/${t.ceklist_id}`} className="tombol sekunder kecil">
          Buka ceklist
        </Link>
        <button type="button" className="tombol sekunder kecil" onClick={lihatRiwayat}>
          {riwayat ? 'Tutup riwayat' : 'Riwayat'}
        </button>
        {bisaUbah && !buka && (
          <button type="button" className="tombol kecil" onClick={() => setBuka(true)}>
            Ubah status
          </button>
        )}
      </div>

      {buka && (
        <form onSubmit={simpan}>
          <label htmlFor={`hst-${kunci}`}>Status penanganan</label>
          <select id={`hst-${kunci}`} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="belum">Belum</option>
            <option value="dikerjakan">Dikerjakan</option>
            <option value="selesai">Selesai</option>
          </select>
          <label htmlFor={`hct-${kunci}`}>
            Catatan penanganan {status === 'selesai' ? '(wajib)' : '(boleh dikosongkan)'}
          </label>
          <textarea
            id={`hct-${kunci}`}
            rows="3"
            maxLength={1000}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
          />
          {galat && <div className="galat">{galat}</div>}
          <div className="tumpuk">
            <button className="tombol" disabled={sibuk}>
              {sibuk ? 'Menyimpan...' : 'Simpan'}
            </button>
            <button type="button" className="tombol sekunder" disabled={sibuk} onClick={() => setBuka(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      {riwayat && (
        <div style={{ marginTop: 8 }}>
          {riwayat.length === 0 && <p className="redup">Belum ada perubahan status.</p>}
          {riwayat.map((r) => (
            <div key={r.id} className="redup" style={{ fontSize: 13, marginBottom: 4 }}>
              {r.dibuat_pada_teks}: {NAMA_STATUS[r.status]} oleh {r.oleh_nama || '-'}
              {r.catatan ? `. ${r.catatan}` : ''}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function HrTindak({ bisaUbah, onUbah, penyegar }) {
  const pindah = useNavigate();
  const [filter, setFilter] = useState('terbuka');
  const [data, setData] = useState([]);
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(true);

  const muat = useCallback((senyap) => {
    if (senyap !== true) setMemuat(true);
    setGalat('');
    api
      .get('/hr/temuan', { params: filter === 'semua' ? {} : { status: filter } })
      .then(({ data: d }) => setData(d))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.clear();
          pindah('/login');
          return;
        }
        setGalat(err.response?.data?.pesan || 'Daftar temuan tidak bisa dimuat');
      })
      .finally(() => setMemuat(false));
    }, [filter, pindah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);
  //if
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (penyegar) muat(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [penyegar]);

  function setelahSimpan() {
    muat();
    if (onUbah) onUbah();
  }

  return (
    <section className="panel">
      <h2>Ringkasan tindak lanjut</h2>
      <p className="redup">
        Setiap alat yang kondisinya Tidak normal menjadi satu temuan. Pantau sampai selesai.
      </p>
      <label htmlFor="hr-filter-temuan">Tampilkan</label>
      <select id="hr-filter-temuan" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="terbuka">Yang belum selesai</option>
        <option value="belum">Belum ditangani</option>
        <option value="dikerjakan">Sedang dikerjakan</option>
        <option value="selesai">Sudah selesai</option>
        <option value="semua">Semua</option>
      </select>

      {galat && <div className="galat">{galat}</div>}
      {memuat && <p className="redup">Memuat...</p>}
      {!memuat && !galat && data.length === 0 && (
        <p className="redup">Belum ada tindak lanjut yang berjalan atau selesai.</p>
      )}
      {!memuat &&
        data.map((t) => (
          <Temuan
            key={`${t.ceklist_id}-${t.peralatan_id}`}
            t={t}
            bisaUbah={bisaUbah}
            onSimpan={setelahSimpan}
          />
        ))}
    </section>
  );
}