import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Laptop, Users, Search, ArrowRightLeft, Scan } from "lucide-react";
import { format } from "date-fns";

type DeviceAssignment = {
  id: number;
  assetId: number;
  assignedToUserId: number | null;
  assignedToStudentId: number | null;
  assignedByUserId: number | null;
  assignedByName: string | null;
  assignmentType: string;
  status: string;
  checkoutDate: string;
  expectedReturnDate: string | null;
  actualReturnDate: string | null;
  checkoutCondition: string | null;
  returnCondition: string | null;
  notes: string | null;
  createdAt: string;
};

type BatchSession = {
  id: number;
  sessionType: string;
  siteId: number | null;
  conductedByUserId: number | null;
  conductedByName: string | null;
  status: string;
  totalScanned: number;
  successCount: number;
  errorCount: number;
  notes: string | null;
  startedAt: string;
  completedAt: string | null;
};

export default function ItDeviceAssignments() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [batchType, setBatchType] = useState("checkout");
  const [batchNotes, setBatchNotes] = useState("");

  const { data: assignments = [], isLoading: assignmentsLoading } = useQuery<DeviceAssignment[]>({
    queryKey: ["/api/it/device-assignments"],
  });

  const { data: batches = [], isLoading: batchesLoading } = useQuery<BatchSession[]>({
    queryKey: ["/api/it/batch-sessions"],
  });

  const createBatchMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/batch-sessions", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/batch-sessions"] });
      setBatchDialogOpen(false);
      setBatchNotes("");
      toast({ title: "Batch session created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const activeAssignments = assignments.filter((a) => a.status === "active");

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Device Assignments</h1>
          <p className="text-muted-foreground mt-1">Manage device checkouts, returns, and batch operations</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900"><Laptop className="h-5 w-5 text-blue-600 dark:text-blue-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-active-assignments">{activeAssignments.length}</p>
                  <p className="text-sm text-muted-foreground">Active Assignments</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-green-100 dark:bg-green-900"><ArrowRightLeft className="h-5 w-5 text-green-600 dark:text-green-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-assignments">{assignments.length}</p>
                  <p className="text-sm text-muted-foreground">Total Assignments</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-purple-100 dark:bg-purple-900"><Scan className="h-5 w-5 text-purple-600 dark:text-purple-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-batch-count">{batches.length}</p>
                  <p className="text-sm text-muted-foreground">Batch Sessions</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="assignments">
          <TabsList>
            <TabsTrigger value="assignments" data-testid="tab-assignments">Assignments</TabsTrigger>
            <TabsTrigger value="batches" data-testid="tab-batches">Batch Operations</TabsTrigger>
          </TabsList>

          <TabsContent value="assignments" className="space-y-4 mt-4">
            <Card>
              <CardContent className="pt-6">
                {assignmentsLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : assignments.length === 0 ? (
                  <div className="text-center py-8"><Laptop className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No device assignments yet</p></div>
                ) : (
                  <div className="space-y-2">
                    {assignments.map((a) => (
                      <div key={a.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`assignment-row-${a.id}`}>
                        <Laptop className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">Asset #{a.assetId}</span>
                            <Badge variant="outline" className="text-xs capitalize">{a.assignmentType}</Badge>
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-xs text-muted-foreground">Checked out: {format(new Date(a.checkoutDate), "MMM d, yyyy")}</span>
                            {a.assignedByName && <span className="text-xs text-muted-foreground">by {a.assignedByName}</span>}
                          </div>
                        </div>
                        <Badge variant={a.status === "active" ? "default" : "secondary"}>{a.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="batches" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-batch"><Plus className="h-4 w-4 mr-2" />New Batch Session</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Start Batch Session</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="text-sm font-medium">Session Type</label>
                      <Select value={batchType} onValueChange={setBatchType}>
                        <SelectTrigger data-testid="select-batch-type"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="checkout">Batch Checkout</SelectItem>
                          <SelectItem value="checkin">Batch Check-in</SelectItem>
                          <SelectItem value="audit">Batch Audit</SelectItem>
                          <SelectItem value="transfer">Batch Transfer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Notes</label>
                      <Textarea value={batchNotes} onChange={(e) => setBatchNotes(e.target.value)} rows={2} data-testid="input-batch-notes" />
                    </div>
                    <Button className="w-full" onClick={() => createBatchMutation.mutate({ sessionType: batchType, notes: batchNotes || null })} disabled={createBatchMutation.isPending} data-testid="button-submit-batch">
                      {createBatchMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Start Session
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                {batchesLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : batches.length === 0 ? (
                  <div className="text-center py-8"><Scan className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No batch sessions yet</p></div>
                ) : (
                  <div className="space-y-2">
                    {batches.map((b) => (
                      <div key={b.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`batch-row-${b.id}`}>
                        <Scan className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium capitalize">{b.sessionType}</span>
                            <span className="text-xs text-muted-foreground">Scanned: {b.totalScanned}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-xs text-muted-foreground">{format(new Date(b.startedAt), "MMM d, yyyy h:mm a")}</span>
                            {b.conductedByName && <span className="text-xs text-muted-foreground">by {b.conductedByName}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {b.successCount > 0 && <Badge variant="secondary" className="text-xs">{b.successCount} OK</Badge>}
                          {b.errorCount > 0 && <Badge variant="destructive" className="text-xs">{b.errorCount} errors</Badge>}
                          <Badge variant={b.status === "in_progress" ? "default" : "secondary"}>{b.status}</Badge>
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
