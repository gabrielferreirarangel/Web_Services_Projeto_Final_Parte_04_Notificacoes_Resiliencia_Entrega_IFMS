import { prisma } from "../lib/prisma.js";

// Repository responsável pelas operações na tabela Pedido do pedidos_db
export const pedidosRepository = {
  // Lista todos os pedidos ordenados por ID crescente
  listar() {
    return prisma.pedido.findMany({ orderBy: { id: "asc" } });
  },

  // Busca pedido por ID
  buscarPorId(id: number) {
    return prisma.pedido.findUnique({ where: { id } });
  },

  // Grava o pedido confirmado no banco
  criar(data: {
    produtoId: number;
    quantidade: number;
    clienteEmail: string;
    precoUnitario: number;
    total: number;
    status?: string;
    notificacaoStatus?: string;
  }) {
    return prisma.pedido.create({
      data: {
        produtoId: data.produtoId,
        quantidade: data.quantidade,
        clienteEmail: data.clienteEmail,
        precoUnitario: data.precoUnitario,
        total: data.total,
        status: data.status || "CONFIRMADO",
        notificacaoStatus: data.notificacaoStatus || "pendente"
      }
    });
  },

  // Atualiza o status de notificação do pedido
  atualizarNotificacaoStatus(id: number, notificacaoStatus: string) {
    return prisma.pedido.update({
      where: { id },
      data: { notificacaoStatus }
    });
  }
};
