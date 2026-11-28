import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import Layout from './components/Layout'
import { Carregando } from './components/ui'
import Login from './pages/Login'
import CriarConta from './pages/CriarConta'
import VisaoGeral from './pages/VisaoGeral'
import Demandas from './pages/Demandas'
import MeusChamados from './pages/MeusChamados'
import FormularioDemanda from './pages/FormularioDemanda'
import DetalheDemanda from './pages/DetalheDemanda'
import Estornos from './pages/Estornos'
import Cadastros from './pages/Cadastros'
import Relatorios from './pages/Relatorios'
import NaoEncontrada from './pages/NaoEncontrada'
import { ehGestor } from './utils/regras'

const GESTORES = ['ADMINISTRADOR', 'GERENTE']

function Protegida({ children }) {
  const { usuario, validando } = useAuth()
  const local = useLocation()
  if (validando) return <Carregando texto="Validando sua sessão..." />
  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname + local.search }} />
  return children
}

function SoVisitante({ children }) {
  const { usuario, validando } = useAuth()
  if (validando) return <Carregando texto="Validando sua sessão..." />
  return usuario ? <Navigate to="/" replace /> : children
}

function Permitido({ perfis, children }) {
  const { usuario } = useAuth()
  return perfis.includes(usuario.perfil) ? children : <Navigate to="/" replace />
}

function Inicio() {
  const { usuario } = useAuth()
  return <Navigate to={ehGestor(usuario) ? '/visao-geral' : '/demandas'} replace />
}

function ListaDemandas() {
  const { usuario } = useAuth()
  return ehGestor(usuario) ? <Demandas /> : <MeusChamados />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<SoVisitante><Login /></SoVisitante>} />
      <Route path="/criar-conta" element={<SoVisitante><CriarConta /></SoVisitante>} />
      <Route element={<Protegida><Layout /></Protegida>}>
        <Route index element={<Inicio />} />
        <Route path="visao-geral" element={<Permitido perfis={GESTORES}><VisaoGeral /></Permitido>} />
        <Route path="demandas" element={<ListaDemandas />} />
        <Route path="demandas/nova" element={<FormularioDemanda />} />
        <Route path="demandas/:id" element={<DetalheDemanda />} />
        <Route path="demandas/:id/editar" element={<FormularioDemanda />} />
        <Route path="estornos" element={<Estornos />} />
        <Route path="cadastros" element={<Permitido perfis={GESTORES}><Cadastros /></Permitido>} />
        <Route path="relatorios" element={<Permitido perfis={['ADMINISTRADOR']}><Relatorios /></Permitido>} />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
