export interface Pedido {
  id: number;
  produtoId: number;
  quantidade: number;
  clienteEmail: string;
  precoUnitario: number;
  total: number;
  status: string;
  notificacaoStatus: string;
  criadoEm?: Date | string;
}

export interface ReservaEstoque {
  produtoId: number;
  reservado: number;
  precoUnitario: number;
  estoqueRestante: number;
}

export interface CriarPedidoInput {
  produtoId: number;
  quantidade: number;
  clienteEmail: string;
}

export interface ApiError {
  mensagem: string;
  codigo?: string;
}

declare global {
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}
