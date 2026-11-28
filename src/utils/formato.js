const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.']
const MESES_EXTENSO = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

function partes(iso) {
  if (!iso || iso.length < 10) return null
  const [ano, mes, dia] = iso.slice(0, 10).split('-')
  return { ano, mes, dia }
}

/** "2026-11-05" → "05/11/2026" */
export function data(iso) {
  const p = partes(iso)
  return p ? `${p.dia}/${p.mes}/${p.ano}` : '—'
}

/** "2026-11-05" → "05/11" */
export function dataCurta(iso) {
  const p = partes(iso)
  return p ? `${p.dia}/${p.mes}` : '—'
}

/** "2026-11-05" → "05 nov. 2026" */
export function dataExtensa(iso) {
  const p = partes(iso)
  return p ? `${p.dia} ${MESES[Number(p.mes) - 1]} ${p.ano}` : '—'
}

/** "09:42:13.512" → "09:42" */
export function hora(valor) {
  return valor ? String(valor).slice(0, 5) : ''
}

/** "2026-11-26T10:12:33" → "26/11/2026 · 10:12" */
export function dataHora(valor) {
  if (!valor) return '—'
  const [d, h] = String(valor).split('T')
  return `${data(d)} · ${hora(h)}`
}

export function nomeDoMes(mes) {
  return MESES_EXTENSO[mes - 1]
}

export function iniciais(nome) {
  const pedacos = (nome || '').trim().split(/\s+/).filter(Boolean)
  if (pedacos.length === 0) return '?'
  const primeira = pedacos[0][0]
  const ultima = pedacos.length > 1 ? pedacos[pedacos.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}

export function primeiroNome(nome) {
  return (nome || '').trim().split(/\s+/)[0] || ''
}

export function codigoEstorno(id) {
  return `EST-${String(id).padStart(3, '0')}`
}

export function numero(valor) {
  return Number(valor || 0).toLocaleString('pt-BR')
}

export function percentual(valor) {
  return `${Number(valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
}

export function plural(qtd, singular, pluralTexto) {
  return `${numero(qtd)} ${qtd === 1 ? singular : pluralTexto}`
}

export function doisDigitos(valor) {
  return String(valor).padStart(2, '0')
}

export function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim())
}
