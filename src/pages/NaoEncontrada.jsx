import { Link } from 'react-router-dom'
import { EstadoVazio } from '../components/ui'

export default function NaoEncontrada() {
  return (
    <div className="cartao">
      <EstadoVazio
        titulo="Página não encontrada."
        texto="O endereço acessado não existe ou foi removido."
        acao={
          <Link to="/" className="btn btn-primario">
            Voltar ao início
          </Link>
        }
      />
    </div>
  )
}
