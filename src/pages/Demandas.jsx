import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { demandasApi } from '../api/servicos'
import { useAuth } from '../auth/AuthContext'
import { useAvisos } from '../components/Avisos'
import Icone from '../components/Icone'
import { Confirmacao } from '../components/Modal'
import {
  BotaoIcone,
  CampoBusca,
  Cabecalho,
  Carregando,
  ErroCarregamento,
  EstadoVazio,
  Paginacao,
  PrioridadeEtiqueta,
  Selecao,
  StatusEtiqueta,
} from '../components/ui'
import { useAtrasado, useCarregar } from '../hooks/useCarregar'
import { useDetalhesDemandas } from '../hooks/useDetalhesDemandas'
import { dataCurta, hora, plural } from '../utils/formato'
import { LISTA_PRIORIDADES, LISTA_STATUS, PRIORIDADE, STATUS, podeEditarDemanda, podeExcluirDemanda } from '../utils/regras'

const ABAS = [{ valor: '', rotulo: 'Todas' }, ...LISTA_STATUS.map((s) => ({ valor: s, rotulo: STATUS[s].plural }))]

export function Abertura({ demanda, detalhe }) {
  return (
    <span className="texto-nowrap">
      {dataCurta(demanda.data)}
      {detalhe?.horaAbertura && ` · ${hora(detalhe.horaAbertura)}`}
    </span>
  )
}

