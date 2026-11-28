import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import Icone from './Icone'

const AvisosContext = createContext(null)
let proximoId = 1

export function AvisosProvider({ children }) {
  const [avisos, setAvisos] = useState([])

  const remover = useCallback((id) => setAvisos((lista) => lista.filter((a) => a.id !== id)), [])

  const mostrar = useCallback(
    (tipo, mensagem) => {
      const id = proximoId++
      setAvisos((lista) => [...lista.slice(-3), { id, tipo, mensagem }])
      setTimeout(() => remover(id), tipo === 'erro' ? 6000 : 3800)
    },
    [remover],
  )

  const api = useMemo(
    () => ({
      sucesso: (m) => mostrar('sucesso', m),
      erro: (m) => mostrar('erro', m),
      info: (m) => mostrar('info', m),
    }),
    [mostrar],
  )

  return (
    <AvisosContext.Provider value={api}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`aviso aviso-${a.tipo}`}>
            <Icone nome={a.tipo === 'erro' ? 'alerta' : a.tipo === 'sucesso' ? 'concluido' : 'ajuda'} tamanho={18} />
            <span>{a.mensagem}</span>
            <button type="button" onClick={() => remover(a.id)} aria-label="Fechar aviso">
              <Icone nome="fechar" tamanho={14} />
            </button>
          </div>
        ))}
      </div>
    </AvisosContext.Provider>
  )
}

export function useAvisos() {
  return useContext(AvisosContext)
}
