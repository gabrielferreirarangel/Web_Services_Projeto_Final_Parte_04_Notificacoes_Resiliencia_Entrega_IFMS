import { pedidosRepository } from "../repositories/pedidos.repository.js";
import { reservarEstoque } from "../clients/catalogo.client.js";
import { AppError } from "../errors/app.error.js";
import { CriarPedidoInput, Pedido } from "../types.js";

// Validador simples de e-mail
function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Service contendo a orquestração e regras de negócio de Pedidos
export const pedidosService = {
  // Lista todos os pedidos convertendo Decimals do Prisma para Number
  async listar(): Promise<Pedido[]> {
    const pedidos = await pedidosRepository.listar();
    return pedidos.map((p) => ({
      id: p.id,
      produtoId: p.produtoId,
      quantidade: p.quantidade,
      clienteEmail: p.clienteEmail,
      precoUnitario: Number(p.precoUnitario),
      total: Number(p.total),
      status: p.status,
      criadoEm: p.criadoEm
    }));
  },

  // Busca pedido por ID
  async buscarPorId(id: number): Promise<Pedido> {
    if (typeof id !== "number" || isNaN(id) || id <= 0) {
      throw new AppError("ID do pedido é inválido", 400, "DADOS_INVALIDOS");
    }

    const pedido = await pedidosRepository.buscarPorId(id);
    if (!pedido) {
      throw new AppError("Pedido não encontrado", 404, "PEDIDO_NAO_ENCONTRADO");
    }

    return {
      id: pedido.id,
      produtoId: pedido.produtoId,
      quantidade: pedido.quantidade,
      clienteEmail: pedido.clienteEmail,
      precoUnitario: Number(pedido.precoUnitario),
      total: Number(pedido.total),
      status: pedido.status,
      criadoEm: pedido.criadoEm
    };
  },

  // Criação de pedido após confirmação de reserva (Seção 9 do Roteiro)
  async criarPedido(dados: CriarPedidoInput): Promise<Pedido> {
    const { produtoId, quantidade, clienteEmail } = dados || {};

    // 1. Validar campos obrigatórios
    if (
      typeof produtoId !== "number" ||
      !Number.isInteger(produtoId) ||
      produtoId <= 0 ||
      typeof quantidade !== "number" ||
      !Number.isInteger(quantidade) ||
      quantidade <= 0 ||
      typeof clienteEmail !== "string" ||
      !clienteEmail.trim() ||
      !emailValido(clienteEmail.trim())
    ) {
      throw new AppError("Dados do pedido são inválidos", 400, "DADOS_INVALIDOS");
    }

    // 2. Tentar reservar o estoque no catalogo-service via HTTP
    // REGRA FUNDAMENTAL: se a reserva falhar (400, 404, 409, 502), o erro estoura aqui
    // e nenhum registro é criado no pedidos_db.
    const reserva = await reservarEstoque(produtoId, quantidade);

    // 3. Obter preço unitário e calcular o valor total
    const precoUnitario = Number(reserva.precoUnitario);
    const total = Number((precoUnitario * quantidade).toFixed(2));

    // 4. Persistir o pedido confirmado no PostgreSQL
    const novoPedido = await pedidosRepository.criar({
      produtoId,
      quantidade,
      clienteEmail: clienteEmail.trim(),
      precoUnitario,
      total,
      status: "CONFIRMADO"
    });

    // 5. Retornar o pedido criado
    return {
      id: novoPedido.id,
      produtoId: novoPedido.produtoId,
      quantidade: novoPedido.quantidade,
      clienteEmail: novoPedido.clienteEmail,
      precoUnitario: Number(novoPedido.precoUnitario),
      total: Number(novoPedido.total),
      status: novoPedido.status,
      criadoEm: novoPedido.criadoEm
    };
  }
};