export default function Demandas() {
  const { usuario } = useAuth()
  const avisos = useAvisos()
  const navegar = useNavigate()
  const [parametros] = useSearchParams()

  const [status, setStatus] = useState(parametros.get('status') || '')
  const [prioridade, setPrioridade] = useState('')
  const [idTipo, setIdTipo] = useState('')
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState('desc')
  const [pagina, setPagina] = useState(0)
  const [excluindo, setExcluindo] = useState(null)
  const [processando, setProcessando] = useState(false)
  const buscaAtrasada = useAtrasado(busca)

  useEffect(() => setPagina(0), [status, prioridade, idTipo, buscaAtrasada, ordem])

  const tipos = useCarregar(() => demandasApi.tipos(), [])
  const lista = useCarregar(
    () => demandasApi.listar({ pagina, status, prioridade, idTipo, busca: buscaAtrasada, ordem }),
    [pagina, status, prioridade, idTipo, buscaAtrasada, ordem],
  )
  const { detalhes, esquecer } = useDetalhesDemandas(lista.dados?.content)

  const filtrosAtivos = status || prioridade || idTipo || busca

  function limpar() {
    setStatus('')
    setPrioridade('')
    setIdTipo('')
    setBusca('')
  }

  async function excluir() {
    setProcessando(true)
    try {
      await demandasApi.excluir(excluindo.idDemanda)
      esquecer(excluindo.idDemanda)
      avisos.sucesso(`Demanda #${excluindo.idDemanda} excluída.`)
      setExcluindo(null)
      lista.recarregar()
    } catch (erro) {
      avisos.erro(erro.message)
    } finally {
      setProcessando(false)
    }
  }

  const total = lista.dados?.page?.totalElements ?? 0

  return (
    <>
      <Cabecalho
        titulo="Demandas"
        subtitulo="Encontre, acompanhe e gerencie os chamados da organização."
        acoes={
          <Link to="/demandas/nova" className="btn btn-primario">
            <Icone nome="mais" /> Nova demanda
          </Link>
        }
      />

      <div className="abas-pilula" role="tablist">
        {ABAS.map((aba) => (
          <button
            key={aba.valor || 'todas'}
            type="button"
            role="tab"
            aria-selected={status === aba.valor}
            className={status === aba.valor ? 'ativa' : ''}
            onClick={() => setStatus(aba.valor)}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      <div className="barra-filtros">
        <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Buscar por ID ou título" />
        <Selecao valor={prioridade} aoMudar={setPrioridade} rotulo="Prioridade">
          <option value="">Prioridade: todas</option>
          {LISTA_PRIORIDADES.map((p) => (
            <option key={p} value={p}>
              {PRIORIDADE[p].rotulo}
            </option>
          ))}
        </Selecao>
        <Selecao valor={idTipo} aoMudar={setIdTipo} rotulo="Tipo">
          <option value="">Tipo: todos</option>
          {(tipos.dados || []).map((t) => (
            <option key={t.idTipo} value={t.idTipo}>
              {t.descricao}
            </option>
          ))}
        </Selecao>
        <button type="button" className="btn btn-claro" onClick={limpar} disabled={!filtrosAtivos}>
          Limpar
        </button>
      </div>

      <section className="cartao sem-respiro">
        <div className="cartao-topo">
          <h2>{lista.dados ? plural(total, 'demanda', 'demandas') : 'Demandas'}</h2>
          <button type="button" className="link-discreto" onClick={() => setOrdem((o) => (o === 'desc' ? 'asc' : 'desc'))}>
            <Icone nome="ordenar" tamanho={15} />
            {ordem === 'desc' ? 'Mais recentes primeiro' : 'Mais antigas primeiro'}
          </button>
        </div>

        {lista.erro ? (
          <ErroCarregamento mensagem={lista.erro} aoTentar={lista.recarregar} />
        ) : lista.carregando && !lista.dados ? (
          <Carregando />
        ) : total === 0 ? (
          <EstadoVazio
            titulo="Nenhuma demanda encontrada."
            texto={filtrosAtivos ? 'Ajuste os filtros para ver outros resultados.' : undefined}
          />
        ) : (
          <>
            <div className={`tabela-rolagem ${lista.carregando ? 'atualizando' : ''}`}>
              <table className="tabela">
                <thead>
                  <tr>
                    <th>ID / Título</th>
                    <th>Status</th>
                    <th>Prioridade</th>
                    <th>Tipo</th>
                    <th>Responsável</th>
                    <th>Abertura</th>
                    <th className="coluna-acoes">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.content.map((d) => {
                    const det = detalhes[d.idDemanda]
                    const podeEditar = det && podeEditarDemanda(det, usuario)
                    const podeExcluir = det && podeExcluirDemanda(det, usuario)
                    const motivo = det ? 'Somente quem criou a demanda pode alterá-la' : 'Verificando permissões...'
                    return (
                      <tr key={d.idDemanda} className="clicavel" onClick={() => navegar(`/demandas/${d.idDemanda}`)}>
                        <td>
                          <span className="id-demanda">#{d.idDemanda}</span> <span className="titulo-linha-inline">{d.titulo}</span>
                        </td>
                        <td>
                          <StatusEtiqueta status={d.status} />
                        </td>
                        <td>
                          <PrioridadeEtiqueta prioridade={d.prioridade} />
                        </td>
                        <td>{d.tipo || '—'}</td>
                        <td>{d.responsavel || '—'}</td>
                        <td>
                          <Abertura demanda={d} detalhe={det} />
                        </td>
                        <td className="coluna-acoes" onClick={(e) => e.stopPropagation()}>
                          <div className="acoes">
                            <BotaoIcone icone="olho" rotulo="Ver detalhes" onClick={() => navegar(`/demandas/${d.idDemanda}`)} />
                            <BotaoIcone
                              icone="lapis"
                              rotulo={podeEditar ? 'Editar' : motivo}
                              disabled={!podeEditar}
                              onClick={() => navegar(`/demandas/${d.idDemanda}/editar`)}
                            />
                            <BotaoIcone
                              icone="lixeira"
                              perigo
                              rotulo={podeExcluir ? 'Excluir' : motivo}
                              disabled={!podeExcluir}
                              onClick={() => setExcluindo(d)}
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Paginacao pagina={lista.dados.page} aoMudar={setPagina} rotulo="demandas" />
          </>
        )}
      </section>

      <Confirmacao
        aberto={Boolean(excluindo)}
        titulo="Excluir demanda"
        mensagem={excluindo && `A demanda #${excluindo.idDemanda} · ${excluindo.titulo} será removida, junto com os estornos dela. Deseja continuar?`}
        rotuloConfirmar="Excluir"
        perigo
        processando={processando}
        aoConfirmar={excluir}
        aoCancelar={() => setExcluindo(null)}
      />
    </>
  )
}
