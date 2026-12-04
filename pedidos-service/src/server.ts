import "dotenv/config";

import express, { Request, Response, NextFunction } from "express";
import pedidosRoutes from "./routes/pedidos.routes.js";
import { correlationMiddleware } from "./middlewares/correlation.middleware.js";
import { AppError } from "./errors/app.error.js";

const app = express();
app.use(express.json());
app.use(correlationMiddleware);

const PORT = process.env.PORT || 3000;
const SERVICE_NAME = "PEDIDOS";

// Rotas de Pedidos
app.use(pedidosRoutes);

// Rota não encontrada (404)
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    mensagem: "Rota não encontrada",
    codigo: "ROTA_NAO_ENCONTRADA"
  });
});

// Middleware global de tratamento de erros (sem expor stack trace)
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      mensagem: err.message,
      codigo: err.codigo
    });
    return;
  }

  // Falha de parse de JSON ou corpo inválido
  if (err.status === 400 || err instanceof SyntaxError) {
    res.status(400).json({
      mensagem: "Dados do pedido são inválidos",
      codigo: "DADOS_INVALIDOS"
    });
    return;
  }

  // Falha de banco de dados ou erro inesperado
  // Mantém erro controlado sem stack trace para o cliente (Cenário 7)
  res.status(500).json({
    mensagem: "Erro no serviço de pedidos ou falha de conexão com o banco",
    codigo: "ERRO_INTERNO"
  });
});

app.listen(PORT, () => {
  console.log(`[${SERVICE_NAME}] Rodando na porta ${PORT}`);
});

export default app;
