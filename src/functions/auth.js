import config from "../config";

export async function authRequest(path, method, body) {
  const response = await fetch(`${config.apiUrl}/users/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(
      data?.error ||
        data?.message ||
        `Request failed: ${response.status} ${response.statusText}`
    );
  }
}
