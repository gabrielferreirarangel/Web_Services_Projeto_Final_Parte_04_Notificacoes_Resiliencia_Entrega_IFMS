import { ReservaEstoque } from "../types.js";
import { AppError } from "../errors/app.error.js";

const CATALOG_URL = process.env.CATALOG_URL || "http://localhost:3001";

// Cliente HTTP responsável por se comunicar com o catalogo-service
export async function reservarEstoque(
  produtoId: number,
  quantidade: number
): Promise<ReservaEstoque> {
  const url = `${CATALOG_URL}/produtos/${produtoId}/reservas`;

  try {
    const resposta = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ quantidade })
    });

    const dados = await resposta.json().catch(() => null);

    // Se o catálogo retornou erro (ex: 400, 404, 409), repassamos exatamente
    if (!resposta.ok) {
      const mensagem = dados?.mensagem || "Falha ao reservar estoque";
      const codigo = dados?.codigo;
      throw new AppError(mensagem, resposta.status, codigo);
    }

    return dados as ReservaEstoque;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    // Se o serviço do catálogo estiver desligado ou inacessível, retorna 502
    throw new AppError("Catálogo indisponível", 502, "CATALOGO_INDISPONIVEL");
  }
}
