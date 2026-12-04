# Projeto Integrador — Parte 4: Notificações, Resiliência e Entrega Final

**IFMS - TSI - Disciplina:** Web Services  
**Profª:** Larissa Nunes  
**Aluno:** Gabriel Ferreira Rangel

---

## 1. Visão Geral

Este projeto integra três microsserviços independentes em Node.js + TypeScript + Express + Prisma + PostgreSQL para simular um fluxo de pedidos com controle de estoque, notificação ao cliente, tratamento de falhas remotas e rastreamento de requisições:

- **`catalogo-service` (porta `3001`)**: gerencia produtos e estoque (`catalogo_db`). É uma **dependência crítica** na criação de pedidos — sem produto ou sem estoque, o pedido não é criado.
- **`pedidos-service` (porta `3000`)**: recebe a requisição do cliente, valida os dados, reserva o estoque no Catálogo, persiste o pedido (`pedidos_db`) e tenta notificar via Notificações.
- **`notificacoes-service` (porta `3002`)**: registra o histórico de notificações (`notificacoes_db`). É uma **dependência secundária** — se estiver fora do ar ou falhar, o pedido continua criado com `notificacaoStatus: "pendente"`.

---

## 2. Arquitetura

Cada serviço possui sua própria porta, processo e banco de dados PostgreSQL separado. A comunicação ocorre apenas via contratos HTTP REST, propagando o header `x-correlation-id`.

```text
+---------+     POST /pedidos      +-----------------+     POST /produtos/:id/reservas     +------------------+
| Cliente | ---------------------> | pedidos-service | ----------------------------------> | catalogo-service |
+---------+   (x-correlation-id)   |    (:3000)      |         (dependência crítica)       |     (:3001)      |
     ^                             +-----------------+                                     +------------------+
     |                               |            |                                                  |
     | 201 + pedido                  v            | POST /notificacoes                               v
     |                     +------------+         | (dependência secundária)               +---------------+
     +-------------------- | pedidos_db |         v                                        |  catalogo_db  |
                           +------------+  +----------------------+                        +---------------+
                                           | notificacoes-service |
                                           |       (:3002)        |
                                           +----------------------+
                                                      |
                                                      v
                                             +-----------------+
                                             | notificacoes_db |
                                             +-----------------+
```

---

## 3. Como Rodar

### 3.1. Subir o PostgreSQL com Docker

Na raiz do projeto, suba o container do banco e crie os três bancos de dados:

```bash
docker compose up -d
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE catalogo_db;"
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE pedidos_db;"
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE notificacoes_db;"
```

*(Caso utilize PostgreSQL instalado localmente sem Docker, garanta que os bancos `catalogo_db`, `pedidos_db` e `notificacoes_db` existam e ajuste a senha no `.env` de cada serviço.)*

### 3.2. Configurar variáveis de ambiente (`.env`)

Em cada pasta de serviço, copie o `.env.example` para `.env`:

- `catalogo-service/.env.example` → `catalogo-service/.env`
  ```env
  PORT=3001
  DATABASE_URL="postgresql://postgres:postgres@localhost:5432/catalogo_db"
  SIMULAR_ATRASO_MS=0
  ```
- `pedidos-service/.env.example` → `pedidos-service/.env`
  ```env
  PORT=3000
  DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pedidos_db"
  CATALOG_URL="http://localhost:3001"
  NOTIFICATION_URL="http://localhost:3002"
  HTTP_TIMEOUT_MS=2000
  ```
- `notificacoes-service/.env.example` → `notificacoes-service/.env`
  ```env
  PORT=3002
  DATABASE_URL="postgresql://postgres:postgres@localhost:5432/notificacoes_db"
  ```

### 3.3. Instalar dependências, rodar migrations e iniciar os serviços

Abra três terminais na raiz do projeto, respeitando a ordem abaixo (iniciar Catálogo e Notificações antes de Pedidos):

**Terminal 1 — Catálogo (`:3001`)**
```bash
cd catalogo-service
yarn install
yarn prisma migrate dev
yarn prisma generate
yarn seed
yarn dev
```

**Terminal 2 — Notificações (`:3002`)**
```bash
cd notificacoes-service
yarn install
yarn prisma migrate dev
yarn prisma generate
yarn dev
```

**Terminal 3 — Pedidos (`:3000`)**
```bash
cd pedidos-service
yarn install
yarn prisma migrate dev
yarn prisma generate
yarn dev
```

---

## 4. Contratos HTTP

### 4.1. `catalogo-service` (`http://localhost:3001`)

- `GET /produtos` → `200` lista todos os produtos.
- `GET /produtos/:id` → `200` retorna o produto | `400` ID inválido | `404` não encontrado.
- `POST /produtos` → `201` cria produto (`{ "nome": "Mouse", "preco": 80, "estoque": 10 }`) | `400` body inválido.
- `POST /produtos/:id/reservas` → `200` reserva estoque (`{ "quantidade": 2 }`) | `400` inválido | `404` produto inexistente | `409` estoque insuficiente.

### 4.2. `notificacoes-service` (`http://localhost:3002`)

- `POST /notificacoes` → registra tentativa de notificação.
  - **Body:**
    ```json
    {
      "pedidoId": 1,
      "destino": "aluno@estudante.ifms.edu.br",
      "mensagem": "Pedido 1 confirmado"
    }
    ```
  - **Resposta `201 Created`:**
    ```json
    {
      "id": 1,
      "pedidoId": 1,
      "destino": "aluno@estudante.ifms.edu.br",
      "mensagem": "Pedido 1 confirmado",
      "status": "enviada",
      "criadoEm": "2026-12-04T02:15:00.000Z"
    }
    ```
  - **Resposta `400 Bad Request`:** `{ "mensagem": "Dados da notificação são inválidos", "codigo": "DADOS_INVALIDOS" }`
