export function tanggalPanjang(t) {
  if (!t) return '';
  const [y, m, d] = String(t).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const jam = (j) => (j ? String(j).slice(0, 5) : '--:--');