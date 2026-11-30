import { useEffect, useState } from 'react'
import { authApi, cadastrosApi, demandasApi } from '../api/servicos'
import { useAuth } from '../auth/AuthContext'
import { useAvisos } from '../components/Avisos'
import Icone from '../components/Icone'
import { Confirmacao } from '../components/Modal'
import {
  BotaoIcone,
  CampoBusca,
  Cabecalho,
  Campo,
  Carregando,
  Contador,
  ErroCarregamento,
  EstadoVazio,
  Etiqueta,
  Paginacao,
  Selecao,
} from '../components/ui'
import { useAtrasado, useCarregar } from '../hooks/useCarregar'
import { doisDigitos, emailValido, plural } from '../utils/formato'
import { LISTA_PERFIS, PERFIL, ehAdmin, ehGerente, perfisAtribuiveis } from '../utils/regras'

const ABAS = {
  funcionarios: {
    rotulo: 'Funcionários',
    novo: 'Novo funcionário',
    busca: 'Buscar por matrícula ou nome',
    singular: 'funcionário',
    plural: 'funcionários',
    api: cadastrosApi.funcionarios,
    chave: (i) => i.matricula,
  },
  departamentos: {
    rotulo: 'Departamentos',
    novo: 'Novo departamento',
    busca: 'Buscar por ID ou descrição',
    singular: 'departamento',
    plural: 'departamentos',
    api: cadastrosApi.departamentos,
    chave: (i) => i.idDepartamento,
  },
  tipos: {
    rotulo: 'Tipos de demanda',
    novo: 'Novo tipo',
    busca: 'Buscar por ID ou descrição',
    singular: 'tipo de demanda',
    plural: 'tipos de demanda',
    api: cadastrosApi.tipos,
    chave: (i) => i.idTipo,
  },
}

const id2 = (valor) => (valor == null ? '—' : doisDigitos(valor))

/** Gerente não altera administradores nem outros gerentes (regra do backend). */
function protegidoParaGerente(usuario, alvo) {
  return ehGerente(usuario) && (alvo.perfil === 'ADMINISTRADOR' || alvo.perfil === 'GERENTE')
}

// ---------- Formulários ----------

