const CHAVE = 'demandatech.sessao'

function ler(armazenamento) {
  try {
    const valor = armazenamento.getItem(CHAVE)
    return valor ? JSON.parse(valor) : null
  } catch {
    return null
  }
}

function remover(armazenamento) {
  try {
    armazenamento.removeItem(CHAVE)
  } catch {
    /* armazenamento indisponível */
  }
}

let atual = ler(localStorage) || ler(sessionStorage)

function gravar() {
  if (!atual) return
  const destino = atual.manter ? localStorage : sessionStorage
  try {
    destino.setItem(CHAVE, JSON.stringify(atual))
  } catch {
    /* segue só em memória */
  }
}

export const sessao = {
  usuario: () => atual?.usuario ?? null,
  token: () => atual?.token ?? null,

  iniciar(usuario, token, manter) {
    remover(localStorage)
    remover(sessionStorage)
    atual = { usuario, token, manter: Boolean(manter) }
    gravar()
  },

  atualizarToken(token) {
    if (!atual || !token || token === atual.token) return
    atual = { ...atual, token }
    gravar()
  },

  atualizarUsuario(usuario) {
    if (!atual) return
    atual = { ...atual, usuario }
    gravar()
  },

  encerrar() {
    atual = null
    remover(localStorage)
    remover(sessionStorage)
  },
}
