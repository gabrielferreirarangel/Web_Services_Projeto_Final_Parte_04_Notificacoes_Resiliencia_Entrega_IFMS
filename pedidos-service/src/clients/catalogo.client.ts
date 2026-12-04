import { ReservaEstoque } from "../types.js";
import { AppError } from "../errors/app.error.js";
import { fetchComTimeout } from "../lib/http-client.js";

// Cliente HTTP responsável por se comunicar com o catalogo-service
export async function reservarEstoque(
  produtoId: number,
  quantidade: number,
  correlationId: string
): Promise<ReservaEstoque> {
  const catalogUrl = process.env.CATALOG_URL;
  if (!catalogUrl) {
    throw new AppError("CATALOG_URL não configurada", 500, "CONFIG_INVALIDA");
  }

  const url = `${catalogUrl}/produtos/${produtoId}/reservas`;

  try {
    const resposta = await fetchComTimeout(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-correlation-id": correlationId
      },
      body: JSON.stringify({ quantidade })
    });

    const dados = await resposta.json().catch(() => null);

    if (!resposta.ok) {
      if (resposta.status >= 500) {
        throw new AppError("Serviço dependente indisponível", 502, "BAD_GATEWAY");
      }
      const mensagem = dados?.mensagem || "Falha ao reservar estoque";
      const codigo = dados?.codigo;
      throw new AppError(mensagem, resposta.status, codigo);
    }

    if (!dados || typeof dados.precoUnitario !== "number") {
      throw new AppError("Serviço dependente indisponível", 502, "BAD_GATEWAY");
    }

    return dados as ReservaEstoque;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new AppError(
        "Serviço dependente demorou para responder",
        504,
        "GATEWAY_TIMEOUT"
      );
    }

    throw new AppError("Serviço dependente indisponível", 502, "BAD_GATEWAY");
  }
}
