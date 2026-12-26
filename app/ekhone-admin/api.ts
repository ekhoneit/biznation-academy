export async function api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  let response: Response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      ...rest,
      ...(json !== undefined && { body: JSON.stringify(json), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw new Error("ইন্টারনেট সংযোগ দেখুন");
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) location.reload();
  if (!response.ok) throw new Error(data.error ?? "সমস্যা হয়েছে, আবার চেষ্টা করুন");
  return data as T;
}
export const message = (error: unknown) => (error instanceof Error ? error.message : "সমস্যা হয়েছে");
