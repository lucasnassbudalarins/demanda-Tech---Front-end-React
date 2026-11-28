# DemandaTech - Frontend Web

Versão web do **DemandaTech**, feita com **React 18 + Vite**, HTML e CSS puro.
Usa a mesma API do app Android (`DemandaTech-backend`), sem nenhuma alteração no backend ou no mobile.

---

## 1. Pré-requisitos

- **Node.js 18+** (testado com o 24)
- Backend rodando em `http://localhost:8080` (veja o README do `DemandaTech-backend`)

## 2. Rodar

Na pasta `DemandaTech-Frontend`:

```bash
npm install
npm run dev
```

Abra **http://localhost:5173**.

> A porta 5173 é fixa porque é uma das origens liberadas no CORS do backend (`app.cors.origens`).

### Como o front fala com a API

O Vite tem um proxy: o front chama `/api/...` e ele repassa para `http://localhost:8080/...`.
Para apontar para outro endereço, copie `.env.example` para `.env` e ajuste `VITE_BACKEND_URL`.

Autenticação igual à do mobile: o token devolvido no `/login` vai no cabeçalho
`Authorization: Bearer ...` e é renovado a cada resposta (o backend devolve um token novo no cabeçalho).
"Manter conectado" guarda a sessão no `localStorage`; sem ele, a sessão some ao fechar o navegador.

> Observação: a pasta tem `&` no caminho ("W&S Dev Dropbox"), o que quebra os atalhos `.cmd` do npm no Windows.
> Por isso os scripts do `package.json` chamam o Vite com `node node_modules/vite/bin/vite.js`.

## 3. Usuários de teste

| Perfil | Matrícula | Senha |
|---|---|---|
| Administradora | `20260001` | `admin123` |
| Gerente | `20260015` | `senha123` |
| Técnico de TI | `20260002` | `senha123` |
| Usuário | `20260016` | `senha123` |

## 4. Telas por perfil

| Tela | Administrador | Gerente | Funcionário (técnico) / Usuário |
|---|---|---|---|
| Login / Criar conta | ✓ | ✓ | ✓ |
| Visão geral | ✓ (todos os departamentos) | ✓ (próprio departamento) | — |
| Demandas (lista com filtros) | ✓ | ✓ | "Meus chamados" (portal) |
| Nova demanda / editar / detalhe / alterar status | ✓ | ✓ | ✓ |
| Estornos | ✓ | ✓ | ✓ |
| Cadastros | Funcionários, departamentos e tipos | Só funcionários do departamento | — |
| Relatórios | ✓ | — | — |

As regras seguem o backend: só quem criou edita/exclui a demanda; só o técnico responsável muda o status
(sem voltar); estorno só por quem criou e com a demanda resolvida.

## 5. Estrutura

```
src/
  api/          cliente HTTP, sessão (token) e serviços de cada rota da API
  auth/         contexto de login/logout
  components/   layout (menu + topo), ícones, modal, avisos e componentes de UI
  hooks/        carregamento de dados e detalhes das demandas da página
  pages/        uma página por tela
  styles/       app.css (cores herdadas do app Android)
  utils/        formatação de datas/números e regras de permissão
```

## 6. Diferenças em relação aos mockups

Alguns pontos dos mockups não existem na API atual e foram adaptados sem mexer no backend:

- **Status**: a API tem Aberta, Aguardando, Resolvida e Cancelada (não existe "Em andamento" nem "Concluída").
- **Editar envolvidos**: a API não permite alterar os envolvidos depois da criação (o mobile também não).
- **Justificativa do estorno**: o backend aceita no máximo **50** caracteres (o mockup mostrava 250).
- **"Meu vínculo", hora de abertura e permissões na lista**: a listagem da API não traz o criador nem a hora;
  o front busca o detalhe das demandas da página atual (até 10) para mostrar esses dados.
- **Sino de notificações e selo "dados demonstrativos"**: não há funcionalidade na API, então não foram incluídos.
