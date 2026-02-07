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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Laptop, ArrowLeftRight, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

type ClassroomLoaner = {
  id: number;
  assetId: number;
  studentId: number | null;
  teacherUserId: number | null;
  teacherName: string | null;
  siteId: number | null;
  roomId: number | null;
  checkoutDate: string;
  expectedReturnDate: string;
  actualReturnDate: string | null;
  status: string;
  reason: string | null;
  notes: string | null;
  createdAt: string;
};

export default function ItClassroomLoaners() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [assetId, setAssetId] = useState("");
  const [reason, setReason] = useState("");
  const [expectedReturn, setExpectedReturn] = useState("");

  const { data: loaners = [], isLoading } = useQuery<ClassroomLoaner[]>({
    queryKey: ["/api/it/classroom-loaners"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/classroom-loaners", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/classroom-loaners"] });
      setCreateOpen(false);
      setAssetId("");
      setReason("");
      setExpectedReturn("");
      toast({ title: "Loaner issued" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const returnMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("PATCH", `/api/it/classroom-loaners/${id}`, { status: "returned", actualReturnDate: new Date().toISOString() });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/classroom-loaners"] });
      toast({ title: "Loaner returned" });
    },
  });

  const activeCount = loaners.filter((l) => l.status === "active").length;
  const overdueCount = loaners.filter((l) => l.status === "active" && new Date(l.expectedReturnDate) < new Date()).length;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Classroom Loaners</h1>
            <p className="text-muted-foreground mt-1">Temporary device loans for classroom use</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-issue-loaner"><Plus className="h-4 w-4 mr-2" />Issue Loaner</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Issue Classroom Loaner</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm font-medium">Asset ID</label>
                  <Input type="number" value={assetId} onChange={(e) => setAssetId(e.target.value)} placeholder="Enter asset ID" data-testid="input-loaner-asset" />
                </div>
                <div>
                  <label className="text-sm font-medium">Expected Return Date</label>
                  <Input type="date" value={expectedReturn} onChange={(e) => setExpectedReturn(e.target.value)} data-testid="input-loaner-return" />
                </div>
                <div>
                  <label className="text-sm font-medium">Reason</label>
                  <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="Why is the loaner needed?" data-testid="input-loaner-reason" />
                </div>
                <Button className="w-full" onClick={() => createMutation.mutate({ assetId: Number(assetId), expectedReturnDate: expectedReturn, reason: reason || null, checkoutDate: new Date().toISOString() })} disabled={!assetId || !expectedReturn || createMutation.isPending} data-testid="button-submit-loaner">
                  {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Issue Loaner
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900"><Laptop className="h-5 w-5 text-blue-600 dark:text-blue-300" /></div><div><p className="text-2xl font-bold">{activeCount}</p><p className="text-sm text-muted-foreground">Active Loaners</p></div></div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><div className="p-2 rounded-md bg-red-100 dark:bg-red-900"><ArrowLeftRight className="h-5 w-5 text-red-600 dark:text-red-300" /></div><div><p className="text-2xl font-bold">{overdueCount}</p><p className="text-sm text-muted-foreground">Overdue</p></div></div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><div className="p-2 rounded-md bg-green-100 dark:bg-green-900"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-300" /></div><div><p className="text-2xl font-bold">{loaners.filter((l) => l.status === "returned").length}</p><p className="text-sm text-muted-foreground">Returned</p></div></div></CardContent></Card>
        </div>

        <Card>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : loaners.length === 0 ? (
              <div className="text-center py-8"><Laptop className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No classroom loaners yet</p></div>
            ) : (
              <div className="space-y-2">
                {loaners.map((loaner) => (
                  <div key={loaner.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`loaner-row-${loaner.id}`}>
                    <Laptop className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">Asset #{loaner.assetId}</span>
                        {loaner.teacherName && <span className="text-sm text-muted-foreground">{loaner.teacherName}</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs text-muted-foreground">Out: {format(new Date(loaner.checkoutDate), "MMM d")}</span>
                        <span className="text-xs text-muted-foreground">Due: {format(new Date(loaner.expectedReturnDate), "MMM d")}</span>
                        {loaner.reason && <span className="text-xs text-muted-foreground truncate">{loaner.reason}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {loaner.status === "active" && (
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); returnMutation.mutate(loaner.id); }} data-testid={`button-return-${loaner.id}`}>
                          Return
                        </Button>
                      )}
                      <Badge variant={loaner.status === "active" ? "default" : "secondary"}>{loaner.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
