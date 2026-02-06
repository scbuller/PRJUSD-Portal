import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type InsertIntervention } from "@shared/schema";

interface InterventionFilters {
  studentId?: number;
  incidentId?: number;
}

export function useInterventions(filters?: InterventionFilters) {
  return useQuery({
    queryKey: [api.interventions.list.path, filters],
    queryFn: async () => {
      let url = api.interventions.list.path;
      if (filters) {
        const params = new URLSearchParams();
        if (filters.studentId) params.append("studentId", filters.studentId.toString());
        if (filters.incidentId) params.append("incidentId", filters.incidentId.toString());
        url += `?${params.toString()}`;
      }

      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch interventions");
      return api.interventions.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateIntervention() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertIntervention) => {
      const res = await fetch(api.interventions.create.path, {
        method: api.interventions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create intervention");
      return api.interventions.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.interventions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.analytics.dashboard.path] });
    },
  });
}
