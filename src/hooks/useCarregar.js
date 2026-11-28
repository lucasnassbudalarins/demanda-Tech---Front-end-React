import { useCallback, useEffect, useRef, useState } from 'react'

export function useCarregar(funcao, dependencias, { ativo = true } = {}) {
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: ativo })
  const [versao, setVersao] = useState(0)
  const ultima = useRef(0)

  useEffect(() => {
    if (!ativo) {
      setEstado((e) => ({ ...e, carregando: false }))
      return
    }
    const id = ++ultima.current
    setEstado((e) => ({ ...e, erro: null, carregando: true }))
    Promise.resolve()
      .then(funcao)
      .then((dados) => {
        if (id === ultima.current) setEstado({ dados, erro: null, carregando: false })
      })
      .catch((erro) => {
        if (id === ultima.current) setEstado((e) => ({ ...e, erro: erro.message, carregando: false }))
      })
  }, [...dependencias, versao, ativo])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])
  return { ...estado, recarregar }
}

export function useAtrasado(valor, ms = 350) {
  const [atrasado, setAtrasado] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setAtrasado(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return atrasado
}
