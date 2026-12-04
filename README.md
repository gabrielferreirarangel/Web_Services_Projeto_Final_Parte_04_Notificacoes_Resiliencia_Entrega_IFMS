# Projeto Integrador — Parte 4: Notificações, Resiliência e Entrega Final

**IFMS - TSI - Web Services**  
**Profª:** Larissa Nunes | **Aluno:** Gabriel Ferreira Rangel

## 1. Visão Geral

Sistema distribuído com três serviços independentes comunicando-se via HTTP:

- **`catalogo-service` (`:3001`)**: gerencia produtos e estoque (`catalogo_db`). É dependência crítica na criação de pedidos.
- **`pedidos-service` (`:3000`)**: valida e cria pedidos (`pedidos_db`), reserva estoque no Catálogo e solicita notificação.
- **`notificacoes-service` (`:3002`)**: registra notificações (`notificacoes_db`). É dependência secundária — se falhar, o pedido continua criado com `notificacaoStatus: "pendente"`.

## 2. Arquitetura

```text
Cliente -> POST /pedidos -> pedidos-service (:3000) -> pedidos_db
                               |              |
             POST /reservas    v              v  POST /notificacoes
                  catalogo-service (:3001)   notificacoes-service (:3002)
                         |                           |
                         v                           v
                    catalogo_db               notificacoes_db
```

## 3. Como Rodar

### Subir PostgreSQL e criar bancos
```bash
docker compose up -d
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE catalogo_db;"
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE pedidos_db;"
docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE notificacoes_db;"
```

### Configurar `.env`
Copie o arquivo `.env.example` para `.env` dentro de `catalogo-service/`, `pedidos-service/` e `notificacoes-service/`.

### Iniciar os serviços (3 terminais, nesta ordem)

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

## 4. Contratos

### Catálogo (`:3001`)
- `GET /produtos` (`200`) | `GET /produtos/:id` (`200`, `400`, `404`)
- `POST /produtos` (`201`, `400`)
- `POST /produtos/:id/reservas` — body: `{"quantidade": 2}` (`200`, `400`, `404`, `409`)

### Notificações (`:3002`)
- `POST /notificacoes` (`201`, `400`) — body:
  ```json
  { "pedidoId": 1, "destino": "aluno@estudante.ifms.edu.br", "mensagem": "Pedido 1 confirmado" }
  ```
- `GET /notificacoes` (`200`) | `GET /notificacoes/:id` (`200`, `404`)

### Pedidos (`:3000`)
- `POST /pedidos` (`201`, `400`, `404`, `409`, `502`, `504`) — body:
  ```json
  { "produtoId": 1, "quantidade": 2, "clienteEmail": "aluno@estudante.ifms.edu.br" }
  ```
  - Resposta `201` (sucesso): pedido com `"notificacaoStatus": "enviada"`.
  - Resposta `201` (Notificações fora do ar): pedido salvo com `"notificacaoStatus": "pendente"`.
- `GET /pedidos` (`200`) | `GET /pedidos/:id` (`200`, `404`)

## 5. Testes

| # | Teste | Esperado |
|---|---|---|
| 1 | `POST /pedidos` válido | `201` + pedido + `notificacaoStatus: "enviada"` |
| 2 | Body incompleto | `400` |
| 3 | Produto inexistente | `404` |
| 4 | Quantidade acima do estoque | `409` |
| 5 | Parar Catálogo (`:3001`) | `502` e pedido não criado |
| 6 | Simular Catálogo lento | `504` e pedido não criado |
| 7 | Parar Notificações (`:3002`) | `201` + `notificacaoStatus: "pendente"` |
| 8 | `GET /pedidos` após restart | dados continuam |
| 9 | `GET /notificacoes` | histórico persistido |
| 10 | Buscar `correlationId` nos logs | mesmo ID nos serviços envolvidos |

**Como reproduzir as falhas:**
- **`502`:** pare o `catalogo-service` (`Ctrl+C`) e envie `POST /pedidos`.
- **`504`:** ajuste `SIMULAR_ATRASO_MS=3000` no `catalogo-service/.env` (maior que `HTTP_TIMEOUT_MS=2000`), reinicie o Catálogo e envie `POST /pedidos`. Depois volte para `0`.
- **`pendente`:** pare o `notificacoes-service` (`Ctrl+C`) e envie um `POST /pedidos` válido.

## 6. Observabilidade

Todas as requisições propagam o header `x-correlation-id` (gerado automaticamente quando não enviado). Copie o valor do header na resposta do `POST /pedidos` e busque nos logs JSON dos terminais:

```json
{"service":"catalogo","correlationId":"a8f2...","action":"reservar_estoque","produtoId":1,"quantidade":1,"status":"sucesso"}
{"service":"pedidos","correlationId":"a8f2...","action":"criar_pedido","pedidoId":1,"status":"sucesso"}
{"service":"notificacoes","correlationId":"a8f2...","action":"registrar_notificacao","pedidoId":1,"notificacaoId":1,"status":"sucesso"}
```
