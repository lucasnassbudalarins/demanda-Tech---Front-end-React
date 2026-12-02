import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { demandasApi, estornosApi } from '../api/servicos'
import { useAuth } from '../auth/AuthContext'
import { useAvisos } from '../components/Avisos'
import Icone from '../components/Icone'
import { Confirmacao } from '../components/Modal'
import {
  BotaoIcone,
  CampoBusca,
  Cabecalho,
  Campo,
  Carregando,
  Contador,
  ErroCarregamento,
  EstadoVazio,
  Paginacao,
  Selecao,
  StatusEtiqueta,
} from '../components/ui'
import { useAtrasado, useCarregar } from '../hooks/useCarregar'
import { codigoEstorno, data, dataCurta, doisDigitos, hora, nomeDoMes, plural } from '../utils/formato'
import { STATUS, podeAlterarEstorno, podeAlterarStatusEstorno, proximosStatus } from '../utils/regras'

// Limite real do backend (EstornoDemandaCriarDTO: @Size(max = 50)).
const MAX_JUSTIFICATIVA = 50

function ultimosMeses(qtd = 12) {
  const hoje = new Date()
  return Array.from({ length: qtd }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
    const ano = d.getFullYear()
    const mes = d.getMonth() + 1
    return { valor: `${ano}-${doisDigitos(mes)}`, rotulo: `${nomeDoMes(mes)} de ${ano}` }
  })
}

