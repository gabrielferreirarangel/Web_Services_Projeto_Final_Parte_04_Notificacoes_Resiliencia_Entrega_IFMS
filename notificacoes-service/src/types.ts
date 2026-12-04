export interface Notificacao {
  id: number;
  pedidoId: number;
  destino: string;
  mensagem: string;
  status: string;
  criadoEm: Date | string;
}

export interface CriarNotificacaoInput {
  pedidoId: number;
  destino: string;
  mensagem: string;
}

declare global {
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}
