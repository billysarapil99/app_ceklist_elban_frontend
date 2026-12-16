import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Beranda from './pages/Beranda';
import FormCeklist from './pages/FormCeklist';
import Riwayat from './pages/Riwayat';
import Detail from './pages/Detail';
import TandaTangan from './pages/TandaTangan';
import Unduh from './pages/Unduh';
import Kelola from './pages/Kelola';
import Log from './pages/Log';
import GantiPassword from './pages/GantiPassword';
import PinPersetujuan from './pages/PinPersetujuan';

function Dilindungi({ children }) {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

function HanyaPeran({ peran, children }) {
  const pengguna = JSON.parse(localStorage.getItem('pengguna') || '{}');
  return pengguna.peran === peran ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Dilindungi><Beranda /></Dilindungi>} />
        <Route
          path="/ceklist/baru"
          element={
            <Dilindungi>
              <HanyaPeran peran="operator">
                <FormCeklist />
              </HanyaPeran>
            </Dilindungi>
          }
        />
        <Route path="/ceklist/:id" element={<Dilindungi><Detail /></Dilindungi>} />
        <Route path="/riwayat" element={<Dilindungi><Riwayat /></Dilindungi>} />
        <Route path="/tanda-tangan" element={<Dilindungi><TandaTangan /></Dilindungi>} />
        <Route path="/unduh" element={<Dilindungi><Unduh /></Dilindungi>} />
        <Route
          path="/akun/password"
          element={<Dilindungi><GantiPassword /></Dilindungi>}
        />
        <Route
          path="/akun/pin"
          element={
            <Dilindungi>
              <HanyaPeran peran="pembimbing">
                <PinPersetujuan />
              </HanyaPeran>
            </Dilindungi>
          }
        />
        <Route
          path="/kelola"
          element={
            <Dilindungi>
              <HanyaPeran peran="admin">
                <Kelola />
              </HanyaPeran>
            </Dilindungi>
          }
        />
        <Route
          path="/log"
          element={
            <Dilindungi>
              <HanyaPeran peran="admin">
                <Log />
              </HanyaPeran>
            </Dilindungi>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}