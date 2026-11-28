import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Icone from '../components/Icone'
import { useAvisos } from '../components/Avisos'
import { Campo } from '../components/ui'

export function PainelMarca() {
  return (
    <section className="acesso-marca">
      <div className="marca marca-clara">
        <span className="marca-icone">
          <Icone nome="logo" tamanho={18} />
        </span>
        DemandaTech
      </div>
      <div className="acesso-marca-texto">
        <h1>Service Desk</h1>
        <p>Um só lugar para conectar pessoas, organizar demandas e cuidar da tecnologia que move o seu trabalho.</p>
        <ol className="passos">
          <li>
            <span>01</span>
            <div>
              <strong>Registre sua necessidade</strong>
              Descreva o problema e inclua os envolvidos.
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>Conte com o time de TI</strong>
              O responsável é atribuído automaticamente.
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>Acompanhe cada etapa</strong>
              Tenha clareza do início à resolução.
            </div>
          </li>
        </ol>
      </div>
    </section>
  )
}

export default function Login() {
  const { entrar, aviso, limparAviso } = useAuth()
  const avisos = useAvisos()
  const navegar = useNavigate()
  const local = useLocation()
  const [matricula, setMatricula] = useState(local.state?.matricula ?? '')
  const [senha, setSenha] = useState('')
  const [manter, setManter] = useState(false)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = {}
    if (!matricula.trim()) novos.matricula = 'Informe sua matrícula'
    else if (!/^\d+$/.test(matricula.trim())) novos.matricula = 'A matrícula tem apenas números'
    if (!senha) novos.senha = 'Informe sua senha'
    setErros(novos)
    if (Object.keys(novos).length) return

    setEnviando(true)
    setErroGeral(null)
    limparAviso()
    try {
      await entrar(matricula.trim(), senha, manter)
      navegar(local.state?.de || '/', { replace: true })
    } catch (erro) {
      setErroGeral(erro.message)
      setEnviando(false)
    }
  }

  const mensagem = erroGeral || aviso

  return (
    <div className="acesso">
      <PainelMarca />
      <section className="acesso-formulario">
        <span className="acesso-ambiente">Ambiente local</span>
        <form className="formulario-acesso" onSubmit={enviar} noValidate>
          <h2>Bem-vindo de volta</h2>
          <p className="subtitulo">Entre com sua matrícula para acessar o DemandaTech.</p>

          {mensagem && (
            <div className="alerta alerta-erro" role="alert">
              <Icone nome="alerta" tamanho={18} />
              {mensagem}
            </div>
          )}

          <Campo
            id="matricula"
            rotulo="Matrícula"
            obrigatorio
            erro={erros.matricula}
            ajuda="Utilize a matrícula informada pela sua organização."
          >
            <input
              id="matricula"
              inputMode="numeric"
              autoComplete="username"
              placeholder="20260001"
              value={matricula}
              onChange={(e) => setMatricula(e.target.value)}
              autoFocus={!matricula}
            />
          </Campo>

          <Campo id="senha" rotulo="Senha" obrigatorio erro={erros.senha}>
            <input
              id="senha"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoFocus={Boolean(matricula)}
            />
          </Campo>

          <div className="linha-opcoes">
            <label className="caixa-marcacao">
              <input type="checkbox" checked={manter} onChange={(e) => setManter(e.target.checked)} />
              Manter conectado
            </label>
            <button
              type="button"
              className="link"
              onClick={() => avisos.info('Procure o administrador para redefinir sua senha.')}
            >
              Esqueci minha senha
            </button>
          </div>

          <button type="submit" className="btn btn-primario btn-grande bloco" disabled={enviando}>
            {enviando ? 'Entrando...' : 'Entrar no sistema'}
            {!enviando && <Icone nome="avancar" tamanho={18} />}
          </button>

          <p className="nota-acesso">
            <Icone nome="cadeado" tamanho={15} />
            Acesso restrito a funcionários. Suas permissões são definidas pelo perfil cadastrado.
          </p>
          <p className="troca-acesso">
            Ainda não tem conta? <Link to="/criar-conta">Criar conta</Link>
          </p>
        </form>
      </section>
    </div>
  )
}
