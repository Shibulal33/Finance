export type ApiFailure = Error & { fields?: Record<string, string> };

export async function sendJson(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    fields?: Record<string, string>;
  };

  if (response.status === 401) {
    throw new Error("Please log in again");
  }

  if (!response.ok) {
    const error = new Error(data.error || "Request failed") as ApiFailure;
    error.fields = data.fields;
    throw error;
  }

  return data;
}
