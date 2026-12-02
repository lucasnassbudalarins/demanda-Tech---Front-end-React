import { Link, useNavigate } from 'react-router-dom'
import { painelApi } from '../api/servicos'
import { useAuth } from '../auth/AuthContext'
import Icone from '../components/Icone'
import {
  Cabecalho,
  Carregando,
  ErroCarregamento,
  EstadoVazio,
  Indicador,
  PrioridadeEtiqueta,
  StatusEtiqueta,
} from '../components/ui'
import { useCarregar } from '../hooks/useCarregar'
import { numero, percentual } from '../utils/formato'
import { ehGerente } from '../utils/regras'

export default function VisaoGeral() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const { dados, erro, carregando, recarregar } = useCarregar(() => painelApi.visaoGeral(), [])
  const gerente = ehGerente(usuario)

  const ranking = dados?.melhoresFuncionarios ?? []
  const maior = Math.max(1, ...ranking.map((r) => r.qtdDemanda))

  return (
    <>
      <Cabecalho
        subtitulo={
          gerente
            ? `Acompanhe as demandas do departamento ${usuario.departamento || ''} e distribua atenção ao que mais importa.`
            : 'Acompanhe a operação e distribua atenção ao que mais importa.'
        }
        acoes={
          <Link to="/demandas/nova" className="btn btn-primario">
            <Icone nome="mais" /> Nova demanda
          </Link>
        }
      />

      {erro ? (
        <div className="cartao">
          <ErroCarregamento mensagem={erro} aoTentar={recarregar} />
        </div>
      ) : (
        <>
          <div className="grade-indicadores">
            <Indicador rotulo="Total de demandas" valor={numero(dados?.totalDemandas)} icone="pasta" carregando={carregando} />
            <Indicador rotulo="Em aberto" valor={numero(dados?.abertas)} icone="caixa" carregando={carregando} />
            <Indicador rotulo="Aguardando" valor={numero(dados?.aguardando)} icone="andamento" carregando={carregando} />
            <Indicador
              rotulo="Taxa de conclusão"
              valor={percentual(dados?.taxaConclusao)}
              icone="concluido"
              carregando={carregando}
            />
          </div>

          <div className="grade-painel" style={gerente ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}>
            <section className="cartao sem-respiro">
              <div className="cartao-topo">
                <div>
                  <h2>Chamados recentes</h2>
                  <p>{gerente ? 'Últimas aberturas do seu departamento' : 'Últimas aberturas em todos os departamentos'}</p>
                </div>
                <Link to="/demandas" className="link">
                  Ver todas as demandas →
                </Link>
              </div>
              {carregando ? (
                <Carregando />
              ) : dados.chamadosRecentes.length === 0 ? (
                <EstadoVazio titulo="Nenhuma demanda aberta ainda." />
              ) : (
                <div className="tabela-rolagem">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Demanda</th>
                        <th>Status</th>
                        <th>Prioridade</th>
                        <th>Técnico</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dados.chamadosRecentes.map((d) => (
                        <tr key={d.idDemanda} className="clicavel" onClick={() => navegar(`/demandas/${d.idDemanda}`)}>
                          <td>
                            <span className="id-demanda">#{d.idDemanda}</span>
                            <span className="titulo-linha">{d.titulo}</span>
                          </td>
                          <td>
                            <StatusEtiqueta status={d.status} />
                          </td>
                          <td>
                            <PrioridadeEtiqueta prioridade={d.prioridade} />
                          </td>
                          <td>{d.responsavel || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {!gerente && (
              <section className="cartao">
                <h2 className="titulo-cartao">Relatório 10 melhores funcionários</h2>
                <div className="ranking-cabecalho">
                  <span>{gerente ? 'Funcionário' : 'Técnico responsável'}</span>
                  <span>{gerente ? 'Abertas' : 'Na fila'}</span>
                </div>
                {carregando ? (
                  <Carregando />
                ) : ranking.length === 0 ? (
                  <EstadoVazio titulo="Sem dados para o ranking." />
                ) : (
                  <ul className="ranking">
                    {ranking.map((r) => (
                      <li key={r.matricula}>
                        <span className="ranking-nome">{r.nome}</span>
                        <span className="barra">
                          <span style={{ width: `${(r.qtdDemanda / maior) * 100}%` }} />
                        </span>
                        <strong>{r.qtdDemanda}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </>
  )
}
