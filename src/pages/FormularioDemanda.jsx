import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { demandasApi } from '../api/servicos'
import { useAuth } from '../auth/AuthContext'
import { useAvisos } from '../components/Avisos'
import Icone from '../components/Icone'
import {
  Avatar,
  Cabecalho,
  Campo,
  CampoBusca,
  Carregando,
  Contador,
  ErroCarregamento,
  Etiqueta,
  Selecao,
} from '../components/ui'
import { useCarregar } from '../hooks/useCarregar'
import { LISTA_PRIORIDADES, PRIORIDADE, ehGestor, podeEditarDemanda } from '../utils/regras'

const MAX_TITULO = 30
const MAX_DESCRICAO = 250
const MAX_SUGESTOES = 6

export default function FormularioDemanda() {
  const { id } = useParams()
  const edicao = Boolean(id)
  const { usuario } = useAuth()
  const avisos = useAvisos()
  const navegar = useNavigate()
  const gestor = ehGestor(usuario)
  const nomeItem = gestor ? 'demanda' : 'solicitação'

  const [form, setForm] = useState({ titulo: '', descricao: '', prioridade: '', idTipo: '' })
  const [envolvidos, setEnvolvidos] = useState([])
  const [buscaPessoa, setBuscaPessoa] = useState('')
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const tipos = useCarregar(() => demandasApi.tipos(), [])
  const colaboradores = useCarregar(() => demandasApi.colaboradores(), [], { ativo: !edicao })
  const demanda = useCarregar(() => demandasApi.buscar(id), [id], { ativo: edicao })

  useEffect(() => {
    const d = demanda.dados
    if (!d) return
    setForm({
      titulo: d.titulo || '',
      descricao: d.descricao || '',
      prioridade: d.prioridade || '',
      idTipo: d.idTipo ? String(d.idTipo) : '',
    })
  }, [demanda.dados])

  const alterar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }))

  const erros = {
    titulo: !form.titulo.trim()
      ? 'Informe o título'
      : form.titulo.length > MAX_TITULO
        ? `Use no máximo ${MAX_TITULO} caracteres`
        : null,
    descricao: !form.descricao.trim()
      ? 'Descreva a necessidade'
      : form.descricao.length > MAX_DESCRICAO
        ? `Use no máximo ${MAX_DESCRICAO} caracteres`
        : null,
    prioridade: form.prioridade ? null : 'Escolha a prioridade',
    idTipo: form.idTipo ? null : 'Escolha o tipo',
  }
  const valido = !Object.values(erros).some(Boolean)
  const erro = (campo) => (tentouEnviar ? erros[campo] : null)

  const tipoEscolhido = (tipos.dados || []).find((t) => String(t.idTipo) === form.idTipo)

  const sugestoes = useMemo(() => {
    const termo = buscaPessoa.trim().toLowerCase()
    if (!termo) return []
    const escolhidos = new Set(envolvidos.map((p) => p.matricula))
    return (colaboradores.dados || [])
      .filter((p) => p.matricula !== usuario.matricula && !escolhidos.has(p.matricula))
      .filter((p) => p.nome.toLowerCase().includes(termo) || String(p.matricula).includes(termo))
      .slice(0, MAX_SUGESTOES)
  }, [buscaPessoa, colaboradores.dados, envolvidos, usuario.matricula])

  function adicionar(pessoa) {
    setEnvolvidos((lista) => [...lista, pessoa])
    setBuscaPessoa('')
  }

  async function salvar(e) {
    e.preventDefault()
    setTentouEnviar(true)
    if (!valido) return
    setEnviando(true)
    const dados = {
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim(),
      prioridade: form.prioridade,
      idTipo: form.idTipo,
    }
    try {
      const salva = edicao
        ? await demandasApi.editar(id, dados)
        : await demandasApi.criar({ ...dados, envolvidos: envolvidos.map((p) => p.matricula) })
      avisos.sucesso(
        edicao
          ? `Demanda #${salva.idDemanda} atualizada.`
          : `Demanda #${salva.idDemanda} criada. Responsável: ${salva.responsavel || 'a definir'}.`,
      )
      navegar(`/demandas/${salva.idDemanda}`, { replace: true })
    } catch (falha) {
      avisos.erro(falha.message)
      setEnviando(false)
    }
  }

  const voltarPara = edicao ? `/demandas/${id}` : '/demandas'

  if (edicao && demanda.carregando) return <Carregando />
  if (edicao && demanda.erro) {
    return (
      <div className="cartao">
        <ErroCarregamento mensagem={demanda.erro} aoTentar={demanda.recarregar} />
      </div>
    )
  }
  if (edicao && demanda.dados && !podeEditarDemanda(demanda.dados, usuario)) {
    return (
      <div className="cartao">
        <ErroCarregamento mensagem="Somente quem criou a demanda pode editá-la." />
        <div className="centro">
          <Link to={voltarPara} className="btn btn-secundario">
            <Icone nome="voltar" /> Voltar para a demanda
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={salvar} noValidate>
      <Cabecalho
        titulo={edicao ? `Editar demanda #${id}` : gestor ? 'Nova demanda' : 'Nova solicitação'}
        subtitulo={
          edicao
            ? 'Atualize as informações. O técnico responsável e os envolvidos não mudam.'
            : 'Descreva a necessidade. Nós encontramos o técnico certo para atender.'
        }
        acoes={
          <Link to={voltarPara} className="btn btn-secundario">
            <Icone nome="voltar" /> {edicao ? 'Voltar para a demanda' : 'Voltar para demandas'}
          </Link>
        }
      />

      <section className="cartao bloco-formulario">
        <h2 className="titulo-cartao">Informações da {nomeItem}</h2>
        <p className="texto-cartao">Campos com * são obrigatórios.</p>

        <Campo
          id="titulo"
          rotulo="Título"
          obrigatorio
          erro={erro('titulo')}
          contador={<Contador atual={form.titulo.length} maximo={MAX_TITULO} />}
        >
          <input
            id="titulo"
            value={form.titulo}
            maxLength={MAX_TITULO}
            placeholder="Ex.: VPN falha no acesso remoto"
            onChange={(e) => alterar('titulo')(e.target.value)}
            autoFocus={!edicao}
          />
        </Campo>

        <Campo
          id="descricao"
          rotulo="Descrição"
          obrigatorio
          erro={erro('descricao')}
          ajuda="Informe o que aconteceu, quando começou e o impacto no trabalho."
          contador={<Contador atual={form.descricao.length} maximo={MAX_DESCRICAO} />}
        >
          <textarea
            id="descricao"
            rows={4}
            value={form.descricao}
            maxLength={MAX_DESCRICAO}
            onChange={(e) => alterar('descricao')(e.target.value)}
          />
        </Campo>

        <div className="grade-campos">
          <Campo
            id="prioridade"
            rotulo="Prioridade"
            obrigatorio
            erro={erro('prioridade')}
            ajuda={form.prioridade ? PRIORIDADE[form.prioridade].ajuda : 'Escolha conforme o impacto no trabalho.'}
          >
            <Selecao id="prioridade" valor={form.prioridade} aoMudar={alterar('prioridade')}>
              <option value="">Selecione</option>
              {LISTA_PRIORIDADES.map((p) => (
                <option key={p} value={p}>
                  {PRIORIDADE[p].rotulo}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo
            id="tipo"
            rotulo="Tipo de demanda"
            obrigatorio
            erro={erro('idTipo') || tipos.erro}
            ajuda={tipoEscolhido ? `Departamento responsável: ${tipoEscolhido.departamento}` : 'O tipo define o departamento que atende.'}
          >
            <Selecao id="tipo" valor={form.idTipo} aoMudar={alterar('idTipo')}>
              <option value="">{tipos.carregando ? 'Carregando...' : 'Selecione'}</option>
              {(tipos.dados || []).map((t) => (
                <option key={t.idTipo} value={t.idTipo}>
                  {t.descricao}
                </option>
              ))}
            </Selecao>
          </Campo>
        </div>
      </section>

      <section className="cartao bloco-formulario">
        <div className="cartao-topo-simples">
          <div>
            <h2 className="titulo-cartao">Funcionários envolvidos</h2>
            <p className="texto-cartao">
              {edicao
                ? 'Os envolvidos são definidos na abertura e não podem ser alterados.'
                : 'Uma única demanda pode atender várias pessoas, inclusive em nome de terceiros.'}
            </p>
          </div>
          <Etiqueta tom="azul" ponto={false}>
            {(edicao ? demanda.dados?.funcionariosEnvolvidos?.length ?? 0 : envolvidos.length) === 1
              ? '1 pessoa'
              : `${edicao ? demanda.dados?.funcionariosEnvolvidos?.length ?? 0 : envolvidos.length} pessoas`}
          </Etiqueta>
        </div>

        {edicao ? (
          <ul className="lista-pessoas">
            {(demanda.dados?.funcionariosEnvolvidos || []).map((p) => (
              <li key={p.matricula}>
                <Avatar nome={p.nome} />
                <span>
                  <strong>{p.nome}</strong>
                  <small>{p.matricula}</small>
                </span>
              </li>
            ))}
            {demanda.dados?.funcionariosEnvolvidos?.length === 0 && <li className="texto-fraco">Nenhum funcionário envolvido.</li>}
          </ul>
        ) : (
          <>
            <CampoBusca
              valor={buscaPessoa}
              aoMudar={setBuscaPessoa}
              placeholder={colaboradores.carregando ? 'Carregando funcionários...' : 'Buscar por matrícula ou nome para adicionar'}
            />
            {colaboradores.erro && <p className="campo-erro">{colaboradores.erro}</p>}
            <ul className="lista-pessoas">
              {envolvidos.map((p) => (
                <li key={p.matricula}>
                  <Avatar nome={p.nome} />
                  <span>
                    <strong>{p.nome}</strong>
                    <small>{p.matricula}</small>
                  </span>
                  <button
                    type="button"
                    className="link-discreto"
                    onClick={() => setEnvolvidos((lista) => lista.filter((x) => x.matricula !== p.matricula))}
                  >
                    Remover <Icone nome="fechar" tamanho={14} />
                  </button>
                </li>
              ))}
              {sugestoes.map((p) => (
                <li key={p.matricula} className="sugestao">
                  <Avatar nome={p.nome} />
                  <span>
                    <strong>{p.nome}</strong>
                    <small>{p.matricula}</small>
                  </span>
                  <button type="button" className="btn btn-secundario btn-pequeno" onClick={() => adicionar(p)}>
                    <Icone nome="mais" tamanho={15} /> Adicionar
                  </button>
                </li>
              ))}
              {buscaPessoa.trim() && sugestoes.length === 0 && !colaboradores.carregando && (
                <li className="texto-fraco">Nenhum funcionário encontrado para “{buscaPessoa}”.</li>
              )}
            </ul>
          </>
        )}
      </section>

      <div className="rodape-formulario">
        <span className={valido ? 'status-validacao ok' : 'status-validacao'}>
          <Icone nome={valido ? 'check' : 'alerta'} tamanho={15} />
          {valido ? 'Informações obrigatórias preenchidas' : 'Preencha as informações obrigatórias'}
        </span>
        <div className="cabecalho-acoes">
          <Link to={voltarPara} className="btn btn-secundario">
            Cancelar
          </Link>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {!edicao && <Icone nome="mais" />}
            {enviando ? 'Salvando...' : edicao ? 'Salvar alterações' : gestor ? 'Criar demanda' : 'Abrir solicitação'}
          </button>
        </div>
      </div>
    </form>
  )
}