function FormFuncionario({ item, usuario, departamentos, somenteLeitura, aoSalvar, aoCancelar, enviando }) {
  const novo = !item
  const proprio = item && String(item.matricula) === String(usuario.matricula)
  const [form, setForm] = useState({
    nome: item?.nome || '',
    email: item?.email || '',
    perfil: item?.perfil || 'USUARIO',
    idDepartamento: String(item?.idDepartamento ?? (ehGerente(usuario) ? usuario.idDepartamento : '')),
    senha: '',
  })
  const [tentou, setTentou] = useState(false)
  const alterar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }))

  const erros = {
    nome: form.nome.trim() ? null : 'Informe o nome completo',
    email: emailValido(form.email) ? null : 'Informe um e-mail válido, como nome@empresa.com.br.',
    idDepartamento: form.idDepartamento ? null : 'Escolha o departamento',
    senha: novo && !form.senha ? 'Informe a senha' : null,
  }
  const invalido = Object.values(erros).some(Boolean)
  const erro = (c) => (tentou || (c === 'email' && form.email && !novo) ? erros[c] : null)
  const opcoesPerfil = perfisAtribuiveis(usuario).includes(form.perfil)
    ? perfisAtribuiveis(usuario)
    : [form.perfil, ...perfisAtribuiveis(usuario)]

  function enviar(e) {
    e.preventDefault()
    setTentou(true)
    if (invalido) return
    aoSalvar({
      nome: form.nome.trim(),
      email: form.email.trim(),
      perfil: form.perfil,
      departamento: { idDepartamento: Number(form.idDepartamento) },
      ...(form.senha ? { senha: form.senha } : {}),
    })
  }

  return (
    <form onSubmit={enviar} noValidate>
      <div className="grade-campos">
        <Campo id="f-matricula" rotulo="Matrícula">
          <input id="f-matricula" value={item?.matricula ?? 'Gerada ao salvar'} disabled />
        </Campo>
        <Campo id="f-perfil" rotulo="Perfil" obrigatorio ajuda={proprio ? 'Você não pode alterar o próprio perfil.' : undefined}>
          <Selecao id="f-perfil" valor={form.perfil} aoMudar={alterar('perfil')} disabled={somenteLeitura || proprio}>
            {opcoesPerfil.map((p) => (
              <option key={p} value={p} disabled={!perfisAtribuiveis(usuario).includes(p)}>
                {PERFIL[p]}
              </option>
            ))}
          </Selecao>
        </Campo>
      </div>
      <Campo id="f-nome" rotulo="Nome completo" obrigatorio erro={erro('nome')}>
        <input id="f-nome" maxLength={100} value={form.nome} disabled={somenteLeitura} onChange={(e) => alterar('nome')(e.target.value)} />
      </Campo>
      <Campo id="f-email" rotulo="E-mail" obrigatorio erro={erro('email')}>
        <input
          id="f-email"
          type="email"
          maxLength={255}
          value={form.email}
          disabled={somenteLeitura}
          onChange={(e) => alterar('email')(e.target.value)}
        />
      </Campo>
      <Campo
        id="f-departamento"
        rotulo="Departamento"
        obrigatorio
        erro={erro('idDepartamento')}
        ajuda={ehGerente(usuario) ? 'Gerentes cadastram apenas no próprio departamento.' : undefined}
      >
        <Selecao
          id="f-departamento"
          valor={form.idDepartamento}
          aoMudar={alterar('idDepartamento')}
          disabled={somenteLeitura || ehGerente(usuario)}
        >
          <option value="">Selecione</option>
          {departamentos.map((d) => (
            <option key={d.idDepartamento} value={d.idDepartamento}>
              {d.descricao}
            </option>
          ))}
        </Selecao>
      </Campo>
      {!somenteLeitura && (
        <Campo
          id="f-senha"
          rotulo={novo ? 'Senha' : 'Nova senha'}
          obrigatorio={novo}
          erro={erro('senha')}
          ajuda="Obrigatória no cadastro. Na edição, preencha apenas para alterar."
        >
          <input
            id="f-senha"
            type="password"
            maxLength={60}
            autoComplete="new-password"
            placeholder={novo ? '' : 'Deixe em branco para manter'}
            value={form.senha}
            onChange={(e) => alterar('senha')(e.target.value)}
          />
        </Campo>
      )}
      <RodapeForm
        somenteLeitura={somenteLeitura}
        novo={novo}
        enviando={enviando}
        aoCancelar={aoCancelar}
        erro={tentou && invalido ? 'Corrija os campos destacados para salvar.' : null}
      />
    </form>
  )
}

function FormDepartamento({ item, somenteLeitura, aoSalvar, aoCancelar, enviando }) {
  const novo = !item
  const colaboradores = useCarregar(() => demandasApi.colaboradores(), [])
  const [descricao, setDescricao] = useState(item?.descricao || '')
  const [gerente, setGerente] = useState(item?.matriculaGerente ? String(item.matriculaGerente) : '')
  const [tentou, setTentou] = useState(false)
  const erro = descricao.trim() ? null : 'Informe a descrição'

  function enviar(e) {
    e.preventDefault()
    setTentou(true)
    if (erro) return
    aoSalvar({ descricao: descricao.trim(), gerente: gerente ? { matricula: Number(gerente) } : null })
  }

  return (
    <form onSubmit={enviar} noValidate>
      <Campo id="d-id" rotulo="ID">
        <input id="d-id" value={item ? id2(item.idDepartamento) : 'Gerado ao salvar'} disabled />
      </Campo>
      <Campo
        id="d-descricao"
        rotulo="Descrição"
        obrigatorio
        erro={tentou ? erro : null}
        contador={<Contador atual={descricao.length} maximo={50} />}
      >
        <input id="d-descricao" maxLength={50} value={descricao} disabled={somenteLeitura} onChange={(e) => setDescricao(e.target.value)} />
      </Campo>
      <Campo
        id="d-gerente"
        rotulo="Gerente"
        ajuda={item?.matriculaGerente ? 'O gerente pode ser trocado, mas não removido.' : 'Opcional.'}
        erro={colaboradores.erro}
      >
        <Selecao id="d-gerente" valor={gerente} aoMudar={setGerente} disabled={somenteLeitura}>
          <option value="">{colaboradores.carregando ? 'Carregando...' : 'Sem gerente'}</option>
          {(colaboradores.dados || []).map((c) => (
            <option key={c.matricula} value={c.matricula}>
              {c.nome} · {c.matricula}
            </option>
          ))}
        </Selecao>
      </Campo>
      <RodapeForm somenteLeitura={somenteLeitura} novo={novo} enviando={enviando} aoCancelar={aoCancelar} />
    </form>
  )
}

