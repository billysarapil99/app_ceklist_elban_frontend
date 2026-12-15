const BENTUK = {
  beranda: (
    <>
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10.5V20h13v-9.5" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  ceklist: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4h6v3H9z" />
      <path d="m9 13.5 2 2 4-4" />
    </>
  ),
  riwayat: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  unduh: (
    <>
      <path d="M12 4v11" />
      <path d="m7.5 11 4.5 4.5 4.5-4.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  ttd: (
    <>
      <path d="M16 4l4 4L8 20H4v-4z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  keluar: (
    <>
      <path d="M10 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h4" />
      <path d="m15 8 4 4-4 4" />
      <path d="M19 12H9.5" />
    </>
  ),
  panah: (
    <>
      <path d="m9 5 7 7-7 7" />
    </>
  ),
  centang: (
    <>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </>
  ),
  pengguna: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19c.4-3.2 2.8-5 5.5-5s5.1 1.8 5.5 5" />
      <path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8" />
      <path d="M17 14.3c2 .5 3.2 2 3.5 4.7" />
    </>
  ),
};

export default function Ikon({ nama, ukuran = 20 }) {
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {BENTUK[nama]}
    </svg>
  );
}