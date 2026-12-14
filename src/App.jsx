import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Beranda from './pages/Beranda';
import FormCeklist from './pages/FormCeklist';
import Riwayat from './pages/Riwayat';
import Detail from './pages/Detail';
import TandaTangan from './pages/TandaTangan';
import Unduh from './pages/Unduh';

function Dilindungi({ children }) {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Dilindungi><Beranda /></Dilindungi>} />
        <Route path="/ceklist/baru" element={<Dilindungi><FormCeklist /></Dilindungi>} />
        <Route path="/ceklist/:id" element={<Dilindungi><Detail /></Dilindungi>} />
        <Route path="/riwayat" element={<Dilindungi><Riwayat /></Dilindungi>} />
        <Route path="/tanda-tangan" element={<Dilindungi><TandaTangan /></Dilindungi>} />
        <Route path="/unduh" element={<Dilindungi><Unduh /></Dilindungi>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}