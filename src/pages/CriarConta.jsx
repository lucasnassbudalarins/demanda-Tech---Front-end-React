import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../api/servicos'
import Icone from '../components/Icone'
import { Modal } from '../components/Modal'
import { Campo, Selecao } from '../components/ui'
import { useCarregar } from '../hooks/useCarregar'
import { emailValido } from '../utils/formato'
import { PainelMarca } from './Login'

export default function CriarConta() {
  const navegar = useNavigate()
  const departamentos = useCarregar(() => authApi.departamentos(), [])
  const [form, setForm] = useState({ nome: '', email: '', idDepartamento: '', senha: '', confirmacao: '' })
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [matricula, setMatricula] = useState(null)

  const alterar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }))

  async function enviar(e) {
    e.preventDefault()
    const novos = {}
    if (!form.nome.trim()) novos.nome = 'Informe o nome completo'
    if (!emailValido(form.email)) novos.email = 'Informe um e-mail válido, como nome@empresa.com.br'
    if (!form.idDepartamento) novos.idDepartamento = 'Escolha o departamento'
    if (form.senha.length < 6) novos.senha = 'A senha deve ter entre 6 e 60 caracteres'
    if (form.senha !== form.confirmacao) novos.confirmacao = 'As senhas não conferem'
    setErros(novos)
    if (Object.keys(novos).length) return

    setEnviando(true)
    setErroGeral(null)
    try {
      const criado = await authApi.registrar({
        nome: form.nome.trim(),
        email: form.email.trim(),
        idDepartamento: Number(form.idDepartamento),
        senha: form.senha,
      })
      setMatricula(criado.matricula)
    } catch (erro) {
      setErroGeral(erro.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="acesso">
      <PainelMarca />
      <section className="acesso-formulario">
        <span className="acesso-ambiente">Ambiente local</span>
        <form className="formulario-acesso" onSubmit={enviar} noValidate>
          <Link to="/login" className="link-voltar">
            <Icone nome="voltar" tamanho={16} /> Voltar para o login
          </Link>
          <h2>Criar conta</h2>
          <p className="subtitulo">Cadastre-se para abrir e acompanhar suas solicitações.</p>

          {(erroGeral || departamentos.erro) && (
            <div className="alerta alerta-erro" role="alert">
              <Icone nome="alerta" tamanho={18} />
              {erroGeral || departamentos.erro}
            </div>
          )}

          <Campo id="nome" rotulo="Nome completo" obrigatorio erro={erros.nome}>
            <input id="nome" maxLength={255} value={form.nome} onChange={(e) => alterar('nome')(e.target.value)} autoFocus />
          </Campo>
          <Campo id="email" rotulo="E-mail" obrigatorio erro={erros.email}>
            <input
              id="email"
              type="email"
              maxLength={255}
              placeholder="nome@empresa.com.br"
              value={form.email}
              onChange={(e) => alterar('email')(e.target.value)}
            />
          </Campo>
          <Campo id="departamento" rotulo="Departamento" obrigatorio erro={erros.idDepartamento}>
            <Selecao id="departamento" valor={form.idDepartamento} aoMudar={alterar('idDepartamento')}>
              <option value="">{departamentos.carregando ? 'Carregando...' : 'Selecione'}</option>
              {(departamentos.dados || []).map((d) => (
                <option key={d.idDepartamento} value={d.idDepartamento}>
                  {d.descricao}
                </option>
              ))}
            </Selecao>
          </Campo>
          <div className="grade-campos">
            <Campo id="senha" rotulo="Senha" obrigatorio erro={erros.senha}>
              <input
                id="senha"
                type="password"
                maxLength={60}
                autoComplete="new-password"
                value={form.senha}
                onChange={(e) => alterar('senha')(e.target.value)}
              />
            </Campo>
            <Campo id="confirmacao" rotulo="Confirmar senha" obrigatorio erro={erros.confirmacao}>
              <input
                id="confirmacao"
                type="password"
                maxLength={60}
                autoComplete="new-password"
                value={form.confirmacao}
                onChange={(e) => alterar('confirmacao')(e.target.value)}
              />
            </Campo>
          </div>

          <button type="submit" className="btn btn-primario btn-grande bloco" disabled={enviando}>
            {enviando ? 'Criando conta...' : 'Criar conta'}
          </button>
          <p className="nota-acesso">
            <Icone nome="cadeado" tamanho={15} />
            Novas contas entram com o perfil Usuário. O administrador pode alterar depois.
          </p>
        </form>
      </section>

      <Modal
        aberto={matricula != null}
        titulo="Conta criada"
        rodape={
          <button
            type="button"
            className="btn btn-primario"
            onClick={() => navegar('/login', { replace: true, state: { matricula: String(matricula) } })}
          >
            Ir para o login
          </button>
        }
      >
        <p className="texto-modal">
          Sua matrícula é <strong className="destaque">{matricula}</strong>. Use-a para entrar no sistema.
        </p>
      </Modal>
    </div>
  )
}
