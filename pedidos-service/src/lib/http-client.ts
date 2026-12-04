export async function fetchComTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs?: number
): Promise<Response> {
  const limite = timeoutMs ?? Number(process.env.HTTP_TIMEOUT_MS || 2000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), limite);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}
