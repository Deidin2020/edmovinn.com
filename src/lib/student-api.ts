import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { WEBSITE_API_ORIGIN } from "./website-api";

export class WebsiteApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}
export type TenantUser = {
  id: number;
  name: string;
  email: string;
  phone: string;
  university?: string;
  nationality?: string;
  address?: string;
  date_of_birth?: string;
};
export type TenantSession = { user: TenantUser; csrf: string };

export async function websiteRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    csrf?: string;
    signal?: AbortSignal | undefined;
  } = {},
): Promise<T> {
  if (!/^\/(public|tenant)\/[a-z0-9/?=&%_.+-]+$/i.test(path) || path.includes(".."))
    throw new Error("Invalid website path");
  const headers = new Headers({ Accept: "application/json" });
  const multipart = options.body instanceof FormData;
  if (options.body !== undefined && !multipart) headers.set("Content-Type", "application/json");
  if (options.csrf) headers.set("X-CSRF-Token", options.csrf);
  let response: Response;
  try {
    response = await fetch(`${WEBSITE_API_ORIGIN}/api/v1${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      headers,
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(20000)])
        : AbortSignal.timeout(20000),
      ...(options.body === undefined
        ? {}
        : { body: multipart ? (options.body as FormData) : JSON.stringify(options.body) }),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new WebsiteApiError(0, "Unable to connect. Please try again.");
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok)
    throw new WebsiteApiError(
      response.status,
      payload?.error?.message || "Unable to complete the request. Please try again.",
      payload?.error?.fields ?? {},
    );
  if (!payload || !("data" in payload))
    throw new WebsiteApiError(502, "The service returned an invalid response. Please try again.");
  return payload.data as T;
}

export const tenantSessionQuery = () =>
  queryOptions({
    queryKey: ["tenant-session"],
    retry: false,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await websiteRequest<TenantSession>("/tenant/me", { signal });
      } catch (error) {
        if (error instanceof WebsiteApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
export function useTenantSession() {
  return useQuery({ ...tenantSessionQuery(), enabled: typeof window !== "undefined" });
}
export async function logoutTenant(client: QueryClient) {
  const session = await client.fetchQuery(tenantSessionQuery());
  if (session) await websiteRequest("/tenant/logout", { method: "POST", csrf: session.csrf });
  await client.cancelQueries();
  client.removeQueries({
    predicate: (q) =>
      q.queryKey[0] === "tenant" ||
      q.queryKey[0] === "student-portal" ||
      q.queryKey[0] === "booking-account",
  });
  client.setQueryData(["tenant-session"], null);
}
export const authOptionsQuery = () =>
  queryOptions({
    queryKey: ["tenant-auth-options"],
    retry: 1,
    staleTime: 60000,
    queryFn: ({ signal }) =>
      websiteRequest<{ google: boolean; password_reset: boolean }>("/tenant/auth-options", {
        signal,
      }),
  });