/** Painel lateral: registrar, consultar ou editar um estorno. */
function PainelEstorno({ selecao, usuario, aoFechar, aoMudar }) {
  const avisos = useAvisos()
  const novo = selecao.modo === 'novo'
  const [idDemanda, setIdDemanda] = useState(selecao.idDemanda ? String(selecao.idDemanda) : '')
  const [justificativa, setJustificativa] = useState('')
  const [editando, setEditando] = useState(selecao.modo !== 'ver')
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [removendo, setRemovendo] = useState(false)

  const estorno = useCarregar(() => estornosApi.buscar(selecao.id), [selecao.id], { ativo: !novo })
  const resolvidas = useCarregar(
    () => demandasApi.listar({ status: 'RESOLVIDA', tamanho: 1000 }).then((p) => p.content),
    [],
    { ativo: novo && !selecao.idDemanda },
  )
  const demanda = useCarregar(() => demandasApi.buscar(idDemanda), [idDemanda], { ativo: novo && Boolean(idDemanda) })

  useEffect(() => {
    if (estorno.dados) setJustificativa(estorno.dados.justificativa || '')
  }, [estorno.dados])

  const e = estorno.dados
  const pode = novo || (e && podeAlterarEstorno(e, usuario))
  const somenteLeitura = !novo && (!pode || !editando)
  const texto = justificativa.trim()
  const erro = !texto ? 'Informe a justificativa' : null
  const alterado = novo || (e && texto !== (e.justificativa || '').trim())

  async function salvar(evento) {
    evento.preventDefault()
    setTentou(true)
    if (erro || (novo && !idDemanda)) return
    setEnviando(true)
    try {
      const salvo = novo ? await estornosApi.criar(idDemanda, texto) : await estornosApi.editar(e.idEstorno, texto)
      avisos.sucesso(`Estorno ${codigoEstorno(salvo.idEstorno)} ${novo ? 'registrado' : 'atualizado'}.`)
      aoMudar({ modo: 'ver', id: salvo.idEstorno })
    } catch (falha) {
      avisos.erro(falha.message)
      setEnviando(false)
    }
  }

  async function mudarStatus(novo) {
    setEnviando(true)
    try {
      await estornosApi.alterarStatus(e.idEstorno, novo)
      avisos.sucesso(`Status do estorno alterado para ${STATUS[novo].rotulo}.`)
      aoMudar({ modo: 'ver', id: e.idEstorno })
    } catch (falha) {
      avisos.erro(falha.message)
      setEnviando(false)
    }
  }

  async function remover() {
    setEnviando(true)
    try {
      await estornosApi.remover(e.idEstorno)
      avisos.sucesso(`Estorno ${codigoEstorno(e.idEstorno)} removido.`)
      aoMudar(null)
    } catch (falha) {
      avisos.erro(falha.message)
      setEnviando(false)
      setRemovendo(false)
    }
  }

  const titulo = novo ? 'Novo estorno' : pode && editando ? 'Editar estorno' : 'Detalhes do estorno'
  const vinculada = novo
    ? demanda.dados && { id: demanda.dados.idDemanda, titulo: demanda.dados.titulo, responsavel: demanda.dados.responsavel }
    : e && { id: e.idDemanda, titulo: e.tituloDemanda, responsavel: e.responsavel }

  return (
    <aside className="cartao painel-lateral">
      <div className="painel-topo">
        <div>
          <h2>{titulo}</h2>
          {e && (
            <p>
              {codigoEstorno(e.idEstorno)} · Registro de {data(e.data)} às {hora(e.hora)}
            </p>
          )}
          {novo && <p>Reverta um atendimento resolvido informando o motivo.</p>}
        </div>
        <button type="button" className="btn-icone" onClick={aoFechar} aria-label="Fechar painel">
          <Icone nome="fechar" />
        </button>
      </div>

      {!novo && estorno.carregando ? (
        <Carregando />
      ) : !novo && estorno.erro ? (
        <ErroCarregamento mensagem={estorno.erro} aoTentar={estorno.recarregar} />
      ) : (
        <form onSubmit={salvar} noValidate>
          {novo && !selecao.idDemanda && (
            <Campo
              id="demanda"
              rotulo="Demanda resolvida"
              obrigatorio
              erro={tentou && !idDemanda ? 'Escolha a demanda' : resolvidas.erro}
              ajuda="Somente quem criou a demanda pode registrar o estorno."
            >
              <Selecao id="demanda" valor={idDemanda} aoMudar={setIdDemanda}>
                <option value="">{resolvidas.carregando ? 'Carregando...' : 'Selecione a demanda'}</option>
                {(resolvidas.dados || []).map((d) => (
                  <option key={d.idDemanda} value={d.idDemanda}>
                    #{d.idDemanda} · {d.titulo}
                  </option>
                ))}
              </Selecao>
            </Campo>
          )}

          {vinculada ? (
            <div className="caixa-vinculo">
              <span>Demanda vinculada</span>
              <Link to={`/demandas/${vinculada.id}`}>
                #{vinculada.id} · {vinculada.titulo}
              </Link>
              <small>Responsável: {vinculada.responsavel || '—'}</small>
            </div>
          ) : (
            novo && demanda.carregando && <Carregando texto="Carregando demanda..." />
          )}
          {novo && demanda.erro && <p className="campo-erro">{demanda.erro}</p>}

          <Campo
            id="justificativa-estorno"
            rotulo="Justificativa"
            obrigatorio
            erro={tentou ? erro : null}
            ajuda="Explique por que o atendimento precisa ser revertido."
            contador={<Contador atual={justificativa.length} maximo={MAX_JUSTIFICATIVA} />}
          >
            <textarea
              id="justificativa-estorno"
              rows={4}
              maxLength={MAX_JUSTIFICATIVA}
              value={justificativa}
              disabled={somenteLeitura}
              onChange={(ev) => setJustificativa(ev.target.value)}
              autoFocus={editando}
            />
          </Campo>

          {e && (
            <div className="caixa-vinculo">
              <span>Status</span>
              <StatusEtiqueta status={e.status} />
              {podeAlterarStatusEstorno(e, usuario) && (
                <div className="acoes">
                  {proximosStatus(e.status).map((s) => (
                    <button key={s} type="button" className="btn btn-secundario" disabled={enviando} onClick={() => mudarStatus(s)}>
                      {STATUS[s].rotulo}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {e && (
            <p className="nota">
              Registrado por {e.registradoPor || e.criador}
              <br />
              ID da demanda: {e.idDemanda} · ID do estorno: {codigoEstorno(e.idEstorno)}
            </p>
          )}

          <div className="painel-acoes">
            {somenteLeitura ? (
              <>
                <button type="button" className="btn btn-secundario" onClick={aoFechar}>
                  Fechar
                </button>
                {pode && (
                  <button type="button" className="btn btn-primario" onClick={() => setEditando(true)}>
                    <Icone nome="lapis" /> Editar
                  </button>
                )}
              </>
            ) : (
              <>
                <button type="button" className="btn btn-secundario" onClick={aoFechar} disabled={enviando}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primario" disabled={enviando || !alterado}>
                  {enviando ? 'Salvando...' : novo ? 'Registrar estorno' : 'Salvar alterações'}
                </button>
              </>
            )}
          </div>

          {!novo && pode && (
            <button type="button" className="link-perigo" onClick={() => setRemovendo(true)}>
              <Icone nome="lixeira" tamanho={15} /> Remover este estorno
            </button>
          )}
          {!novo && e && !pode && (
            <p className="nota">
              <Icone nome="cadeado" tamanho={14} /> Somente o administrador ou quem criou a demanda pode alterar este estorno.
            </p>
          )}
        </form>
      )}

      <Confirmacao
        aberto={removendo}
        titulo="Remover estorno"
        mensagem="O registro deste estorno será apagado. Deseja continuar?"
        rotuloConfirmar="Remover"
        perigo
        processando={enviando}
        aoConfirmar={remover}
        aoCancelar={() => setRemovendo(false)}
      />
    </aside>
  )
}

export default function Estornos() {
  const { usuario } = useAuth()
  const avisos = useAvisos()
  const [parametros, setParametros] = useSearchParams()
  const [busca, setBusca] = useState('')
  const [periodo, setPeriodo] = useState('')
  const [pagina, setPagina] = useState(0)
  const [removendo, setRemovendo] = useState(null)
  const [processando, setProcessando] = useState(false)
  const buscaAtrasada = useAtrasado(busca)
  const meses = useMemo(() => ultimosMeses(), [])

  // A seleção do painel fica na URL (?novo=<idDemanda>, ?novo=1 ou ?id=<idEstorno>).
  const selecao = useMemo(() => {
    const id = parametros.get('id')
    const novo = parametros.get('novo')
    const modo = parametros.get('modo')
    if (id) return { modo: modo === 'editar' ? 'editar' : 'ver', id: Number(id) }
    if (novo) return { modo: 'novo', idDemanda: novo === 'sim' ? null : Number(novo) }
    return null
  }, [parametros])

  function selecionar(nova) {
    if (!nova) setParametros({})
    else if (nova.modo === 'novo') setParametros({ novo: nova.idDemanda ? String(nova.idDemanda) : 'sim' })
    else setParametros({ id: String(nova.id), ...(nova.modo === 'editar' ? { modo: 'editar' } : {}) })
  }

  useEffect(() => setPagina(0), [buscaAtrasada, periodo])

  const [ano, mes] = periodo ? periodo.split('-').map(Number) : [undefined, undefined]
  const lista = useCarregar(
    () => estornosApi.listar({ pagina, busca: buscaAtrasada, ano, mes }),
    [pagina, buscaAtrasada, periodo],
  )

  function aoMudarPainel(nova) {
    selecionar(nova)
    lista.recarregar()
  }

  async function remover() {
    setProcessando(true)
    try {
      await estornosApi.remover(removendo.idEstorno)
      avisos.sucesso(`Estorno ${codigoEstorno(removendo.idEstorno)} removido.`)
      if (selecao?.id === removendo.idEstorno) selecionar(null)
      setRemovendo(null)
      lista.recarregar()
    } catch (falha) {
      avisos.erro(falha.message)
    } finally {
      setProcessando(false)
    }
  }

  const itens = lista.dados?.content ?? []
  const total = lista.dados?.page?.totalElements ?? 0
  const intervalo =
    itens.length > 0 ? `${dataCurta(itens[itens.length - 1].data)}–${dataCurta(itens[0].data)}` : null

  return (
    <>
      <Cabecalho
        titulo="Estornos"
        subtitulo="Registre reversões com justificativa e mantenha o histórico dos atendimentos."
        acoes={
          <button type="button" className="btn btn-primario" onClick={() => selecionar({ modo: 'novo' })}>
            <Icone nome="mais" /> Novo estorno
          </button>
        }
      />

      <div className={`grade-com-painel ${selecao ? 'com-painel' : ''}`}>
        <div className="coluna">
          <div className="barra-filtros">
            <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Buscar ID do estorno ou da demanda" />
            <Selecao valor={periodo} aoMudar={setPeriodo} rotulo="Período">
              <option value="">Todos os períodos</option>
              {meses.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.rotulo}
                </option>
              ))}
            </Selecao>
          </div>

          <section className="cartao sem-respiro">
            <div className="cartao-topo">
              <h2>{lista.dados ? plural(total, 'estorno registrado', 'estornos registrados') : 'Estornos'}</h2>
              {intervalo && <span className="texto-fraco">{intervalo}</span>}
            </div>
            {lista.erro ? (
              <ErroCarregamento mensagem={lista.erro} aoTentar={lista.recarregar} />
            ) : lista.carregando && !lista.dados ? (
              <Carregando />
            ) : total === 0 ? (
              <EstadoVazio
                titulo="Nenhum estorno encontrado."
                texto={busca || periodo ? 'Ajuste a busca ou o período.' : 'Os estornos registrados aparecem aqui.'}
              />
            ) : (
              <>
                <div className={`tabela-rolagem ${lista.carregando ? 'atualizando' : ''}`}>
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>ID / Demanda</th>
                        <th>Técnico</th>
                        <th>Status</th>
                        <th>Data</th>
                        <th className="coluna-acoes">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itens.map((e) => {
                        const pode = podeAlterarEstorno(e, usuario)
                        const ativo = selecao?.id === e.idEstorno
                        return (
                          <tr
                            key={e.idEstorno}
                            className={`clicavel ${ativo ? 'selecionada' : ''}`}
                            onClick={() => selecionar({ modo: 'ver', id: e.idEstorno })}
                          >
                            <td>
                              <span className="id-demanda">{codigoEstorno(e.idEstorno)}</span>
                              <span className="titulo-linha">
                                #{e.idDemanda} · {e.tituloDemanda}
                              </span>
                            </td>
                            <td>{e.responsavel || '—'}</td>
                            <td>
                              <StatusEtiqueta status={e.status} />
                            </td>
                            <td className="texto-nowrap">
                              {dataCurta(e.data)} · {hora(e.hora)}
                            </td>
                            <td className="coluna-acoes" onClick={(ev) => ev.stopPropagation()}>
                              <div className="acoes">
                                <BotaoIcone icone="olho" rotulo="Ver" onClick={() => selecionar({ modo: 'ver', id: e.idEstorno })} />
                                <BotaoIcone
                                  icone="lapis"
                                  rotulo={pode ? 'Editar' : 'Somente o administrador ou quem criou a demanda'}
                                  disabled={!pode}
                                  onClick={() => selecionar({ modo: 'editar', id: e.idEstorno })}
                                />
                                <BotaoIcone
                                  icone="lixeira"
                                  perigo
                                  rotulo={pode ? 'Remover' : 'Somente o administrador ou quem criou a demanda'}
                                  disabled={!pode}
                                  onClick={() => setRemovendo(e)}
                                />
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <Paginacao pagina={lista.dados.page} aoMudar={setPagina} rotulo="estornos" />
              </>
            )}
          </section>
        </div>

        {selecao && (
          <PainelEstorno
            key={JSON.stringify(selecao)}
            selecao={selecao}
            usuario={usuario}
            aoFechar={() => selecionar(null)}
            aoMudar={aoMudarPainel}
          />
        )}
      </div>

      <Confirmacao
        aberto={Boolean(removendo)}
        titulo="Remover estorno"
        mensagem={removendo && `O estorno ${codigoEstorno(removendo.idEstorno)} será apagado. Deseja continuar?`}
        rotuloConfirmar="Remover"
        perigo
        processando={processando}
        aoConfirmar={remover}
        aoCancelar={() => setRemovendo(null)}
      />
    </>
  )
}
