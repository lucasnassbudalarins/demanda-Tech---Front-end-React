import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { demandasApi, estornosApi } from '../api/servicos'
import { useAuth } from '../auth/AuthContext'
import { useAvisos } from '../components/Avisos'
import Icone from '../components/Icone'
import { Confirmacao, Modal } from '../components/Modal'
import {
  Campo,
  Carregando,
  Contador,
  ErroCarregamento,
  Etiqueta,
  Pessoa,
  PrioridadeEtiqueta,
  StatusEtiqueta,
} from '../components/ui'
import { useCarregar } from '../hooks/useCarregar'
import { codigoEstorno, data, dataExtensa, hora } from '../utils/formato'
import {
  STATUS,
  ehGestor,
  podeAlterarStatus,
  podeEditarDemanda,
  podeExcluirDemanda,
  podeRegistrarEstorno,
  proximosStatus,
} from '../utils/regras'

const MAX_JUSTIFICATIVA = 250

function ModalStatus({ demanda, aberto, aoFechar, aoSalvar }) {
  const opcoes = proximosStatus(demanda.status)
  const [novo, setNovo] = useState(opcoes[0])
  const [justificativa, setJustificativa] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(null)

  async function confirmar() {
    setEnviando(true)
    setErro(null)
    try {
      await aoSalvar(novo, justificativa)
    } catch (falha) {
      setErro(falha.message)
      setEnviando(false)
    }
  }

  return (
    <Modal
      aberto={aberto}
      titulo="Alterar status"
      subtitulo={`#${demanda.idDemanda} · ${demanda.titulo}`}
      aoFechar={enviando ? undefined : aoFechar}
      rodape={
        <>
          <button type="button" className="btn btn-secundario" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primario" onClick={confirmar} disabled={enviando || !novo}>
            {enviando ? 'Salvando...' : 'Confirmar'}
          </button>
        </>
      }
    >
      <p className="texto-modal">
        Status atual: <StatusEtiqueta status={demanda.status} />. O status avança e nunca volta.
      </p>
      <div className="opcoes-status" role="radiogroup" aria-label="Novo status">
        {opcoes.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={novo === s}
            className={`opcao-status tom-${STATUS[s].tom} ${novo === s ? 'marcada' : ''}`}
            onClick={() => setNovo(s)}
          >
            {STATUS[s].rotulo}
          </button>
        ))}
      </div>
      {novo === 'RESOLVIDA' && (
        <Campo
          id="justificativa"
          rotulo="Justificativa da resolução"
          ajuda="Opcional. Conte como o problema foi resolvido."
          contador={<Contador atual={justificativa.length} maximo={MAX_JUSTIFICATIVA} />}
        >
          <textarea
            id="justificativa"
            rows={3}
            maxLength={MAX_JUSTIFICATIVA}
            value={justificativa}
            onChange={(e) => setJustificativa(e.target.value)}
          />
        </Campo>
      )}
      {erro && <p className="campo-erro">{erro}</p>}
    </Modal>
  )
}

