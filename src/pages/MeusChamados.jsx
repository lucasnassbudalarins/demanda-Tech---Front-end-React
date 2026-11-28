import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { demandasApi } from '../api/servicos'
import { useAuth } from '../auth/AuthContext'
import Icone from '../components/Icone'
import {
  CampoBusca,
  Carregando,
  ErroCarregamento,
  EstadoVazio,
  Etiqueta,
  Indicador,
  Paginacao,
  Selecao,
  StatusEtiqueta,
} from '../components/ui'
import { useAtrasado, useCarregar } from '../hooks/useCarregar'
import { useDetalhesDemandas } from '../hooks/useDetalhesDemandas'
import { numero, plural, primeiroNome } from '../utils/formato'
import { LISTA_STATUS, STATUS, vinculo } from '../utils/regras'
import { Abertura } from './Demandas'

const TOM_VINCULO = { Criador: 'azul', Responsável: 'verde', Envolvido: 'cinza' }

/** Portal para os perfis Usuário e Funcionário (técnico). */
export default function MeusChamados() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const tecnico = usuario.perfil === 'FUNCIONARIO'
  const [status, setStatus] = useState('')
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const buscaAtrasada = useAtrasado(busca)

  useEffect(() => setPagina(0), [status, buscaAtrasada])

  const resumo = useCarregar(() => demandasApi.resumo(), [])
  const lista = useCarregar(
    () => demandasApi.listar({ pagina, status, busca: buscaAtrasada }),
    [pagina, status, buscaAtrasada],
  )
  const { detalhes } = useDetalhesDemandas(lista.dados?.content)
  const total = lista.dados?.page?.totalElements ?? 0

  return (
    <>
      <header className="cabecalho-pagina">
        <div>
          <h1>Olá, {primeiroNome(usuario.nome)}</h1>
          <p>
            {tecnico
              ? 'Atenda as demandas atribuídas a você e acompanhe as suas solicitações.'
              : 'Veja suas solicitações e acompanhe os atendimentos que envolvem você.'}
          </p>
        </div>
        <div className="cabecalho-acoes">
          <Link to="/demandas/nova" className="btn btn-primario">
            <Icone nome="mais" /> Abrir solicitação
          </Link>
        </div>
      </header>

      {resumo.erro ? null : (
        <div className="grade-indicadores">
          <Indicador rotulo="Meus chamados" valor={numero(resumo.dados?.total)} icone="pasta" carregando={resumo.carregando} />
          <Indicador rotulo="Aguardando" valor={numero(resumo.dados?.aguardando)} icone="andamento" carregando={resumo.carregando} />
          <Indicador rotulo="Abertos" valor={numero(resumo.dados?.abertas)} icone="caixa" carregando={resumo.carregando} />
          <Indicador rotulo="Resolvidos" valor={numero(resumo.dados?.resolvidas)} icone="concluido" carregando={resumo.carregando} />
        </div>
      )}

      <div className="titulo-secao">
        <h2>Meus chamados</h2>
        <span>
          <Etiqueta tom="azul">{tecnico ? 'Atribuídos a mim' : 'Criados por mim'}</Etiqueta>
          {tecnico ? ' e os que eu criei' : ' e em que estou envolvido'}
        </span>
      </div>

      <div className="barra-filtros">
        <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Buscar por ID ou título" />
        <Selecao valor={status} aoMudar={setStatus} rotulo="Status">
          <option value="">Todos os status</option>
          {LISTA_STATUS.map((s) => (
            <option key={s} value={s}>
              {STATUS[s].rotulo}
            </option>
          ))}
        </Selecao>
      </div>

      <section className="cartao sem-respiro">
        {lista.erro ? (
          <ErroCarregamento mensagem={lista.erro} aoTentar={lista.recarregar} />
        ) : lista.carregando && !lista.dados ? (
          <Carregando />
        ) : total === 0 ? (
          <EstadoVazio
            titulo="Nenhum chamado encontrado."
            texto={busca || status ? 'Ajuste a busca ou o filtro de status.' : 'Abra sua primeira solicitação para o time de TI.'}
            acao={
              !busca && !status && (
                <Link to="/demandas/nova" className="btn btn-primario">
                  <Icone nome="mais" /> Abrir solicitação
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className={`tabela-rolagem ${lista.carregando ? 'atualizando' : ''}`}>
              <table className="tabela">
                <thead>
                  <tr>
                    <th>ID / Solicitação</th>
                    <th>Meu vínculo</th>
                    <th>Status</th>
                    <th>Responsável</th>
                    <th>Abertura</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.content.map((d) => {
                    const det = detalhes[d.idDemanda]
                    const meuVinculo = vinculo(det, usuario)
                    return (
                      <tr key={d.idDemanda} className="clicavel" onClick={() => navegar(`/demandas/${d.idDemanda}`)}>
                        <td>
                          <span className="id-demanda">#{d.idDemanda}</span>
                          <span className="titulo-linha">{d.titulo}</span>
                        </td>
                        <td>
                          {meuVinculo ? (
                            <Etiqueta tom={TOM_VINCULO[meuVinculo]} ponto={false}>
                              {meuVinculo}
                            </Etiqueta>
                          ) : (
                            <span className="texto-fraco">…</span>
                          )}
                        </td>
                        <td>
                          <StatusEtiqueta status={d.status} />
                        </td>
                        <td>{d.responsavel || '—'}</td>
                        <td>
                          <Abertura demanda={d} detalhe={det} />
                        </td>
                        <td className="coluna-acoes">
                          <Link to={`/demandas/${d.idDemanda}`} className="btn btn-secundario btn-pequeno" onClick={(e) => e.stopPropagation()}>
                            Consultar
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Paginacao pagina={lista.dados.page} aoMudar={setPagina} rotulo="chamados" />
          </>
        )}
      </section>
      {total > 0 && (
        <p className="nota-rodape">
          {plural(total, 'chamado', 'chamados')} ·{' '}
          {tecnico
            ? 'Você vê as demandas atribuídas a você e as que você criou.'
            : 'Você vê somente solicitações criadas por você ou que envolvem sua matrícula.'}
        </p>
      )}
    </>
  )
}
