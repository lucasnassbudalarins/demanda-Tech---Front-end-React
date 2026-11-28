import { useEffect, useRef, useState } from 'react'
import { demandasApi } from '../api/servicos'

export function useDetalhesDemandas(demandas) {
  const cache = useRef(new Map())
  const [detalhes, setDetalhes] = useState({})
  const ids = (demandas || []).map((d) => d.idDemanda).join(',')

  useEffect(() => {
    let ativo = true
    const lista = ids ? ids.split(',').map(Number) : []
    const conhecidos = {}
    const faltando = []
    lista.forEach((id) => {
      if (cache.current.has(id)) conhecidos[id] = cache.current.get(id)
      else faltando.push(id)
    })
    setDetalhes(conhecidos)
    if (faltando.length === 0) return undefined

    Promise.allSettled(faltando.map((id) => demandasApi.buscar(id))).then((resultados) => {
      if (!ativo) return
      const novos = { ...conhecidos }
      resultados.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          cache.current.set(faltando[i], r.value)
          novos[faltando[i]] = r.value
        }
      })
      setDetalhes(novos)
    })
    return () => {
      ativo = false
    }
  }, [ids])

  const esquecer = (id) => cache.current.delete(Number(id))
  const limpar = () => cache.current.clear()
  return { detalhes, esquecer, limpar }
}