export default function DetalheDemanda() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const avisos = useAvisos()
  const navegar = useNavigate()
  const demanda = useCarregar(() => demandasApi.buscar(id), [id])
  const estornos = useCarregar(() => estornosApi.daDemanda(id), [id])
  const [statusAberto, setStatusAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [processando, setProcessando] = useState(false)

  if (demanda.carregando && !demanda.dados) return <Carregando />
  if (demanda.erro && !demanda.dados) {
    return (
      <div className="cartao">
        <ErroCarregamento mensagem={demanda.erro} aoTentar={demanda.recarregar} />
        <div className="centro">
          <Link to="/demandas" className="btn btn-secundario">
            <Icone nome="voltar" /> Voltar para demandas
          </Link>
        </div>
      </div>
    )
  }

  const d = demanda.dados
  const podeStatus = podeAlterarStatus(d, usuario)
  const podeEditar = podeEditarDemanda(d, usuario)
  const podeExcluir = podeExcluirDemanda(d, usuario)
  const podeEstorno = podeRegistrarEstorno(d, usuario)

  async function salvarStatus(novo, justificativa) {
    await demandasApi.alterarStatus(d.idDemanda, novo, justificativa)
    avisos.sucesso(`Status alterado para ${STATUS[novo].rotulo}.`)
    setStatusAberto(false)
    demanda.recarregar()
  }

  async function excluir() {
    setProcessando(true)
    try {
      await demandasApi.excluir(d.idDemanda)
      avisos.sucesso(`Demanda #${d.idDemanda} excluída.`)
      navegar('/demandas', { replace: true })
    } catch (falha) {
      avisos.erro(falha.message)
      setProcessando(false)
      setExcluindo(false)
    }
  }

  return (
    <>
      <header className="cabecalho-pagina">
        <div>
          <h1>
            #{d.idDemanda} · {d.titulo}
          </h1>
          <p>
            Aberta em {dataExtensa(d.dataAbertura)} às {hora(d.horaAbertura)}
          </p>
        </div>
        <div className="cabecalho-acoes">
          {podeStatus && (
            <button type="button" className="btn btn-primario" onClick={() => setStatusAberto(true)}>
              <Icone nome="status" /> Alterar status
            </button>
          )}
          {podeEditar && (
            <Link to={`/demandas/${d.idDemanda}/editar`} className="btn btn-secundario">
              <Icone nome="lapis" /> Editar
            </Link>
          )}
          {podeExcluir && (
            <button type="button" className="btn btn-perigo" onClick={() => setExcluindo(true)}>
              <Icone nome="lixeira" /> Excluir
            </button>
          )}
        </div>
      </header>

      <div className="linha-detalhe">
        <Link to="/demandas" className="link">
          <Icone nome="voltar" tamanho={15} /> {ehGestor(usuario) ? 'Todas as demandas' : 'Meus chamados'}
        </Link>
        <div className="etiquetas">
          <StatusEtiqueta status={d.status} />
          <PrioridadeEtiqueta prioridade={d.prioridade} />
          <Etiqueta tom="azul">{d.tipoDemanda}</Etiqueta>
        </div>
      </div>

      <div className="grade-detalhe">
        <div className="coluna">
          <section className="cartao">
            <h2 className="titulo-cartao">Descrição da demanda</h2>
            <p className="texto-longo">{d.descricao || <span className="texto-fraco">Sem descrição.</span>}</p>
          </section>

          {d.justificativa && (
            <section className="cartao cartao-destaque">
              <h2 className="titulo-cartao">
                <Icone nome="concluido" tamanho={18} /> Justificativa da resolução
              </h2>
              <p className="texto-longo">{d.justificativa}</p>
            </section>
          )}

          <section className="cartao">
            <h2 className="titulo-cartao">Funcionários envolvidos</h2>
            {d.funcionariosEnvolvidos.length === 0 ? (
              <p className="texto-fraco">Nenhum funcionário envolvido.</p>
            ) : (
              <div className="pessoas-linha">
                {d.funcionariosEnvolvidos.map((p) => (
                  <Pessoa key={p.matricula} nome={p.nome} detalhe={p.matricula} />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="coluna">
          <section className="cartao">
            <h2 className="titulo-cartao">Dados do atendimento</h2>
            <dl className="dados">
              <dt>Técnico responsável</dt>
              <dd>
                <Pessoa nome={d.responsavel} />
              </dd>
              <dd className="separador" aria-hidden="true" />
              <dt>Criada por</dt>
              <dd>
                <Pessoa nome={d.criador} detalhe={d.departamentoCriador} />
              </dd>
              <dt>Tipo de demanda</dt>
              <dd>
                {d.tipoDemanda} · ID {String(d.idTipo).padStart(2, '0')}
              </dd>
              <dt>Departamento responsável</dt>
              <dd>{d.departamento || '—'}</dd>
              <dt>Abertura</dt>
              <dd>
                {data(d.dataAbertura)} às {hora(d.horaAbertura)}
              </dd>
            </dl>
          </section>

          <section className="cartao">
            <h2 className="titulo-cartao">Estorno da demanda</h2>
            <p className="texto-cartao">
              Precisa reverter um atendimento indevido? Registre o motivo para manter a rastreabilidade.
            </p>
            {podeEstorno ? (
              <Link to={`/estornos?novo=${d.idDemanda}`} className="btn btn-secundario">
                <Icone nome="estorno" /> Registrar estorno
              </Link>
            ) : (
              <p className="nota">
                <Icone nome="cadeado" tamanho={14} /> Disponível para quem criou a demanda, depois que ela for resolvida.
              </p>
            )}
            {estornos.erro ? (
              <p className="campo-erro">{estornos.erro}</p>
            ) : estornos.carregando ? null : estornos.dados.length === 0 ? (
              <p className="nota">Nenhum estorno vinculado a esta demanda.</p>
            ) : (
              <ul className="lista-estornos">
                {estornos.dados.map((e) => (
                  <li key={e.idEstorno}>
                    <Link to={`/estornos?id=${e.idEstorno}`}>
                      <span className="id-demanda">{codigoEstorno(e.idEstorno)}</span>
                      <span className="texto-fraco">
                        {data(e.data)} · {hora(e.hora)}
                      </span>
                    </Link>
                    <p>{e.justificativa}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {statusAberto && (
        <ModalStatus demanda={d} aberto={statusAberto} aoFechar={() => setStatusAberto(false)} aoSalvar={salvarStatus} />
      )}
      <Confirmacao
        aberto={excluindo}
        titulo="Excluir demanda"
        mensagem={`A demanda #${d.idDemanda} será removida, junto com os estornos dela. Deseja continuar?`}
        rotuloConfirmar="Excluir"
        perigo
        processando={processando}
        aoConfirmar={excluir}
        aoCancelar={() => setExcluindo(false)}
      />
    </>
  )
}
