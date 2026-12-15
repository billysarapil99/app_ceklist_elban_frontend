import { useSearchParams } from 'react-router-dom';
import KelolaPetugas from './KelolaPetugas';
import KelolaPemberi from './KelolaPemberi';
import KelolaPeralatan from './KelolaPeralatan';

export default function Kelola() {
  const [params, setParams] = useSearchParams();
  const t = params.get('tab');
  const tab = t === 'pemberi' || t === 'peralatan' ? t : 'petugas';

  return (
    <>
      <h1>Kelola data</h1>
      <p className="redup">
        Daftar petugas pelaksana, pemberi perintah kerja, dan peralatan yang dicek.
      </p>

      <div className="tab-baris" role="group" aria-label="Jenis data">
        <button
          type="button"
          className="tab"
          aria-pressed={tab === 'petugas'}
          onClick={() => setParams({ tab: 'petugas' })}
        >
          Petugas pelaksana
        </button>
        <button
          type="button"
          className="tab"
          aria-pressed={tab === 'pemberi'}
          onClick={() => setParams({ tab: 'pemberi' })}
        >
          Pemberi perintah kerja
        </button>
        <button
          type="button"
          className="tab"
          aria-pressed={tab === 'peralatan'}
          onClick={() => setParams({ tab: 'peralatan' })}
        >
          Peralatan
        </button>
      </div>

      {tab === 'petugas' && <KelolaPetugas />}
      {tab === 'pemberi' && <KelolaPemberi />}
      {tab === 'peralatan' && <KelolaPeralatan />}
    </>
  );
}