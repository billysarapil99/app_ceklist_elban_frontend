import Ikon from './Ikon';

export default function Kosong({ ikon = 'riwayat', judul, teks, aksi }) {
  return (
    <div className="kosong">
      <span className="kosong-ikon">
        <Ikon nama={ikon} ukuran={26} />
      </span>
      <h3>{judul}</h3>
      {teks && <p>{teks}</p>}
      {aksi}
    </div>
  );
}