- `GET /notificacoes` → `200` histórico de notificações.
- `GET /notificacoes/:id` → `200` notificação | `404` não encontrada.

### 4.3. `pedidos-service` (`http://localhost:3000`)

- `POST /pedidos` → cria pedido após validar body e reservar estoque no Catálogo; em seguida tenta registrar notificação.
  - **Body:**
    ```json
    {
      "produtoId": 1,
      "quantidade": 2,
      "clienteEmail": "aluno@estudante.ifms.edu.br"
    }
    ```
  - **Resposta `201 Created` (caminho feliz):**
    ```json
    {
      "id": 1,
      "produtoId": 1,
      "quantidade": 2,
      "clienteEmail": "aluno@estudante.ifms.edu.br",
      "precoUnitario": 4500,
      "total": 9000,
      "status": "CONFIRMADO",
      "notificacaoStatus": "enviada",
      "criadoEm": "2026-12-04T02:15:00.000Z"
    }
    ```
  - **Resposta `201 Created` (quando Notificações está fora do ar):** mesmo corpo acima com `"notificacaoStatus": "pendente"`.
- `GET /pedidos` → `200` lista pedidos persistidos.
- `GET /pedidos/:id` → `200` retorna o pedido | `404` não encontrado.

### 4.4. Códigos HTTP tratados

| Código | Significado |
|---|---|
| `200` | Consulta ou reserva realizada com sucesso |
| `201` | Recurso criado com sucesso (inclusive pedido com `notificacaoStatus: "pendente"`) |
| `400` | Body ou ID inválido |
| `404` | Produto, pedido ou notificação não encontrada |
| `409` | Estoque insuficiente |
| `502` | Serviço dependente (Catálogo) indisponível / conexão recusada |
| `504` | Serviço dependente (Catálogo) excedeu `HTTP_TIMEOUT_MS` |

---

## 5. Testes (Matriz de Sucesso e Falha)

Os cenários abaixo podem ser reproduzidos com Thunder Client, Postman, Insomnia ou `curl`:

| # | Teste | Resultado Esperado |
|---|---|---|
| 1 | `POST /pedidos` válido | `201` + pedido + `notificacaoStatus: "enviada"` |
| 2 | `POST /pedidos` com body incompleto | `400` (não chama outros serviços) |
| 3 | `POST /pedidos` com produto inexistente | `404` (pedido não criado) |
| 4 | `POST /pedidos` com quantidade acima do estoque | `409` (pedido não criado) |
| 5 | Parar Catálogo (`:3001`) e enviar `POST /pedidos` | `502` (`"Serviço dependente indisponível"`) e pedido não criado |
| 6 | Simular Catálogo lento e enviar `POST /pedidos` | `504` (`"Serviço dependente demorou para responder"`) e pedido não criado |
| 7 | Parar Notificações (`:3002`) e enviar `POST /pedidos` válido | `201` + pedido persistido + `notificacaoStatus: "pendente"` |
| 8 | Reiniciar `pedidos-service` e chamar `GET /pedidos` | Pedidos anteriores continuam persistidos |
| 9 | Chamar `GET /notificacoes` | Histórico de notificações persistido |
| 10 | Buscar o `correlationId` nos logs dos serviços | Mesmo ID aparece nos logs de Pedidos, Catálogo e Notificações |

### Como reproduzir os cenários de falha

- **Reproduzir `502 Bad Gateway`:** pare o processo do `catalogo-service` (`Ctrl+C` no terminal 1) e faça `POST http://localhost:3000/pedidos`.
- **Reproduzir `504 Gateway Timeout`:** no `catalogo-service/.env`, defina `SIMULAR_ATRASO_MS=3000` (maior que `HTTP_TIMEOUT_MS=2000` do `pedidos-service`), reinicie o `catalogo-service` e faça `POST http://localhost:3000/pedidos`. Após o teste, volte `SIMULAR_ATRASO_MS=0`.
- **Reproduzir `notificacaoStatus: "pendente"`:** pare o `notificacoes-service` (`Ctrl+C` no terminal 2) e faça um `POST http://localhost:3000/pedidos` válido. O pedido será criado normalmente com `201` e `notificacaoStatus: "pendente"`.

---

## 6. Observabilidade (`x-correlation-id` e Logs)

Em toda requisição recebida, o middleware de correlação lê o header `x-correlation-id` (ou gera um UUID com `randomUUID()` caso não venha na requisição) e o devolve no header da resposta HTTP. O `pedidos-service` propaga esse mesmo header ao chamar `catalogo-service` e `notificacoes-service`.

Para rastrear um pedido de ponta a ponta:
1. Copie o valor do header `x-correlation-id` retornado na resposta do `POST /pedidos`.
2. Procure esse ID nos logs JSON dos terminais dos três serviços.

Exemplo de fluxo rastreado para um pedido:

```json
{"service":"catalogo","correlationId":"a8f2c1b0-...","action":"reservar_estoque","produtoId":1,"quantidade":1,"status":"sucesso"}
{"service":"pedidos","correlationId":"a8f2c1b0-...","action":"reservar_estoque","produtoId":1,"quantidade":1,"status":"sucesso"}
{"service":"pedidos","correlationId":"a8f2c1b0-...","action":"criar_pedido","pedidoId":1,"status":"sucesso"}
{"service":"notificacoes","correlationId":"a8f2c1b0-...","action":"registrar_notificacao","pedidoId":1,"notificacaoId":1,"status":"sucesso"}
{"service":"pedidos","correlationId":"a8f2c1b0-...","action":"enviar_notificacao","pedidoId":1,"status":"enviada"}
```
