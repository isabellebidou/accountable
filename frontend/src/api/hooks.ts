import {
  keepPreviousData,
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Activity, Dashboard, Impact, SearchResults } from "../types";
import { api } from "./client";

// Any change can affect the dashboard and linked records, so refresh every query,
// except for a record that was just deleted and its impact counts, which would only give a 404.
function refresh(qc: QueryClient, gone?: [string, number]) {
  return qc.invalidateQueries({
    predicate: ({ queryKey: k }) =>
      !(gone && k[0] === gone[0] && k[1] === gone[1]),
  });
}

export function useList<T>(resource: string) {
  return useQuery({
    queryKey: [resource],
    queryFn: () => api.get<T[]>(`/api/${resource}`),
  });
}

export function useRecord<T>(resource: string, id: number) {
  return useQuery({
    queryKey: [resource, id],
    queryFn: () => api.get<T>(`/api/${resource}/${id}`),
  });
}

export function useSave<T>(resource: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: unknown }) =>
      id === undefined
        ? api.post<T>(`/api/${resource}`, body)
        : api.put<T>(`/api/${resource}/${id}`, body),
    onSuccess: () => refresh(qc),
  });
}

export function useRemove(resource: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.del(`/api/${resource}/${id}`),
    onSuccess: (_data, id) => refresh(qc, [resource, id]),
  });
}

export function useImpact(resource: string, id: number | null) {
  return useQuery({
    queryKey: [resource, id, "impact"],
    queryFn: () => api.get<Impact>(`/api/${resource}/${id}/impact`),
    enabled: id !== null,
    gcTime: 0,
  });
}

export function useTimeline(resource: "contacts" | "deals", id: number) {
  return useQuery({
    queryKey: [resource, id, "timeline"],
    queryFn: () => api.get<Activity[]>(`/api/${resource}/${id}/timeline`),
  });
}

/** Mark a follow-up done or not done. */
export function useMarkDone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) =>
      api.patch(`/api/activities/${id}/done`, { done }),
    onSuccess: () => refresh(qc),
  });
}

/** The date the server treats as today, so screens and tests agree. */
export function useToday(): string {
  const { data } = useQuery({
    queryKey: ["today"],
    queryFn: () => api.get<{ today: string }>("/api/health"),
    staleTime: Infinity,
  });
  return data?.today ?? "";
}

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<Dashboard>("/api/dashboard"),
  });
}

export function useSearch(text: string) {
  const q = text.trim();
  return useQuery({
    queryKey: ["search", q],
    queryFn: () =>
      api.get<SearchResults>(`/api/search?q=${encodeURIComponent(q)}`),
    enabled: q !== "",
    placeholderData: keepPreviousData,
  });
}
