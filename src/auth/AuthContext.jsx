import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { EVENTO_SESSAO_EXPIRADA } from '../api/cliente'
import { authApi } from '../api/servicos'
import { sessao } from '../api/sessao'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => sessao.usuario())
  const [validando, setValidando] = useState(() => Boolean(sessao.token()))
  const [aviso, setAviso] = useState(null)

  useEffect(() => {
    if (!sessao.token()) return
    authApi
      .me()
      .then((dados) => {
        sessao.atualizarUsuario(dados)
        setUsuario(dados)
      })
      .catch(() => {
      })
      .finally(() => setValidando(false))
  }, [])

  useEffect(() => {
    const aoExpirar = (evento) => {
      sessao.encerrar()
      setUsuario(null)
      setAviso(evento.detail || 'Sessão expirada. Entre novamente.')
    }
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar)
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar)
  }, [])

  const entrar = useCallback(async (matricula, senha, manter) => {
    const resposta = await authApi.login(Number(matricula), senha)
    const { token, ...dados } = resposta
    sessao.iniciar(dados, token, manter)
    setAviso(null)
    setUsuario(dados)
    return dados
  }, [])

  const sair = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
    }
    sessao.encerrar()
    setUsuario(null)
  }, [])

  const valor = useMemo(
    () => ({ usuario, validando, aviso, limparAviso: () => setAviso(null), entrar, sair }),
    [usuario, validando, aviso, entrar, sair],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
