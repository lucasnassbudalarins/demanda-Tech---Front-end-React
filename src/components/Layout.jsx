import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Icone from './Icone'
import { Modal } from './Modal'
import { Avatar } from './ui'
import { PERFIL, ehAdmin, ehGestor } from '../utils/regras'

function itensMenu(usuario) {
  if (ehGestor(usuario)) {
    return [
      { para: '/visao-geral', rotulo: 'Visão geral', icone: 'grade' },
      { para: '/demandas', rotulo: 'Demandas', icone: 'pasta' },
      { para: '/estornos', rotulo: 'Estornos', icone: 'estorno' },
      { para: '/cadastros', rotulo: 'Cadastros', icone: 'pessoas' },
      ...(ehAdmin(usuario) ? [{ para: '/relatorios', rotulo: 'Relatórios', icone: 'grafico' }] : []),
    ]
  }
  return [
    { para: '/demandas', rotulo: 'Meus chamados', icone: 'pasta', fim: true },
    { para: '/demandas/nova', rotulo: 'Nova solicitação', icone: 'mais' },
    { para: '/estornos', rotulo: 'Estornos', icone: 'estorno' },
  ]
}

function cartaoArea(usuario) {
  switch (usuario?.perfil) {
    case 'ADMINISTRADOR':
      return ['Área do administrador', 'Gestão da operação e dos cadastros internos.']
    case 'GERENTE':
      return ['Área do gerente', 'Acompanhe as demandas e a equipe do seu departamento.']
    case 'FUNCIONARIO':
      return ['Portal do técnico', 'Atenda as demandas atribuídas a você e acompanhe as suas solicitações.']
    default:
      return ['Portal do funcionário', 'Acompanhe suas solicitações e as que envolvem você.']
  }
}

const SECOES = {
  'visao-geral': 'Visão geral',
  demandas: 'Demandas',
  estornos: 'Estornos',
  cadastros: 'Cadastros',
  relatorios: 'Relatórios',
}

function migalha(caminho, usuario) {
  const secao = caminho.split('/')[1]
  if (secao === 'demandas' && !ehGestor(usuario)) {
    return caminho === '/demandas/nova' ? 'Nova solicitação' : 'Meus chamados'
  }
  return SECOES[secao] || 'Início'
}

export default function Layout() {
  const { usuario, sair } = useAuth()
  const local = useLocation()
  const navegar = useNavigate()
  const [menuAberto, setMenuAberto] = useState(false)
  const [contaAberta, setContaAberta] = useState(false)
  const [ajudaAberta, setAjudaAberta] = useState(false)
  const refConta = useRef(null)

  useEffect(() => {
    setMenuAberto(false)
    setContaAberta(false)
  }, [local.pathname])

  useEffect(() => {
    if (!contaAberta) return undefined
    const fora = (e) => refConta.current && !refConta.current.contains(e.target) && setContaAberta(false)
    document.addEventListener('mousedown', fora)
    return () => document.removeEventListener('mousedown', fora)
  }, [contaAberta])

  const [tituloArea, textoArea] = cartaoArea(usuario)

  async function encerrar() {
    await sair()
    navegar('/login', { replace: true })
  }

  return (
    <div className={`app ${menuAberto ? 'menu-aberto' : ''}`}>
      <aside className="barra-lateral">
        <div className="marca">
          <span className="marca-icone">
            <Icone nome="logo" tamanho={18} />
          </span>
          DemandaTech
        </div>

        <nav className="menu" aria-label="Menu principal">
          <span className="menu-titulo">Espaço de trabalho</span>
          {itensMenu(usuario).map((item) => (
            <NavLink key={item.para} to={item.para} end={item.fim} className="menu-item">
              <Icone nome={item.icone} tamanho={18} />
              {item.rotulo}
            </NavLink>
          ))}
        </nav>

        <div className="cartao-area">
          <Icone nome="escudo" tamanho={18} />
          <strong>{tituloArea}</strong>
          <span>{textoArea}</span>
        </div>

        <div className="barra-rodape">
          <button type="button" className="link-ajuda" onClick={() => setAjudaAberta(true)}>
            <Icone nome="ajuda" tamanho={16} /> Precisa de ajuda?
          </button>
          <span>DemandaTech · versão 1.0</span>
        </div>
      </aside>
      <div className="sombra-menu" onClick={() => setMenuAberto(false)} />

      <div className="principal">
        <header className="barra-topo">
          <button type="button" className="btn-icone botao-menu" onClick={() => setMenuAberto(true)} aria-label="Abrir menu">
            <Icone nome="menu" tamanho={20} />
          </button>
          <nav className="migalhas" aria-label="Você está em">
            <span>Service desk</span>
            <span>/</span>
            <strong>{migalha(local.pathname, usuario)}</strong>
          </nav>

          <div className="conta" ref={refConta}>
            <button type="button" className="conta-botao" onClick={() => setContaAberta((v) => !v)} aria-expanded={contaAberta}>
              <Avatar nome={usuario.nome} />
              <span className="conta-texto">
                <strong>{usuario.nome}</strong>
                <span>
                  {PERFIL[usuario.perfil]}
                  {usuario.departamento ? ` · ${usuario.departamento}` : ''}
                </span>
              </span>
              <Icone nome="abaixo" tamanho={16} />
            </button>
            {contaAberta && (
              <div className="conta-menu">
                <div className="conta-menu-topo">
                  <Avatar nome={usuario.nome} tamanho="g" />
                  <div>
                    <strong>{usuario.nome}</strong>
                    <span>Matrícula {usuario.matricula}</span>
                  </div>
                </div>
                <dl className="conta-dados">
                  <dt>E-mail</dt>
                  <dd>{usuario.email || '—'}</dd>
                  <dt>Departamento</dt>
                  <dd>{usuario.departamento || '—'}</dd>
                  <dt>Perfil</dt>
                  <dd>{PERFIL[usuario.perfil]}</dd>
                </dl>
                <button type="button" className="btn btn-secundario bloco" onClick={encerrar}>
                  <Icone nome="sair" tamanho={16} /> Sair do sistema
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="conteudo">
          <Outlet />
        </main>
        <footer className="rodape-pagina">
          <span>DemandaTech · TI mais próxima de você</span>
          <span>Ambiente local</span>
        </footer>
      </div>

      <Modal aberto={ajudaAberta} titulo="Como funciona o DemandaTech" aoFechar={() => setAjudaAberta(false)} largura={520}>
        <ul className="lista-ajuda">
          <li>
            <strong>Toda demanda é de TI.</strong> Ao criar, o sistema escolhe o técnico com menos demandas pendentes.
          </li>
          <li>
            <strong>Só quem criou</strong> pode editar ou excluir a demanda.
          </li>
          <li>
            <strong>Só o técnico responsável</strong> muda o status: Aberta → Aguardando → Resolvida (ou Cancelada). O
            status nunca volta.
          </li>
          <li>
            <strong>Estorno:</strong> só quem criou a demanda registra, e só depois de ela estar resolvida.
          </li>
          <li>Para redefinir a senha, procure o administrador do sistema.</li>
        </ul>
      </Modal>
    </div>
  )
}
