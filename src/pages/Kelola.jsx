import { useSearchParams } from 'react-router-dom';
import KelolaPetugas from './KelolaPetugas';
import KelolaPemberi from './KelolaPemberi';
import KelolaPeralatan from './KelolaPeralatan';
import KelolaFkPeralatan from './KelolaFkPeralatan';
import KelolaOperator from './KelolaOperator';

export default function Kelola() {
  const [params, setParams] = useSearchParams();
  const t = params.get('tab');
  const tab = ['pemberi', 'peralatan', 'fk', 'operator'].includes(t) ? t : 'petugas';

  return (
    <>
      <h1>Kelola data</h1>
      <p className="redup">
        Daftar petugas pelaksana, pemberi perintah kerja, peralatan yang dicek,
        peralatan Faskampen, dan akun operator.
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
        <button
          type="button"
          className="tab"
          aria-pressed={tab === 'fk'}
          onClick={() => setParams({ tab: 'fk' })}
        >
          Peralatan Faskampen
        </button>
        <button
          type="button"
          className="tab"
          aria-pressed={tab === 'operator'}
          onClick={() => setParams({ tab: 'operator' })}
        >
          Akun operator
        </button>
      </div>

      {tab === 'petugas' && <KelolaPetugas />}
      {tab === 'pemberi' && <KelolaPemberi />}
      {tab === 'peralatan' && <KelolaPeralatan />}
      {tab === 'fk' && <KelolaFkPeralatan />}
      {tab === 'operator' && <KelolaOperator />}
    </>
  );
}