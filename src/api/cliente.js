import { sessao } from './sessao'

const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const PREFIXO_TOKEN = 'Bearer '
export const EVENTO_SESSAO_EXPIRADA = 'demandatech:sessao-expirada'

const SEM_CONEXAO = 'Não foi possível conectar ao servidor. Verifique se o backend está rodando.'

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.status = status
  }
}

function montarUrl(caminho, params) {
  const url = new URL(BASE + caminho, window.location.origin)
  Object.entries(params || {}).forEach(([chave, valor]) => {
    const valores = Array.isArray(valor) ? valor : [valor]
    valores.forEach((v) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.append(chave, v)
    })
  })
  return url
}

function mensagemPadrao(status) {
  if (status === 401) return 'Sessão expirada. Entre novamente.'
  if (status === 403) return 'Você não tem permissão para esta ação.'
  if (status === 404) return 'Registro não encontrado.'
  if (status >= 502) return SEM_CONEXAO
  return `Erro no servidor (${status}).`
}

export async function requisitar(metodo, caminho, { corpo, params } = {}) {
  const token = sessao.token()
  const cabecalhos = { Accept: 'application/json' }
  if (token) cabecalhos.Authorization = PREFIXO_TOKEN + token
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json; charset=UTF-8'

  let resposta
  try {
    resposta = await fetch(montarUrl(caminho, params), {
      method: metodo,
      headers: cabecalhos,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      credentials: 'include',
    })
  } catch {
    throw new ErroApi(SEM_CONEXAO, 0)
  }

  const novoToken = resposta.headers.get('Authorization')
  if (novoToken && novoToken.startsWith(PREFIXO_TOKEN)) {
    sessao.atualizarToken(novoToken.slice(PREFIXO_TOKEN.length))
  }

  const texto = await resposta.text()
  let dados = null
  if (texto) {
    try {
      dados = JSON.parse(texto)
    } catch {
      dados = null
    }
  }

  if (!resposta.ok) {
    const mensagem = (dados && dados.erro) || mensagemPadrao(resposta.status)
    if (resposta.status === 401 && token) {
      window.dispatchEvent(new CustomEvent(EVENTO_SESSAO_EXPIRADA, { detail: mensagem }))
    }
    throw new ErroApi(mensagem, resposta.status)
  }
  return dados
}

export const http = {
  get: (caminho, params) => requisitar('GET', caminho, { params }),
  post: (caminho, corpo) => requisitar('POST', caminho, { corpo }),
  put: (caminho, corpo) => requisitar('PUT', caminho, { corpo }),
  patch: (caminho, corpo) => requisitar('PATCH', caminho, { corpo }),
  delete: (caminho) => requisitar('DELETE', caminho),
}
