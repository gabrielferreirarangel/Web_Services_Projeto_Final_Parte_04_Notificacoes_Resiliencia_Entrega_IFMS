import { prisma } from "../lib/prisma.js";

export const notificacoesRepository = {
  listar() {
    return prisma.notificacao.findMany({ orderBy: { id: "asc" } });
  },

  buscarPorId(id: number) {
    return prisma.notificacao.findUnique({ where: { id } });
  },

  criar(data: { pedidoId: number; destino: string; mensagem: string }) {
    return prisma.notificacao.create({ data });
  }
};
