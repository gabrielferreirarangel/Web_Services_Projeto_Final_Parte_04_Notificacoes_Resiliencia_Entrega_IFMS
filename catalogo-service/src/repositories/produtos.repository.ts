import { prisma } from "../lib/prisma.js";

// Repository responsável exclusivamente pelas operações no PostgreSQL via Prisma
export const produtosRepository = {
  // Lista todos os produtos ordenados pelo ID
  listar() {
    return prisma.produto.findMany({ orderBy: { id: "asc" } });
  },

  // Busca um produto específico pelo ID
  buscarPorId(id: number) {
    return prisma.produto.findUnique({ where: { id } });
  },

  // Cria um novo produto no banco de dados
  criar(data: { nome: string; preco: number; estoque: number }) {
    return prisma.produto.create({ data });
  },

  // Atualiza o estoque persistido decrementando a quantidade reservada
  decrementarEstoque(id: number, quantidade: number) {
    return prisma.produto.update({
      where: { id },
      data: { estoque: { decrement: quantidade } }
    });
  }
};
