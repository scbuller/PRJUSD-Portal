import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useProfile } from "@/hooks/use-profile";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ShieldAlert, UserX, AlertTriangle, Check, Plus } from "lucide-react";

type Student = {
  id: number;
  firstName: string;
  lastName: string;
  grade: number;
};

type NoContactPair = {
  id: number;
  student1Id: number;
  student2Id: number;
  student1Name: string;
  student2Name: string;
  reason: string;
  status: string;
  createdAt: string;
};

type NoContactAlert = {
  id: number;
  triggerStudentName: string;
  conflictStudentName: string;
  alertType: string;
  createdAt: string;
  acknowledged: boolean;
};

export default function NoContact() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [student1, setStudent1] = useState("");
  const [student2, setStudent2] = useState("");
  const [reason, setReason] = useState("");
  const { toast } = useToast();
  const { data: profile } = useProfile();

  const canManage = profile?.role === "site_leader" || profile?.role === "district_admin";

  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: pairs, isLoading: pairsLoading } = useQuery<NoContactPair[]>({
    queryKey: ["/api/no-contact"],
  });

  const { data: alerts, isLoading: alertsLoading } = useQuery<NoContactAlert[]>({
    queryKey: ["/api/no-contact/alerts"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { student1Id: number; student2Id: number; reason: string }) => {
      const res = await apiRequest("POST", "/api/no-contact", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/no-contact"] });
      setDialogOpen(false);
      setStudent1("");
      setStudent2("");
      setReason("");
      toast({ title: "Pair Created", description: "No-contact pair has been added." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create no-contact pair.", variant: "destructive" });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("PATCH", `/api/no-contact/${id}/deactivate`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/no-contact"] });
      toast({ title: "Pair Deactivated", description: "No-contact pair has been deactivated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to deactivate pair.", variant: "destructive" });
    },
  });

  const acknowledgeMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("PATCH", `/api/no-contact/alerts/${id}/acknowledge`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/no-contact/alerts"] });
      toast({ title: "Alert Acknowledged", description: "Safety alert has been acknowledged." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to acknowledge alert.", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!student1 || !student2 || !reason.trim()) return;
    if (student1 === student2) {
      toast({ title: "Error", description: "Student 1 and Student 2 must be different.", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      student1Id: Number(student1),
      student2Id: Number(student2),
      reason: reason.trim(),
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              No-Contact Safety
            </h1>
            <p className="text-muted-foreground">
              Manage no-contact pairs and safety alerts.
            </p>
          </div>
          {canManage && (
            <Button data-testid="button-add-pair" onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Pair
            </Button>
          )}
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add No-Contact Pair</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Student 1</label>
                <Select value={student1} onValueChange={setStudent1}>
                  <SelectTrigger data-testid="select-student1">
                    <SelectValue placeholder="Select student..." />
                  </SelectTrigger>
                  <SelectContent>
                    {students?.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.lastName}, {s.firstName} (Grade {s.grade})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Student 2</label>
                <Select value={student2} onValueChange={setStudent2}>
                  <SelectTrigger data-testid="select-student2">
                    <SelectValue placeholder="Select student..." />
                  </SelectTrigger>
                  <SelectContent>
                    {students
                      ?.filter((s) => String(s.id) !== student1)
                      .map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.lastName}, {s.firstName} (Grade {s.grade})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Reason</label>
                <Input
                  placeholder="Enter reason for no-contact order..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  data-testid="input-reason"
                />
              </div>
              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={!student1 || !student2 || !reason.trim() || student1 === student2 || createMutation.isPending}
                data-testid="button-submit-pair"
              >
                {createMutation.isPending ? (
                  <ShieldAlert className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ShieldAlert className="h-4 w-4 mr-2" />
                )}
                Create No-Contact Pair
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Tabs defaultValue="pairs">
          <TabsList>
            <TabsTrigger value="pairs" data-testid="tab-pairs">
              <UserX className="h-4 w-4 mr-1" />
              No-Contact Pairs
            </TabsTrigger>
            <TabsTrigger value="alerts" data-testid="tab-alerts">
              <AlertTriangle className="h-4 w-4 mr-1" />
              Safety Alerts
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pairs">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Active No-Contact Pairs</CardTitle>
              </CardHeader>
              <CardContent>
                {pairsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : !pairs?.length ? (
                  <p className="text-center text-muted-foreground py-8">
                    No no-contact pairs have been created yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pairs.map((pair) => (
                      <div
                        key={pair.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-md border"
                        data-testid={`row-pair-${pair.id}`}
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          <UserX className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-semibold text-sm">
                              {pair.student1Name} <span className="text-muted-foreground mx-1">&</span> {pair.student2Name}
                            </p>
                            <p className="text-xs text-muted-foreground">{pair.reason}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {pair.createdAt ? format(new Date(pair.createdAt), "MMM d, yyyy") : "N/A"}
                          </span>
                          <Badge
                            variant={pair.status === "active" ? "default" : "secondary"}
                            data-testid={`badge-status-${pair.id}`}
                          >
                            {pair.status === "active" ? "Active" : "Inactive"}
                          </Badge>
                          {canManage && pair.status === "active" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deactivateMutation.mutate(pair.id)}
                              disabled={deactivateMutation.isPending}
                              data-testid={`button-deactivate-${pair.id}`}
                            >
                              Deactivate
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Safety Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                {alertsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : !alerts?.length ? (
                  <p className="text-center text-muted-foreground py-8">
                    No safety alerts at this time.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {alerts.map((alert) => (
                      <div
                        key={alert.id}
                        className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-md border ${
                          !alert.acknowledged
                            ? "border-destructive/50 bg-destructive/5"
                            : "bg-muted/30"
                        }`}
                        data-testid={`row-alert-${alert.id}`}
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          <AlertTriangle
                            className={`h-5 w-5 ${
                              !alert.acknowledged ? "text-destructive" : "text-muted-foreground"
                            }`}
                          />
                          <div>
                            <p className="font-semibold text-sm">
                              {alert.triggerStudentName}{" "}
                              <span className="text-muted-foreground mx-1">&rarr;</span>{" "}
                              {alert.conflictStudentName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {alert.alertType}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {alert.createdAt ? format(new Date(alert.createdAt), "MMM d, yyyy") : "N/A"}
                          </span>
                          {alert.acknowledged ? (
                            <Badge variant="secondary">
                              <Check className="h-3 w-3 mr-1" />
                              Acknowledged
                            </Badge>
                          ) : (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => acknowledgeMutation.mutate(alert.id)}
                              disabled={acknowledgeMutation.isPending}
                              data-testid={`button-acknowledge-${alert.id}`}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Acknowledge
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