function FormTipo({ item, departamentos, somenteLeitura, aoSalvar, aoCancelar, enviando }) {
  const novo = !item
  const [descricao, setDescricao] = useState(item?.descricao || '')
  const [idDepartamento, setIdDepartamento] = useState(item?.idDepartamento ? String(item.idDepartamento) : '')
  const [tentou, setTentou] = useState(false)
  const erros = {
    descricao: descricao.trim() ? null : 'Informe a descrição',
    departamento: idDepartamento ? null : 'Escolha o departamento',
  }

  function enviar(e) {
    e.preventDefault()
    setTentou(true)
    if (erros.descricao || erros.departamento) return
    aoSalvar({ descricao: descricao.trim(), departamento: { idDepartamento: Number(idDepartamento) } })
  }

  return (
    <form onSubmit={enviar} noValidate>
      <Campo id="t-id" rotulo="ID">
        <input id="t-id" value={item ? id2(item.idTipo) : 'Gerado ao salvar'} disabled />
      </Campo>
      <Campo
        id="t-descricao"
        rotulo="Descrição"
        obrigatorio
        erro={tentou ? erros.descricao : null}
        contador={<Contador atual={descricao.length} maximo={50} />}
      >
        <input id="t-descricao" maxLength={50} value={descricao} disabled={somenteLeitura} onChange={(e) => setDescricao(e.target.value)} />
      </Campo>
      <Campo
        id="t-departamento"
        rotulo="Departamento responsável"
        obrigatorio
        erro={tentou ? erros.departamento : null}
        ajuda="Define quem atende as demandas deste tipo."
      >
        <Selecao id="t-departamento" valor={idDepartamento} aoMudar={setIdDepartamento} disabled={somenteLeitura}>
          <option value="">Selecione</option>
          {departamentos.map((d) => (
            <option key={d.idDepartamento} value={d.idDepartamento}>
              {d.descricao}
            </option>
          ))}
        </Selecao>
      </Campo>
      <RodapeForm somenteLeitura={somenteLeitura} novo={novo} enviando={enviando} aoCancelar={aoCancelar} />
    </form>
  )
}

function RodapeForm({ somenteLeitura, novo, enviando, aoCancelar, erro }) {
  if (somenteLeitura) return null
  return (
    <>
      <div className="painel-acoes">
        <button type="button" className="btn btn-secundario" onClick={aoCancelar} disabled={enviando}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primario" disabled={enviando}>
          {enviando ? 'Salvando...' : novo ? 'Cadastrar' : 'Salvar alterações'}
        </button>
      </div>
      {erro && <p className="campo-erro alinhado-direita">{erro}</p>}
    </>
  )
}

// ---------- Página ----------

