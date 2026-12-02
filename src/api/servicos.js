import { http } from './cliente'

// Tamanho usado pelo mobile para trazer "todos" os itens de uma lista de apoio.
const TODOS = 1000
export const TAMANHO_PAGINA = 10

const conteudo = (pagina) => pagina?.content ?? []

export const authApi = {
  login: (matricula, senha) => http.post('/login', { matricula, senha }),
  logout: () => http.post('/logout'),
  me: () => http.get('/me'),
  registrar: (dados) => http.post('/registrar', dados),
  departamentos: () => http.get('/publico/departamentos'),
}

export const demandasApi = {
  listar: ({ pagina = 0, tamanho = TAMANHO_PAGINA, status, prioridade, idTipo, busca, ordem = 'desc' } = {}) =>
    http.get('/demanda', {
      page: pagina,
      size: tamanho,
      status,
      prioridade,
      idTipo,
      search: (busca || '').replace(/#/g, '').trim(),
      sort: [`data,${ordem}`, `idDemanda,${ordem}`],
    }),
  resumo: () => http.get('/demanda/resumo'),
  buscar: (id) => http.get(`/demanda/${id}`),
  criar: ({ titulo, descricao, prioridade, idTipo, envolvidos }) =>
    http.post('/demanda/criar', {
      titulo,
      descricao,
      prioridade,
      tipo: idTipo ? { idTipo: Number(idTipo) } : null,
      usuariosEnvolvidos: envolvidos.map((matricula) => ({ matricula: Number(matricula) })),
    }),
  editar: (id, { titulo, descricao, prioridade, idTipo }) =>
    http.put(`/demanda/${id}`, { titulo, descricao, prioridade, idTipo: idTipo ? Number(idTipo) : null }),
  alterarStatus: (id, status, justificativa) =>
    http.patch(`/demanda/${id}/status`, {
      status,
      ...(status === 'RESOLVIDA' && justificativa?.trim() ? { justificativa: justificativa.trim() } : {}),
    }),
  excluir: (id) => http.delete(`/demanda/${id}`),
  colaboradores: () => http.get('/demanda/criar', { size: TODOS }).then(conteudo),
  tipos: () => http.get('/cadastros/tipos-demanda', { size: TODOS }).then(conteudo),
}

// Aceita "EST-006", "est6" ou "#6", como no mobile.
function termoEstorno(busca) {
  const texto = (busca || '').replace(/#/g, '').trim()
  const codigo = texto.match(/^EST-?0*(\d+)$/i)
  return codigo ? codigo[1] : texto
}

export const estornosApi = {
  listar: ({ pagina = 0, tamanho = TAMANHO_PAGINA, busca, ano, mes, idDemanda } = {}) =>
    http.get('/estornos', { page: pagina, size: tamanho, search: termoEstorno(busca), ano, mes, idDemanda }),
  daDemanda: (idDemanda) => http.get('/estornos', { idDemanda, size: TODOS }).then(conteudo),
  buscar: (id) => http.get(`/estornos/${id}`),
  criar: (idDemanda, justificativa) => http.post('/estornos', { justificativa, idDemanda: Number(idDemanda) }),
  editar: (id, justificativa) => http.put(`/estornos/${id}`, { justificativa }),
  alterarStatus: (id, status) => http.patch(`/estornos/${id}/status`, { status }),
  remover: (id) => http.delete(`/estornos/${id}`),
}

export const cadastrosApi = {
  funcionarios: {
    listar: ({ pagina = 0, busca, perfil, idDepartamento }) =>
      http.get('/cadastros/funcionarios', {
        page: pagina,
        size: TAMANHO_PAGINA,
        search: busca?.trim(),
        perfil,
        idDepartamento,
      }),
    buscar: (matricula) => http.get(`/cadastros/funcionarios/${matricula}`),
    salvar: (matricula, dados) =>
      matricula
        ? http.put(`/cadastros/funcionarios/${matricula}`, dados)
        : http.post('/cadastros/funcionarios', dados),
    remover: (matricula) => http.delete(`/cadastros/funcionarios/${matricula}`),
  },
  departamentos: {
    listar: ({ pagina = 0, busca }) =>
      http.get('/cadastros/departamentos', { page: pagina, size: TAMANHO_PAGINA, search: busca?.trim() }),
    buscar: (id) => http.get(`/cadastros/departamentos/${id}`),
    salvar: (id, dados) =>
      id ? http.put(`/cadastros/departamentos/${id}`, dados) : http.post('/cadastros/departamentos', dados),
    remover: (id) => http.delete(`/cadastros/departamentos/${id}`),
  },
  tipos: {
    listar: ({ pagina = 0, busca }) =>
      http.get('/cadastros/tipos-demanda', { page: pagina, size: TAMANHO_PAGINA, search: busca?.trim() }),
    buscar: (id) => http.get(`/cadastros/tipos-demanda/${id}`),
    salvar: (id, dados) =>
      id ? http.put(`/cadastros/tipos-demanda/${id}`, dados) : http.post('/cadastros/tipos-demanda', dados),
    remover: (id) => http.delete(`/cadastros/tipos-demanda/${id}`),
  },
}

export const painelApi = {
  visaoGeral: () => http.get('/visao-geral'),
  relatorio: ({ inicio, fim, idDepartamento } = {}) => http.get('/relatorios', { inicio, fim, idDepartamento }),
}
