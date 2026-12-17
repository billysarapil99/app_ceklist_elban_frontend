import { useEffect, useState } from 'react';
import api from '../services/api';

// Daftar peralatan. Isi lewat prop "daftar" atau ambil dari server lewat prop "alamat".
export default function Inventaris({ id, judul, daftar, alamat }) {
  const [diambil, setDiambil] = useState(null);
  const [galat, setGalat] = useState('');
  const [cari, setCari] = useState('');

  useEffect(() => {
    if (!alamat) return undefined;
    let batal = false;
    api
      .get(alamat)
      .then(({ data }) => {
        if (!batal) setDiambil(data);
      })
      .catch(() => {
        if (!batal) setGalat('Daftar peralatan tidak bisa dimuat');
      });
    return () => {
      batal = true;
    };
  }, [alamat]);

  const semua = daftar || diambil;
  const kata = cari.trim().toLowerCase();
  const tampil = (semua || []).filter((p) =>
    `${p.no_urut || ''} ${p.nama} ${p.id_alat || ''} ${p.lokasi || ''}`.toLowerCase().includes(kata)
  );

  return (
    <section id={id} className="panel">
      <h2>{judul}</h2>
      {semua && <p className="redup">{semua.length} peralatan</p>}

      <label htmlFor={`${id}-cari`} className="sr-saja">
        Cari peralatan
      </label>
      <input
        id={`${id}-cari`}
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        placeholder="Cari nama, ID, atau lokasi"
      />

      {galat && <div className="galat">{galat}</div>}
      {!semua && !galat && <p className="redup">Memuat...</p>}
      {semua && tampil.length === 0 && <p className="redup">Tidak ada peralatan yang cocok.</p>}

      <div style={{ marginTop: 8 }}>
        {tampil.map((p) => (
          <div
            key={p.id}
            style={{ padding: '8px 0', borderTop: '1px solid rgba(128,128,128,0.25)' }}
          >
            <strong>
              {p.no_urut ? `${p.no_urut}. ` : ''}
              {p.nama}
            </strong>
            <div className="redup" style={{ fontSize: 14 }}>
              {p.id_alat ? `ID: ${p.id_alat}. ` : ''}
              {p.lokasi ? `Lokasi: ${p.lokasi}` : ''}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}