import { useState } from 'react'
import { authApi, painelApi } from '../api/servicos'
import Icone from '../components/Icone'
import { Cabecalho, Carregando, ErroCarregamento, EstadoVazio, Indicador, Selecao } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { useCarregar } from '../hooks/useCarregar'
import { ehGerente } from '../utils/regras'
import { dataHora, doisDigitos, numero, percentual, plural } from '../utils/formato'

export default function Relatorios() {
  const { usuario } = useAuth()
  const gerente = ehGerente(usuario)
  const [inicio, setInicio] = useState('')
  const [fim, setFim] = useState('')
  const [idDepartamento, setIdDepartamento] = useState('')
  const periodoInvalido = inicio && fim && inicio > fim

  const departamentos = useCarregar(() => authApi.departamentos(), [])
  const relatorio = useCarregar(
    () => painelApi.relatorio({ inicio, fim, idDepartamento }),
    [inicio, fim, idDepartamento],
    { ativo: !periodoInvalido },
  )

  const r = relatorio.dados
  const maiorDepto = Math.max(1, ...(r?.demandasPorDepartamento || []).map((d) => d.qtdDemandas))
  const totalEstornos = (r?.estornosPorResponsavel || []).reduce((s, e) => s + e.qtdEstornos, 0)
  const totais = (r?.maisProdutivos || []).reduce(
    (s, f) => ({ concluidas: s.concluidas + f.concluidas, pendencias: s.pendencias + f.pendencias, estornos: s.estornos + f.estornos }),
    { concluidas: 0, pendencias: 0, estornos: 0 },
  )
  const filtrado = inicio || fim || idDepartamento

  return (
    <>
      <Cabecalho
        titulo="Relatórios da operação"
        subtitulo="Volume de atendimento, produtividade e estornos em uma visão consolidada."
        acoes={
          <button type="button" className="btn btn-secundario" onClick={() => window.print()} disabled={!r}>
            <Icone nome="impressora" /> Imprimir
          </button>
        }
      />

      <div className="barra-filtros filtros-relatorio">
        <label className="campo-data">
          <span>De</span>
          <input type="date" value={inicio} max={fim || undefined} onChange={(e) => setInicio(e.target.value)} />
        </label>
        <label className="campo-data">
          <span>Até</span>
          <input type="date" value={fim} min={inicio || undefined} onChange={(e) => setFim(e.target.value)} />
        </label>
        <Selecao valor={idDepartamento} aoMudar={setIdDepartamento} rotulo="Departamento">
          <option value="">Todos os departamentos</option>
          {(departamentos.dados || []).map((d) => (
            <option key={d.idDepartamento} value={d.idDepartamento}>
              {d.descricao}
            </option>
          ))}
        </Selecao>
        <button
          type="button"
          className="btn btn-claro"
          disabled={!filtrado}
          onClick={() => {
            setInicio('')
            setFim('')
            setIdDepartamento('')
          }}
        >
          Limpar
        </button>
        {r && <span className="posicao">Posição em {dataHora(r.geradoEm)}</span>}
      </div>

      {periodoInvalido ? (
        <div className="alerta alerta-erro">
          <Icone nome="alerta" tamanho={18} /> A data inicial não pode ser maior que a data final.
        </div>
      ) : relatorio.erro ? (
        <div className="cartao">
          <ErroCarregamento mensagem={relatorio.erro} aoTentar={relatorio.recarregar} />
        </div>
      ) : !r ? (
        <Carregando />
      ) : (
        <div className={relatorio.carregando ? 'atualizando' : ''}>
          <div className="grade-indicadores tres">
            <Indicador rotulo="Demandas concluídas" valor={numero(r.demandasConcluidas)} icone="concluido" />
            <Indicador rotulo="Estornos registrados" valor={numero(r.estornosRegistrados)} icone="estorno" />
            <Indicador rotulo="Itens em andamento" valor={numero(r.emAndamento)} icone="pessoas" />
          </div>

          <div className="grade-painel">
            <section className="cartao">
              <h2 className="titulo-cartao">Demandas por departamento</h2>
              <p className="texto-cartao">
                Departamento do solicitante · {plural(r.totalDemandas, 'demanda', 'demandas')} no período
              </p>
              {r.demandasPorDepartamento.length === 0 ? (
                <EstadoVazio titulo="Sem demandas no período." />
              ) : (
                <>
                  <div className="ranking-cabecalho">
                    <span>Departamento</span>
                    <span>Volume / participação</span>
                  </div>
                  <ul className="barras-departamento">
                    {r.demandasPorDepartamento.map((d) => (
                      <li key={d.idDepartamento}>
                        <span className="ranking-nome">{d.departamento}</span>
                        <span className="barra grossa">
                          <span style={{ width: `${(d.qtdDemandas / maiorDepto) * 100}%` }} />
                        </span>
                        <span className="valor-barra">
                          <strong>{numero(d.qtdDemandas)}</strong>
                          <small>{percentual(d.percentual)}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="nota">Agrupamento pelo departamento do criador. Percentuais arredondados.</p>
                </>
              )}
            </section>

            <section className="cartao">
              <h2 className="titulo-cartao">Estornos por responsável</h2>
              <p className="texto-cartao">
                {plural(totalEstornos, 'registro', 'registros')} ·{' '}
                {plural(r.estornosPorResponsavel.length, 'técnico com ocorrência', 'técnicos com ocorrência')}
              </p>
              {r.estornosPorResponsavel.length === 0 ? (
                <EstadoVazio titulo="Nenhum estorno no período." />
              ) : (
                <ul className="lista-contagem">
                  {r.estornosPorResponsavel.map((e) => (
                    <li key={e.matricula}>
                      <span>{e.nome}</span>
                      <span className="contagem">{e.qtdEstornos}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {!gerente && (
            <section className="cartao sem-respiro">
              <div className="cartao-topo">
                <div>
                  <h2>Top 10 · Funcionários mais produtivos</h2>
                  <p>Classificação por demandas concluídas no período, em ordem decrescente.</p>
                </div>
              </div>
              {r.maisProdutivos.length === 0 ? (
                <EstadoVazio titulo="Nenhuma demanda concluída no período." />
              ) : (
                <div className="tabela-rolagem">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Posição</th>
                        <th>Funcionário</th>
                        <th>Departamento</th>
                        <th>Concluídas</th>
                        <th>Pendências atuais</th>
                        <th>Estornos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.maisProdutivos.map((f) => (
                        <tr key={f.matricula}>
                          <td>
                            <span className={`posicao-ranking ${f.posicao <= 3 ? 'podio' : ''}`}>{doisDigitos(f.posicao)}</span>
                          </td>
                          <td className="titulo-linha-inline">{f.nome}</td>
                          <td>{f.departamento}</td>
                          <td className="numero-destaque">{numero(f.concluidas)}</td>
                          <td>{numero(f.pendencias)}</td>
                          <td>{numero(f.estornos)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={3}>Total da equipe</td>
                        <td colSpan={3} className="alinhado-direita">
                          {numero(totais.concluidas)} concluídas · {numero(totais.pendencias)} pendências ·{' '}
                          {numero(totais.estornos)} estornos
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </>
  )
}
