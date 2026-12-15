export default function Rangka({ jumlah = 3, gelap = false }) {
  return (
    <div className={`rangka ${gelap ? 'gelap' : ''}`} role="status">
      <span className="sr-saja">Memuat...</span>
      {Array.from({ length: jumlah }, (_, i) => (
        <div key={i} className="rangka-baris" aria-hidden="true">
          <span className="rangka-batang pendek" />
          <span className="rangka-batang panjang" />
        </div>
      ))}
    </div>
  );
}