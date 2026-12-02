export const STATUS = {
  ABERTA: { rotulo: 'Aberta', plural: 'Abertas', tom: 'azul' },
  AGUARDANDO: { rotulo: 'Aguardando', plural: 'Aguardando', tom: 'amarelo' },
  RESOLVIDA: { rotulo: 'Resolvida', plural: 'Resolvidas', tom: 'verde' },
  CANCELADA: { rotulo: 'Cancelada', plural: 'Canceladas', tom: 'cinza' },
}
export const LISTA_STATUS = Object.keys(STATUS)

const ETAPA = { ABERTA: 0, AGUARDANDO: 1, RESOLVIDA: 2, CANCELADA: 2 }
export const statusFinal = (status) => status === 'RESOLVIDA' || status === 'CANCELADA'
export const proximosStatus = (atual) =>
  statusFinal(atual) ? [] : LISTA_STATUS.filter((s) => ETAPA[s] > ETAPA[atual])

export const PRIORIDADE = {
  BAIXA: { rotulo: 'Baixa', tom: 'verde', ajuda: 'Pode esperar, sem impacto imediato no trabalho.' },
  MEDIA: { rotulo: 'Média', tom: 'amarelo', ajuda: 'Atrapalha parte do trabalho, mas existe alternativa.' },
  ALTA: { rotulo: 'Alta', tom: 'vermelho', ajuda: 'Impacto que impede o trabalho da equipe.' },
  URGENTE: { rotulo: 'Urgente', tom: 'vermelho', ajuda: 'Parada crítica que afeta a operação.' },
}
export const LISTA_PRIORIDADES = Object.keys(PRIORIDADE)

export const PERFIL = {
  ADMINISTRADOR: 'Administrador',
  GERENTE: 'Gerente',
  FUNCIONARIO: 'Funcionário',
  USUARIO: 'Usuário',
}
export const LISTA_PERFIS = Object.keys(PERFIL)

export const ehAdmin = (u) => u?.perfil === 'ADMINISTRADOR'
export const ehGerente = (u) => u?.perfil === 'GERENTE'
export const ehGestor = (u) => ehAdmin(u) || ehGerente(u)

const mesma = (a, b) => a != null && b != null && String(a) === String(b)

export const criouDemanda = (d, u) => mesma(d?.matriculaCriador, u?.matricula)
export const ehResponsavel = (d, u) => mesma(d?.matriculaResponsavel, u?.matricula)
export const podeEditarDemanda = criouDemanda
export const podeExcluirDemanda = criouDemanda
export const podeAlterarStatus = (d, u) => ehResponsavel(d, u) && !statusFinal(d?.status)
export const podeRegistrarEstorno = (d, u) => criouDemanda(d, u) && d?.status === 'RESOLVIDA'
export const podeAlterarStatusEstorno = (e, u) => mesma(e?.matriculaResponsavel, u?.matricula) && !statusFinal(e?.status)
export const podeAlterarEstorno = (e, u) => ehAdmin(u) || mesma(e?.matriculaCriador, u?.matricula)

export function vinculo(d, u) {
  if (!d) return null
  if (criouDemanda(d, u)) return 'Criador'
  if (ehResponsavel(d, u)) return 'Responsável'
  return 'Envolvido'
}

export const perfisAtribuiveis = (u) => (ehGerente(u) ? ['FUNCIONARIO', 'USUARIO'] : LISTA_PERFIS)
