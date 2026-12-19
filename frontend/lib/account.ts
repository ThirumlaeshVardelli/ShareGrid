import type { Role } from "@/components/workspace";
export type Account = {
  id: string;
  name: string;
  email: string;
  role: Role;
  bookmarks: string[];
  institution: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | null;
};
export class ApiError extends Error {
  constructor(public status: number) {
    super("Request failed");
  }
}
let renewing: Promise<Response> | undefined;
function request(path: string, method: string, data?: unknown, key?: string) {
  return fetch("/api/v1/" + path, {
    method,
    cache: "no-store",
    headers: {
      ...(data instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      "X-ShareGrid": "1",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: data instanceof FormData ? data : JSON.stringify(data),
    signal: AbortSignal.timeout(data instanceof FormData ? 60000 : 15000),
  });
}
export async function api<T = void>(
  path: string,
  method = "GET",
  data?: unknown,
  key?: string,
): Promise<T> {
  let response = await request(path, method, data, key);
  if (response.status === 401 && !path.startsWith("auth/")) {
    const refresh = async () => {
      if ((await request("me", "GET")).ok) return true;
      renewing ??= request("auth/refresh", "POST").finally(() => {
        renewing = undefined;
      });
      return (await renewing).ok;
    };
    const ok = navigator.locks
      ? await navigator.locks.request("sg-refresh", refresh)
      : await refresh();
    if (ok) response = await request(path, method, data, key);
  }
  if (!response.ok) throw new ApiError(response.status);
  return response.headers.get("content-type")?.includes("application/json")
    ? response.json()
    : (undefined as T);
}
export function message(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401)
      return "Check your email address and password, then try again.";
    if (error.status === 403) return "Verify your email before signing in.";
    if (error.status === 409)
      return "That address is registered. Sign in or reset your password.";
    if (error.status === 400)
      return "Check the fields or request a fresh email link.";
    if (error.status === 429)
      return "Too many attempts. Please wait ten minutes before trying again.";
    if (error.status === 503)
      return "Email delivery is unavailable. Try again later.";
  }
  return "We couldn’t reach ShareGrid. Please try again.";
}
