import { pedidosRepository } from "../repositories/pedidos.repository.js";
import { reservarEstoque } from "../clients/catalogo.client.js";
import { enviarNotificacao } from "../clients/notificacoes.client.js";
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
      notificacaoStatus: p.notificacaoStatus,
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
      notificacaoStatus: pedido.notificacaoStatus,
      criadoEm: pedido.criadoEm
    };
  },

  // Criação de pedido após confirmação de reserva
  async criarPedido(dados: CriarPedidoInput, correlationId = ""): Promise<Pedido> {
    const { produtoId, quantidade, clienteEmail } = dados || {};

    // 1. Validar campos obrigatórios (se inválido, não chama outros serviços)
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
      console.log(
        JSON.stringify({
          service: "pedidos",
          correlationId,
          action: "validar_pedido",
          status: "erro",
          motivo: "Dados do pedido são inválidos"
        })
      );
      throw new AppError("Dados do pedido são inválidos", 400, "DADOS_INVALIDOS");
    }

    // 2. Reservar estoque no catalogo-service via HTTP (dependência crítica)
    let reserva;
    try {
      reserva = await reservarEstoque(produtoId, quantidade, correlationId);
      console.log(
        JSON.stringify({
          service: "pedidos",
          correlationId,
          action: "reservar_estoque",
          produtoId,
          quantidade,
          status: "sucesso"
        })
      );
    } catch (error) {
      const statusCode = error instanceof AppError ? error.statusCode : 500;
      const motivo = error instanceof Error ? error.message : "Erro ao reservar estoque";
      console.log(
        JSON.stringify({
          service: "pedidos",
          correlationId,
          action: "reservar_estoque",
          produtoId,
          quantidade,
          status: "erro",
          statusCode,
          motivo
        })
      );
      throw error;
    }

    // 3. Obter preço unitário, calcular total e persistir o pedido antes de notificar
    const precoUnitario = Number(reserva.precoUnitario);
    const total = Number((precoUnitario * quantidade).toFixed(2));

    const novoPedido = await pedidosRepository.criar({
      produtoId,
      quantidade,
      clienteEmail: clienteEmail.trim(),
      precoUnitario,
      total,
      status: "CONFIRMADO",
      notificacaoStatus: "pendente"
    });

    console.log(
      JSON.stringify({
        service: "pedidos",
        correlationId,
        action: "criar_pedido",
        pedidoId: novoPedido.id,
        status: "sucesso"
      })
    );

    // 4. Tentar registrar notificação (dependência secundária — falha NÃO apaga o pedido)
    let notificacaoStatus = "enviada";
    try {
      const resposta = await enviarNotificacao(
        novoPedido.id,
        novoPedido.clienteEmail,
        correlationId
      );
      if (!resposta.ok) {
        notificacaoStatus = "pendente";
      }
    } catch {
      notificacaoStatus = "pendente";
    }

    if (notificacaoStatus === "enviada") {
      await pedidosRepository.atualizarNotificacaoStatus(novoPedido.id, "enviada");
    }

    console.log(
      JSON.stringify({
        service: "pedidos",
        correlationId,
        action: "enviar_notificacao",
        pedidoId: novoPedido.id,
        status: notificacaoStatus
      })
    );

    // 5. Retornar o pedido criado com notificacaoStatus
    return {
      id: novoPedido.id,
      produtoId: novoPedido.produtoId,
      quantidade: novoPedido.quantidade,
      clienteEmail: novoPedido.clienteEmail,
      precoUnitario: Number(novoPedido.precoUnitario),
      total: Number(novoPedido.total),
      status: novoPedido.status,
      notificacaoStatus,
      criadoEm: novoPedido.criadoEm
    };
  }
};
