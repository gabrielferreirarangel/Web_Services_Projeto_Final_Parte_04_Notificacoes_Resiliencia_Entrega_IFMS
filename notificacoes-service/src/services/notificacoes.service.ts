import { notificacoesRepository } from "../repositories/notificacoes.repository.js";
import { AppError } from "../errors/app.error.js";
import { CriarNotificacaoInput } from "../types.js";

export const notificacoesService = {
  async listar() {
    return notificacoesRepository.listar();
  },

  async buscarPorId(id: number) {
    if (typeof id !== "number" || isNaN(id) || !Number.isInteger(id) || id <= 0) {
      throw new AppError("ID da notificação é inválido", 400, "DADOS_INVALIDOS");
    }

    const notificacao = await notificacoesRepository.buscarPorId(id);
    if (!notificacao) {
      throw new AppError("Notificação não encontrada", 404, "NOTIFICACAO_NAO_ENCONTRADA");
    }

    return notificacao;
  },

  async criar(dados: CriarNotificacaoInput, correlationId = "") {
    const { pedidoId, destino, mensagem } = dados || {};

    if (
      typeof pedidoId !== "number" ||
      !Number.isInteger(pedidoId) ||
      pedidoId <= 0 ||
      typeof destino !== "string" ||
      !destino.trim() ||
      typeof mensagem !== "string" ||
      !mensagem.trim()
    ) {
      console.log(
        JSON.stringify({
          service: "notificacoes",
          correlationId,
          action: "registrar_notificacao",
          pedidoId,
          status: "erro",
          motivo: "Dados da notificação são inválidos"
        })
      );
      throw new AppError("Dados da notificação são inválidos", 400, "DADOS_INVALIDOS");
    }

    const notificacao = await notificacoesRepository.criar({
      pedidoId,
      destino: destino.trim(),
      mensagem: mensagem.trim()
    });

    console.log(
      JSON.stringify({
        service: "notificacoes",
        correlationId,
        action: "registrar_notificacao",
        pedidoId,
        notificacaoId: notificacao.id,
        status: "sucesso"
      })
    );

    return notificacao;
  }
};
