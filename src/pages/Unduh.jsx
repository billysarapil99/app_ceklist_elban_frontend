import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const hariIni = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const awalBulan = () => hariIni().slice(0, 8) + '01';

const KETERANGAN = {
  formulir: 'Satu hari satu lembar, siap dicetak di kertas A4, lengkap dengan tanda tangan. Maksimal 31 hari.',
  pdf: 'Formulir seperti kertas dalam bentuk PDF, mudah dibagikan dan dicetak, lengkap dengan tanda tangan. Maksimal 31 hari.',
  csv: 'Satu baris per alat per hari, dengan kolom status persetujuan. Cocok untuk diolah di spreadsheet.',
    foto: 'Satu PDF berisi foto peralatan saja, urut tanggal lalu nomor alat, 8 foto per halaman. Maksimal 31 hari. Foto dihapus otomatis setelah 10 hari.',
};

export default function Unduh() {
  const pindah = useNavigate();
  const [dari, setDari] = useState(awalBulan());
  const [sampai, setSampai] = useState(hariIni());
  const [format, setFormat] = useState('pdf');
  const [status, setStatus] = useState('semua');
  const [pemisah, setPemisah] = useState('koma');
  const [galat, setGalat] = useState('');
  const [memuat, setMemuat] = useState(false);

  async function unduh(e) {
    e.preventDefault();
    setGalat('');
    setMemuat(true);
    try {
      const csv = format === 'csv';
      const alamat = {
        formulir: '/export/formulir',
        pdf: '/export/pdf',
        csv: '/export/csv',
        foto: '/export/foto',
      }[format];
      const ekstensi = format === 'formulir' ? 'xlsx' : format === 'csv' ? 'csv' : 'pdf';
      const namaBerkas =
        format === 'foto'
          ? `foto_peralatan_${dari}_sd_${sampai}.pdf`
          : csv
            ? `ceklist_${dari}_sd_${sampai}.csv`
            : `formulir_ceklist_${dari}_sd_${sampai}.${ekstensi}`;

      const res = await api.get(alamat, {
        params: csv
          ? { dari, sampai, status, pemisah }
          : format === 'foto'
            ? { dari, sampai }
            : { dari, sampai, status },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = namaBerkas;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        pindah('/login');
        return;
      }
      let pesan = 'Tidak bisa terhubung ke server';
      if (err.response?.data instanceof Blob) {
        try {
          pesan = JSON.parse(await err.response.data.text()).pesan || pesan;
        } catch {
          pesan = 'Gagal mengunduh data';
        }
      }
      setGalat(pesan);
    } finally {
      setMemuat(false);
    }
  }

  return (
    <form className="panel" onSubmit={unduh}>
      <h2>Unduh data ceklist</h2>

      <label htmlFor="format">Format file</label>
      <select id="format" value={format} onChange={(e) => setFormat(e.target.value)}>
        <option value="pdf">Formulir PDF (.pdf), siap cetak dan dibagikan</option>
        <option value="formulir">Formulir Excel (.xlsx), seperti kertas</option>
        <option value="csv">Data mentah (.csv)</option>
               <option value="foto">Foto peralatan (.pdf), gambar saja</option>
      </select>
      <p className="redup">{KETERANGAN[format]}</p>

      {format !== 'foto' && (
        <>
          <label htmlFor="status">Status persetujuan</label>
          <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="semua">Semua ceklist</option>
            <option value="disetujui">Hanya yang sudah disetujui</option>
            <option value="menunggu">Hanya yang menunggu persetujuan</option>
          </select>
        </>
      )}

      <div className="baris">
        <div>
          <label htmlFor="dari">Dari tanggal</label>
          <input id="dari" type="date" value={dari} onChange={(e) => setDari(e.target.value)} />
        </div>
        <div>
          <label htmlFor="sampai">Sampai tanggal</label>
          <input id="sampai" type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} />
        </div>
      </div>

      {format === 'csv' && (
        <>
          <label htmlFor="pemisah">Pemisah kolom</label>
          <select id="pemisah" value={pemisah} onChange={(e) => setPemisah(e.target.value)}>
            <option value="koma">Koma ( , )</option>
            <option value="titikkoma">Titik koma ( ; ) untuk Excel Indonesia</option>
          </select>
        </>
      )}

      {galat && <div className="galat">{galat}</div>}

      <div className="tumpuk">
        <button className="tombol" disabled={memuat} aria-busy={memuat}>
          {memuat ? 'Menyiapkan...' : 'Unduh file'}
        </button>
        <button type="button" className="tombol sekunder" onClick={() => pindah('/')}>
          Kembali
        </button>
      </div>
    </form>
  );
}