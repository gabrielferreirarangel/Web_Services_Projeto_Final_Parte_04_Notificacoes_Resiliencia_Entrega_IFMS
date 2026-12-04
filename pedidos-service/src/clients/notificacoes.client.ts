import { fetchComTimeout } from "../lib/http-client.js";

export async function enviarNotificacao(
  pedidoId: number,
  destino: string,
  correlationId: string
): Promise<Response> {
  const notificationUrl = process.env.NOTIFICATION_URL;
  if (!notificationUrl) {
    throw new Error("NOTIFICATION_URL não configurada");
  }

  return fetchComTimeout(`${notificationUrl}/notificacoes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-correlation-id": correlationId
    },
    body: JSON.stringify({
      pedidoId,
      destino,
      mensagem: `Pedido ${pedidoId} confirmado`
    })
  });
}
