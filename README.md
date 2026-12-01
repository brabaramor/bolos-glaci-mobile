# Bolos da Glaci

App mobile para divulgação e encomenda de bolos artesanais, com área administrativa para a confeiteira.
Projeto Integrador – Sistema Mobile (Unisinos).

## Equipe
- Bárbara Mór da Mata: Front-end (Ionic + React)
- Igor Haag Rodrigues: UI/UX (Figma)
- Tainná Andryelli Ribeiro: Back-end (Node.js + Express)

## Estrutura
- `frontend/`: app Ionic React (mais detalhes em [`frontend/README.md`](frontend/README.md))
- `backend/`: API Node.js (TypeScript, Prisma e PostgreSQL)
- `API_CONTRACT.md`: contrato entre o app e a API

## Como rodar o front-end
Pré-requisitos: Node.js 22 ou superior e Git.

```bash
cd frontend
npm install
cp .env.example .env.local   # no PowerShell: Copy-Item .env.example .env.local
ionic serve
```

Se não tiver o Ionic CLI: `npm install -g @ionic/cli`.

### Modos de execução

**Sem back-end (padrão):** o `.env.example` já vem com `VITE_USE_MOCKS=true`, então o app roda no navegador com dados simulados sem precisar do banco ou do servidor.

**Com back-end real:** edite `frontend/.env.local` e defina:
```
VITE_USE_MOCKS=false
VITE_API_BASE_URL=http://localhost:3000/api
```

## Como rodar o back-end
Pré-requisitos: Node.js 22 ou superior e PostgreSQL.

### Instalando o PostgreSQL (Mac)
Se ainda não tiver o PostgreSQL instalado, use o Homebrew:

```bash
brew install postgresql@16
brew services start postgresql@16
```

Após instalar, crie o banco de dados:

```bash
createdb bolos_glaci
```

### Rodando o back-end

```bash
cd backend
npm install
cp .env.example .env   # editar DATABASE_URL e JWT_SECRET
npm run db:migrate     # aplica as migrations
npm run db:generate    # gera o cliente Prisma
npm run seed           # cria categorias, tamanhos e usuário admin
npm run dev            # inicia o servidor em http://localhost:3000
```

Credenciais do admin criadas pelo seed:
- E-mail: `glaci@bolosglaci.com.br`
- Senha: `admin123`

Para conectar o app ao back-end, edite `frontend/.env.local` e defina `VITE_USE_MOCKS=false`.

## Fluxo de trabalho (Git)
- `main`: versão estável
- `dev`: branch de desenvolvimento
- Funcionalidades em branches `feat/nome` (ou `fix/`, `chore/`, `docs/`) criadas a partir da `dev`
- Pull requests sempre para a `dev`
- Commits com prefixo: `feat:`, `fix:`, `chore:`, `docs:`
