import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { accountArea } from "./accountArea";

export async function request(area, token, path = "", body) {
  const response = await fetch(import.meta.env.VITE_SERVER_API_URL + "/" + area + "/account" + path, {
    method: body ? "PUT" : "GET",
    headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(result?.message || "Unable to reach your account. Please try again.");
    error.status = response.status;
    throw error;
  }
  return result;
}

// The header, dashboard and profile share a single request scoped to this account.
export function useAccount() {
  const { role, token, userId } = useSelector(state => state.auth);
  const area = accountArea(role);
  const key = ["account", area, userId];
  const query = useQuery({
    queryKey: key,
    queryFn: () => request(area, token),
    enabled: Boolean(token && userId),
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  return { ...query, area, key, token, userId, role };
}
