const MAKS_SISI = 1280;
const MAKS_BYTE = 900 * 1024;

export function stempelWaktu() {
  const t = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jayapura',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(new Date())
    .replace(',', '')
    .replace(/\./g, ':');
  return `${t} WIT`;
}

async function bukaGambar(berkas) {
  if (window.createImageBitmap) {
    try {
      return await createImageBitmap(berkas, { imageOrientation: 'from-image' });
    } catch {
      // lanjut ke cara biasa
    }
  }
  return new Promise((selesai, gagal) => {
    const url = URL.createObjectURL(berkas);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      selesai(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      gagal(new Error('Gambar tidak bisa dibaca'));
    };
    img.src = url;
  });
}

function pasKeLebar(g, teks, lebarMaks, ukuranAwal) {
  let ukuran = ukuranAwal;
  g.font = `bold ${ukuran}px sans-serif`;
  while (g.measureText(teks).width > lebarMaks && ukuran > 9) {
    ukuran -= 1;
    g.font = `bold ${ukuran}px sans-serif`;
  }
}

// Mengecilkan foto, menempel cap (label alat, tanggal, jam WIT), lalu menjadikannya JPEG.
export async function siapkanFoto(berkas, sumber, label) {
  const img = await bukaGambar(berkas);
  const skala = Math.min(1, MAKS_SISI / Math.max(img.width, img.height));
  const w = Math.round(img.width * skala);
  const h = Math.round(img.height * skala);

  const kanvas = document.createElement('canvas');
  kanvas.width = w;
  kanvas.height = h;
  const g = kanvas.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  if (img.close) img.close();

  const tinggiBar = Math.max(46, Math.round(h * 0.09));
  g.fillStyle = 'rgba(0, 0, 0, 0.6)';
  g.fillRect(0, h - tinggiBar, w, tinggiBar);
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';

  const awal = Math.round(tinggiBar * 0.34);
  const baris1 = label || 'SIPERA Elban DEO Sorong';
  const baris2 = `${stempelWaktu()}  |  SIPERA Elban DEO Sorong`;
  pasKeLebar(g, baris1, w - 24, awal);
  g.fillText(baris1, 12, h - tinggiBar * 0.72);
  pasKeLebar(g, baris2, w - 24, awal);
  g.fillText(baris2, 12, h - tinggiBar * 0.28);

  let mutu = 0.8;
  let blob = null;
  do {
    blob = await new Promise((selesai) => kanvas.toBlob(selesai, 'image/jpeg', mutu));
    if (!blob) throw new Error('Gagal memproses foto');
    mutu -= 0.1;
  } while (blob.size > MAKS_BYTE && mutu >= 0.4);
  return blob;
}