import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertIncident, type Incident } from "@shared/schema";

interface IncidentFilters {
  studentId?: number;
  type?: string;
}

export function useIncidents(filters?: IncidentFilters) {
  return useQuery({
    queryKey: [api.incidents.list.path, filters],
    queryFn: async () => {
      let url = api.incidents.list.path;
      if (filters) {
        const params = new URLSearchParams();
        if (filters.studentId) params.append("studentId", filters.studentId.toString());
        if (filters.type) params.append("type", filters.type);
        url += `?${params.toString()}`;
      }
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch incidents");
      return api.incidents.list.responses[200].parse(await res.json());
    },
  });
}

export function useIncident(id: number) {
  return useQuery({
    queryKey: [api.incidents.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.incidents.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch incident");
      return api.incidents.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateIncident() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertIncident) => {
      const res = await fetch(api.incidents.create.path, {
        method: api.incidents.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create incident");
      return api.incidents.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.incidents.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.analytics.dashboard.path] });
    },
  });
}
