# GameVault

Plataforma web para gerenciamento pessoal de biblioteca de jogos integrada à **Steam Web API**, desenvolvida com foco em arquitetura limpa, testes automatizados e práticas de DevOps.

## Stack Tecnológica

- **Backend:** NestJS, TypeScript, TypeORM, PostgreSQL 16, JWT (`passport-jwt`), Swagger (`@nestjs/swagger`)
- **Frontend:** React 18, TypeScript, Vite, React Router, Axios
- **Testes:** Jest (testes unitários) + Supertest (testes de integração/E2E)
- **Containers & Orquestração:** Docker (multi-stage builds), Docker Compose, Nginx, Kubernetes
- **CI/CD:** GitHub Actions com publicação automática no Docker Hub

---

## Funcionalidades Principais

- Criação de conta e autenticação via JWT (`POST /api/auth/register`, `POST /api/auth/login`)
- Vínculo e desvínculo de perfil público da Steam (`PATCH /api/users/me/steam`)
- Sincronização da biblioteca Steam (`POST /api/library/sync`) preservando status, estrelas e reviews já cadastrados
- Cadastro manual de jogos (`POST /api/library/manual`)
- Organização por status (`BACKLOG`, `PLAYING`, `COMPLETED`, `DROPPED`), avaliação de 1 a 5 estrelas e review pessoal
- Documentação interativa via Swagger em `/api/docs` e healthcheck em `/api/health`

---

## Executando com Docker Compose (Ambiente Completo)

1. Copie o arquivo de variáveis na raiz e configure sua `STEAM_API_KEY`:
   ```powershell
   copy .env.example .env
   ```
2. Suba PostgreSQL, Backend e Frontend:
   ```powershell
   docker compose up -d --build
   ```
3. Acesse no navegador:
   - **Frontend:** http://localhost:8080
   - **Swagger API:** http://localhost:3000/api/docs
   - **Healthcheck:** http://localhost:3000/api/health

---

## Executando em Desenvolvimento Local

### 1. Banco de Dados
```powershell
docker compose up -d postgres
```

### 2. Backend
```powershell
cd backend
copy .env.example .env
npm install
npm run start:dev
```

### 3. Frontend
```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

---

## Testes Automatizados (Backend)

```powershell
cd backend

# Testes unitários
npm test

# Relatório de cobertura
npm run test:cov

# Testes de integração / E2E (requer PostgreSQL ativo)
npm run test:e2e
```

---

## CI/CD (GitHub Actions → Docker Hub)

A pipeline em [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml) executa automaticamente em `push` e `pull_request` para `main` e `develop`:
1. Build e testes unitários + E2E do backend (com serviço PostgreSQL 16)
2. Typecheck e build de produção do frontend
3. Em `push` na branch `main`, realiza o build das imagens Docker e publica no Docker Hub.

### Secrets necessários no GitHub
Em **Settings → Secrets and variables → Actions**, adicione:
- `DOCKERHUB_USERNAME`: usuário do Docker Hub
- `DOCKERHUB_TOKEN`: Access Token gerado no Docker Hub

---

## Orquestração com Kubernetes (`k8s/`)

1. Copie `k8s/secret.example.yaml` para `k8s/secret.yaml` e preencha suas credenciais.
2. Caso utilize outro usuário no Docker Hub, atualize a imagem em `k8s/backend-deployment.yaml` e `k8s/frontend-deployment.yaml` (atualmente configuradas para `gabrieltab/gamevault-backend:latest` e `gabrieltab/gamevault-frontend:latest`).
3. Aplique os manifestos:
   ```powershell
   kubectl apply -f k8s/namespace.yaml
   kubectl apply -f k8s/configmap.yaml
   kubectl apply -f k8s/secret.yaml
   kubectl apply -f k8s/postgres.yaml
   kubectl apply -f k8s/backend-deployment.yaml
   kubectl apply -f k8s/backend-service.yaml
   kubectl apply -f k8s/frontend-deployment.yaml
   kubectl apply -f k8s/frontend-service.yaml
   ```
4. Verifique os pods e serviços:
   ```powershell
   kubectl get pods,svc -n gamevault
   ```