export default function Cadastros() {
  const { usuario } = useAuth()
  const avisos = useAvisos()
  const admin = ehAdmin(usuario)
  const [aba, setAba] = useState('funcionarios')
  const [busca, setBusca] = useState('')
  const [perfil, setPerfil] = useState('')
  const [idDepartamento, setIdDepartamento] = useState('')
  const [pagina, setPagina] = useState(0)
  const [selecao, setSelecao] = useState(null) // { modo: 'novo'|'ver'|'editar', item }
  const [enviando, setEnviando] = useState(false)
  const [removendo, setRemovendo] = useState(null)
  const buscaAtrasada = useAtrasado(busca)
  const cfg = ABAS[aba]

  useEffect(() => setPagina(0), [aba, buscaAtrasada, perfil, idDepartamento])

  const departamentos = useCarregar(() => authApi.departamentos(), [])
  const lista = useCarregar(
    () => cfg.api.listar({ pagina, busca: buscaAtrasada, perfil, idDepartamento }).then((dados) => ({ ...dados, aba })),
    [aba, pagina, buscaAtrasada, perfil, idDepartamento],
  )
  const dadosDaAba = lista.dados?.aba === aba ? lista.dados : null

  function trocarAba(nova) {
    setAba(nova)
    setBusca('')
    setPerfil('')
    setIdDepartamento('')
    setSelecao(null)
  }

  async function salvar(dados) {
    setEnviando(true)
    const chave = selecao.item ? cfg.chave(selecao.item) : null
    try {
      const salvo = await cfg.api.salvar(chave, dados)
      if (aba === 'funcionarios') {
        avisos.sucesso(chave ? 'Funcionário atualizado.' : `Funcionário cadastrado com a matrícula ${salvo.matricula}.`)
      } else {
        avisos.sucesso(`${cfg.singular[0].toUpperCase()}${cfg.singular.slice(1)} ${chave ? 'atualizado' : 'cadastrado'}.`)
      }
      if (aba === 'departamentos') departamentos.recarregar()
      setSelecao({ modo: 'ver', item: salvo })
      lista.recarregar()
    } catch (falha) {
      avisos.erro(falha.message)
    } finally {
      setEnviando(false)
    }
  }

  async function remover() {
    setEnviando(true)
    try {
      await cfg.api.remover(cfg.chave(removendo))
      avisos.sucesso('Cadastro removido.')
      if (selecao?.item && cfg.chave(selecao.item) === cfg.chave(removendo)) setSelecao(null)
      if (aba === 'departamentos') departamentos.recarregar()
      setRemovendo(null)
      lista.recarregar()
    } catch (falha) {
      avisos.erro(falha.message)
    } finally {
      setEnviando(false)
    }
  }

  function podeAlterar(item) {
    if (aba !== 'funcionarios') return admin
    return !protegidoParaGerente(usuario, item)
  }

  function podeRemover(item) {
    if (aba !== 'funcionarios') return admin
    return podeAlterar(item) && String(item.matricula) !== String(usuario.matricula)
  }

  const itens = dadosDaAba?.content ?? []
  const total = dadosDaAba?.page?.totalElements ?? 0
  const listaDepartamentos = departamentos.dados || []
  const somenteLeitura = selecao?.modo === 'ver'
  const itemSelecionado = selecao?.item
  const tituloPainel = selecao
    ? selecao.modo === 'novo'
      ? cfg.novo
      : `${somenteLeitura ? 'Detalhes do' : 'Editar'} ${cfg.singular}`
    : ''

  const propsForm = {
    item: itemSelecionado,
    usuario,
    departamentos: listaDepartamentos,
    somenteLeitura,
    enviando,
    aoSalvar: salvar,
    aoCancelar: () => (selecao?.modo === 'editar' ? setSelecao({ modo: 'ver', item: itemSelecionado }) : setSelecao(null)),
  }

  return (
    <>
      <Cabecalho
        titulo="Administração de cadastros"
        subtitulo={
          admin
            ? 'Organize as pessoas, permissões e classificações do service desk.'
            : `Gerencie os funcionários do departamento ${usuario.departamento || ''}.`
        }
        acoes={
          (admin || aba === 'funcionarios') && (
            <button type="button" className="btn btn-primario" onClick={() => setSelecao({ modo: 'novo', item: null })}>
              <Icone nome="mais" /> {cfg.novo}
            </button>
          )
        }
      />

      {admin && (
        <div className="abas-linha" role="tablist">
          {Object.entries(ABAS).map(([chave, a]) => (
            <button
              key={chave}
              type="button"
              role="tab"
              aria-selected={aba === chave}
              className={aba === chave ? 'ativa' : ''}
              onClick={() => trocarAba(chave)}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
      )}

      <div className={`grade-com-painel ${selecao ? 'com-painel' : ''}`}>
        <div className="coluna">
          <div className="barra-filtros">
            <CampoBusca valor={busca} aoMudar={setBusca} placeholder={cfg.busca} />
            {aba === 'funcionarios' && (
              <Selecao valor={perfil} aoMudar={setPerfil} rotulo="Perfil">
                <option value="">Perfil: todos</option>
                {LISTA_PERFIS.map((p) => (
                  <option key={p} value={p}>
                    {PERFIL[p]}
                  </option>
                ))}
              </Selecao>
            )}
            {aba === 'funcionarios' && admin && (
              <Selecao valor={idDepartamento} aoMudar={setIdDepartamento} rotulo="Departamento">
                <option value="">Departamento: todos</option>
                {listaDepartamentos.map((d) => (
                  <option key={d.idDepartamento} value={d.idDepartamento}>
                    {d.descricao}
                  </option>
                ))}
              </Selecao>
            )}
          </div>

          <section className="cartao sem-respiro">
            {lista.erro ? (
              <ErroCarregamento mensagem={lista.erro} aoTentar={lista.recarregar} />
            ) : !dadosDaAba ? (
              <Carregando />
            ) : total === 0 ? (
              <EstadoVazio titulo="Nenhum registro encontrado." />
            ) : (
              <>
                <div className={`tabela-rolagem ${lista.carregando ? 'atualizando' : ''}`}>
                  <table className="tabela">
                    <thead>
                      {aba === 'funcionarios' && (
                        <tr>
                          <th>Matrícula / Nome</th>
                          <th>Perfil</th>
                          <th>Departamento</th>
                          <th className="coluna-acoes">Ações</th>
                        </tr>
                      )}
                      {aba === 'departamentos' && (
                        <tr>
                          <th>ID</th>
                          <th>Descrição</th>
                          <th>Gerente</th>
                          <th className="coluna-acoes">Ações</th>
                        </tr>
                      )}
                      {aba === 'tipos' && (
                        <tr>
                          <th>ID</th>
                          <th>Descrição</th>
                          <th>Departamento</th>
                          <th className="coluna-acoes">Ações</th>
                        </tr>
                      )}
                    </thead>
                    <tbody>
                      {itens.map((item) => {
                        const chave = cfg.chave(item)
                        const ativo = itemSelecionado && cfg.chave(itemSelecionado) === chave
                        return (
                          <tr
                            key={chave}
                            className={`clicavel ${ativo ? 'selecionada' : ''}`}
                            onClick={() => setSelecao({ modo: 'ver', item })}
                          >
                            {aba === 'funcionarios' && (
                              <>
                                <td>
                                  <span className="titulo-linha">{item.nome}</span>
                                  <span className="texto-fraco">{item.matricula}</span>
                                </td>
                                <td>
                                  <Etiqueta tom={item.perfil === 'ADMINISTRADOR' ? 'azul' : item.perfil === 'GERENTE' ? 'verde' : 'cinza'} ponto={false}>
                                    {PERFIL[item.perfil]}
                                  </Etiqueta>
                                </td>
                                <td>{item.departamento || '—'}</td>
                              </>
                            )}
                            {aba === 'departamentos' && (
                              <>
                                <td className="id-demanda">{id2(item.idDepartamento)}</td>
                                <td className="titulo-linha-inline">{item.descricao}</td>
                                <td>{item.gerente || <span className="texto-fraco">Sem gerente</span>}</td>
                              </>
                            )}
                            {aba === 'tipos' && (
                              <>
                                <td className="id-demanda">{id2(item.idTipo)}</td>
                                <td className="titulo-linha-inline">{item.descricao}</td>
                                <td>{item.departamento}</td>
                              </>
                            )}
                            <td className="coluna-acoes" onClick={(e) => e.stopPropagation()}>
                              <div className="acoes">
                                <BotaoIcone icone="olho" rotulo="Ver" onClick={() => setSelecao({ modo: 'ver', item })} />
                                <BotaoIcone
                                  icone="lapis"
                                  rotulo={podeAlterar(item) ? 'Editar' : 'Gerentes não alteram administradores ou gerentes'}
                                  disabled={!podeAlterar(item)}
                                  onClick={() => setSelecao({ modo: 'editar', item })}
                                />
                                <BotaoIcone
                                  icone="lixeira"
                                  perigo
                                  rotulo={podeRemover(item) ? 'Remover' : 'Você não pode remover este cadastro'}
                                  disabled={!podeRemover(item)}
                                  onClick={() => setRemovendo(item)}
                                />
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <Paginacao pagina={dadosDaAba.page} aoMudar={setPagina} rotulo={total === 1 ? cfg.singular : cfg.plural} />
              </>
            )}
          </section>
        </div>

        {selecao && (
          <aside className="cartao painel-lateral">
            <div className="painel-topo">
              <div>
                <h2>{tituloPainel}</h2>
                {itemSelecionado && aba === 'funcionarios' && <p>Matrícula {itemSelecionado.matricula}</p>}
                {itemSelecionado && aba !== 'funcionarios' && <p>ID {id2(cfg.chave(itemSelecionado))}</p>}
              </div>
              <button type="button" className="btn-icone" onClick={() => setSelecao(null)} aria-label="Fechar painel">
                <Icone nome="fechar" />
              </button>
            </div>

            {aba === 'funcionarios' && <FormFuncionario key={`${selecao.modo}-${itemSelecionado?.matricula}`} {...propsForm} />}
            {aba === 'departamentos' && <FormDepartamento key={`${selecao.modo}-${itemSelecionado?.idDepartamento}`} {...propsForm} />}
            {aba === 'tipos' && <FormTipo key={`${selecao.modo}-${itemSelecionado?.idTipo}`} {...propsForm} />}

            {somenteLeitura && (
              <div className="painel-acoes">
                <button type="button" className="btn btn-secundario" onClick={() => setSelecao(null)}>
                  Fechar
                </button>
                {podeAlterar(itemSelecionado) && (
                  <button type="button" className="btn btn-primario" onClick={() => setSelecao({ modo: 'editar', item: itemSelecionado })}>
                    <Icone nome="lapis" /> Editar
                  </button>
                )}
              </div>
            )}
            {somenteLeitura && podeRemover(itemSelecionado) && (
              <button type="button" className="link-perigo" onClick={() => setRemovendo(itemSelecionado)}>
                <Icone nome="lixeira" tamanho={15} /> Remover este cadastro
              </button>
            )}
            {somenteLeitura && !podeAlterar(itemSelecionado) && (
              <p className="nota">
                <Icone nome="cadeado" tamanho={14} /> Gerentes não podem alterar administradores ou outros gerentes.
              </p>
            )}
          </aside>
        )}
      </div>

      {dadosDaAba && (
        <p className="nota-rodape">{plural(total, cfg.singular + ' cadastrado', cfg.plural + ' cadastrados')}</p>
      )}

      <Confirmacao
        aberto={Boolean(removendo)}
        titulo="Remover cadastro"
        mensagem={
          removendo &&
          `${removendo.nome || removendo.descricao} será removido. Registros em uso por outros cadastros não podem ser apagados. Deseja continuar?`
        }
        rotuloConfirmar="Remover"
        perigo
        processando={enviando}
        aoConfirmar={remover}
        aoCancelar={() => setRemovendo(null)}
      />
    </>
  )
}
