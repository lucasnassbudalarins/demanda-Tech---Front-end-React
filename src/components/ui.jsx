import { useEffect, useState } from 'react'
import Icone from './Icone'
import { iniciais, numero } from '../utils/formato'
import { PRIORIDADE, STATUS } from '../utils/regras'

export function Etiqueta({ tom = 'azul', children, ponto = true }) {
  return <span className={`etiqueta tom-${tom} ${ponto ? 'com-ponto' : ''}`}>{children}</span>
}

export function StatusEtiqueta({ status }) {
  const info = STATUS[status]
  return info ? <Etiqueta tom={info.tom}>{info.rotulo}</Etiqueta> : null
}

export function PrioridadeEtiqueta({ prioridade }) {
  const info = PRIORIDADE[prioridade]
  return info ? <Etiqueta tom={info.tom}>{info.rotulo}</Etiqueta> : null
}

export function Avatar({ nome, tamanho = 'm' }) {
  return (
    <span className={`avatar avatar-${tamanho}`} title={nome}>
      {iniciais(nome)}
    </span>
  )
}

export function Pessoa({ nome, detalhe }) {
  if (!nome) return <span className="texto-fraco">—</span>
  return (
    <span className="pessoa">
      <Avatar nome={nome} tamanho="p" />
      <span>
        <span className="pessoa-nome">{nome}</span>
        {detalhe && <span className="pessoa-detalhe">{detalhe}</span>}
      </span>
    </span>
  )
}

export function Cabecalho({ titulo, subtitulo, acoes }) {
  return (
    <header className="cabecalho-pagina">
      <div>
        {titulo && <h1>{titulo}</h1>}
        {subtitulo && <p>{subtitulo}</p>}
      </div>
      {acoes && <div className="cabecalho-acoes">{acoes}</div>}
    </header>
  )
}

export function Indicador({ rotulo, valor, icone, carregando }) {
  return (
    <div className="cartao indicador">
      <div className="indicador-topo">
        <span>{rotulo}</span>
        {icone && <Icone nome={icone} tamanho={16} />}
      </div>
      <strong>{carregando ? <span className="esqueleto" /> : valor}</strong>
    </div>
  )
}

export function Carregando({ texto = 'Carregando...' }) {
  return (
    <div className="estado">
      <span className="girando" />
      <span>{texto}</span>
    </div>
  )
}

export function EstadoVazio({ titulo = 'Nada por aqui.', texto, acao }) {
  return (
    <div className="estado">
      <Icone nome="caixa" tamanho={28} />
      <strong>{titulo}</strong>
      {texto && <span>{texto}</span>}
      {acao}
    </div>
  )
}

export function ErroCarregamento({ mensagem, aoTentar }) {
  return (
    <div className="estado estado-erro">
      <Icone nome="alerta" tamanho={28} />
      <strong>Não foi possível carregar.</strong>
      <span>{mensagem}</span>
      {aoTentar && (
        <button type="button" className="btn btn-secundario" onClick={aoTentar}>
          <Icone nome="atualizar" tamanho={16} /> Tentar novamente
        </button>
      )}
    </div>
  )
}

export function CampoBusca({ valor, aoMudar, placeholder }) {
  return (
    <label className="campo-busca">
      <Icone nome="busca" tamanho={17} />
      <input
        type="search"
        value={valor}
        placeholder={placeholder}
        onChange={(e) => aoMudar(e.target.value)}
        aria-label={placeholder}
      />
    </label>
  )
}

export function Selecao({ valor, aoMudar, children, rotulo, ...resto }) {
  return (
    <span className="selecao">
      <select value={valor} onChange={(e) => aoMudar(e.target.value)} aria-label={rotulo} {...resto}>
        {children}
      </select>
      <Icone nome="abaixo" tamanho={16} />
    </span>
  )
}

export function Paginacao({ pagina, aoMudar, rotulo = 'registros' }) {
  if (!pagina) return null
  const { number, size, totalElements, totalPages } = pagina
  const inicio = totalElements === 0 ? 0 : number * size + 1
  const fim = Math.min((number + 1) * size, totalElements)

  const numeros = []
  const primeira = Math.max(0, Math.min(number - 2, totalPages - 5))
  for (let i = primeira; i < Math.min(totalPages, primeira + 5); i++) numeros.push(i)

  return (
    <div className="paginacao">
      <span>
        Mostrando {numero(inicio)}–{numero(fim)} de {numero(totalElements)} {rotulo}
      </span>
      {totalPages > 1 && (
        <div className="paginacao-botoes">
          <button type="button" className="btn btn-pagina" disabled={number === 0} onClick={() => aoMudar(number - 1)}>
            Anterior
          </button>
          {numeros.map((n) => (
            <button
              key={n}
              type="button"
              className={`btn btn-pagina ${n === number ? 'ativa' : ''}`}
              onClick={() => aoMudar(n)}
              aria-current={n === number ? 'page' : undefined}
            >
              {n + 1}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-pagina"
            disabled={number >= totalPages - 1}
            onClick={() => aoMudar(number + 1)}
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  )
}

export function BotaoIcone({ icone, rotulo, perigo, ...resto }) {
  return (
    <button type="button" className={`btn-icone ${perigo ? 'perigo' : ''}`} title={rotulo} aria-label={rotulo} {...resto}>
      <Icone nome={icone} tamanho={16} />
    </button>
  )
}

export function Contador({ atual, maximo }) {
  return (
    <span className={`contador ${atual > maximo ? 'excedido' : ''}`}>
      {atual} / {maximo}
    </span>
  )
}

/** Campo de formulário com rótulo, contador opcional, ajuda e erro. */
export function Campo({ rotulo, obrigatorio, contador, ajuda, erro, children, id }) {
  return (
    <div className={`campo ${erro ? 'com-erro' : ''}`}>
      <div className="campo-rotulo">
        <label htmlFor={id}>
          {rotulo}
          {obrigatorio && ' *'}
        </label>
        {contador}
      </div>
      {children}
      {erro ? <span className="campo-erro">{erro}</span> : ajuda && <span className="campo-ajuda">{ajuda}</span>}
    </div>
  )
}

export function useDemorou(ativo, ms = 250) {
  const [demorou, setDemorou] = useState(false)
  useEffect(() => {
    if (!ativo) {
      setDemorou(false)
      return undefined
    }
    const t = setTimeout(() => setDemorou(true), ms)
    return () => clearTimeout(t)
  }, [ativo, ms])
  return demorou
}
