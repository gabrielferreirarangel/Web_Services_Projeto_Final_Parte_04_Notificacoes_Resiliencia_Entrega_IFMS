import "dotenv/config";

import express, { Request, Response, NextFunction } from "express";
import notificacoesRoutes from "./routes/notificacoes.routes.js";
import { correlationMiddleware } from "./middlewares/correlation.middleware.js";
import { AppError } from "./errors/app.error.js";

const app = express();
app.use(express.json());
app.use(correlationMiddleware);

const PORT = process.env.PORT || 3002;
const SERVICE_NAME = "NOTIFICACOES";

app.use(notificacoesRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    mensagem: "Rota não encontrada",
    codigo: "ROTA_NAO_ENCONTRADA"
  });
});

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      mensagem: err.message,
      codigo: err.codigo
    });
    return;
  }

  if (err.status === 400 || err instanceof SyntaxError) {
    res.status(400).json({
      mensagem: "Dados da notificação são inválidos",
      codigo: "DADOS_INVALIDOS"
    });
    return;
  }

  res.status(500).json({
    mensagem: "Erro no serviço de notificações ou falha de conexão com o banco",
    codigo: "ERRO_INTERNO"
  });
});

app.listen(PORT, () => {
  console.log(`[${SERVICE_NAME}] Rodando na porta ${PORT}`);
});

export default app;
