import { useEffect } from 'react'
import Icone from './Icone'

export function Modal({ aberto, titulo, subtitulo, aoFechar, children, rodape, largura = 460 }) {
  useEffect(() => {
    if (!aberto) return undefined
    const aoTeclar = (e) => e.key === 'Escape' && aoFechar?.()
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberto, aoFechar])

  if (!aberto) return null
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: largura }}>
        <div className="modal-topo">
          <div>
            <h2>{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          {aoFechar && (
            <button type="button" className="btn-icone" onClick={aoFechar} aria-label="Fechar">
              <Icone nome="fechar" tamanho={18} />
            </button>
          )}
        </div>
        <div className="modal-corpo">{children}</div>
        {rodape && <div className="modal-rodape">{rodape}</div>}
      </div>
    </div>
  )
}

export function Confirmacao({ aberto, titulo, mensagem, rotuloConfirmar = 'Confirmar', perigo, processando, aoConfirmar, aoCancelar }) {
  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      aoFechar={processando ? undefined : aoCancelar}
      rodape={
        <>
          <button type="button" className="btn btn-secundario" onClick={aoCancelar} disabled={processando}>
            Cancelar
          </button>
          <button
            type="button"
            className={`btn ${perigo ? 'btn-perigo-cheio' : 'btn-primario'}`}
            onClick={aoConfirmar}
            disabled={processando}
          >
            {processando ? 'Aguarde...' : rotuloConfirmar}
          </button>
        </>
      }
    >
      <p className="texto-modal">{mensagem}</p>
    </Modal>
  )
}
