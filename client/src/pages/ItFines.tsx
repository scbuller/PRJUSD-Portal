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
import { Loader2, Plus, DollarSign, Search, AlertTriangle, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

type Fine = {
  id: number;
  studentId: number | null;
  userId: number | null;
  fineType: string;
  amount: string;
  paidAmount: string;
  status: string;
  description: string | null;
  assetId: number | null;
  issuedByUserId: number | null;
  issuedByName: string | null;
  dueDate: string | null;
  createdAt: string;
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  partial: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  paid: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  waived: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  sent_to_collections: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function ItFines() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [fineType, setFineType] = useState("damage");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const { data: fines = [], isLoading, isError } = useQuery<Fine[]>({
    queryKey: ["/api/it/fines"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/fines", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/fines"] });
      setCreateOpen(false);
      setFineType("damage");
      setAmount("");
      setDescription("");
      toast({ title: "Fine created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filteredFines = fines.filter((f) => {
    if (filterStatus !== "all" && f.status !== filterStatus) return false;
    if (searchQuery && !f.description?.toLowerCase().includes(searchQuery.toLowerCase()) && !f.fineType.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const totalOutstanding = fines.filter((f) => f.status === "pending" || f.status === "partial").reduce((sum, f) => sum + (parseFloat(f.amount) - parseFloat(f.paidAmount)), 0);
  const totalCollected = fines.reduce((sum, f) => sum + parseFloat(f.paidAmount), 0);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Fines Management</h1>
            <p className="text-muted-foreground mt-1">Track and manage device damage and loss fines</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-fine"><Plus className="h-4 w-4 mr-2" />New Fine</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Fine</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm font-medium">Fine Type</label>
                  <Select value={fineType} onValueChange={setFineType}>
                    <SelectTrigger data-testid="select-fine-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="damage">Damage</SelectItem>
                      <SelectItem value="loss">Loss</SelectItem>
                      <SelectItem value="late_return">Late Return</SelectItem>
                      <SelectItem value="theft">Theft</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Amount ($)</label>
                  <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" data-testid="input-fine-amount" />
                </div>
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} data-testid="input-fine-description" />
                </div>
                <Button className="w-full" onClick={() => createMutation.mutate({ fineType, amount, description: description || null })} disabled={!amount || createMutation.isPending} data-testid="button-submit-fine">
                  {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Create Fine
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-red-100 dark:bg-red-900"><AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-outstanding">${totalOutstanding.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">Outstanding</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-green-100 dark:bg-green-900"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-collected">${totalCollected.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">Collected</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900"><DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-fines">{fines.length}</p>
                  <p className="text-sm text-muted-foreground">Total Fines</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search fines..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" data-testid="input-search-fines" />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[160px]" data-testid="select-filter-fine-status"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="waived">Waived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : isError ? (
              <div className="text-center py-8">
                <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-3" />
                <p className="text-muted-foreground" data-testid="text-fines-error">Failed to load fines. Please try again.</p>
              </div>
            ) : filteredFines.length === 0 ? (
              <div className="text-center py-8"><DollarSign className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No fines found</p></div>
            ) : (
              <div className="space-y-2">
                {filteredFines.map((fine) => (
                  <div key={fine.id} className="flex items-center gap-4 p-3 rounded-md border hover-elevate" data-testid={`fine-row-${fine.id}`}>
                    <DollarSign className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium capitalize">{fine.fineType.replace(/_/g, " ")}</span>
                        <span className="text-sm font-bold">${fine.amount}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {fine.description && <span className="text-xs text-muted-foreground truncate">{fine.description}</span>}
                        <span className="text-xs text-muted-foreground">{format(new Date(fine.createdAt), "MMM d, yyyy")}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {parseFloat(fine.paidAmount) > 0 && <span className="text-xs text-muted-foreground">Paid: ${fine.paidAmount}</span>}
                      <Badge className={statusColors[fine.status] || ""}>{fine.status.replace(/_/g, " ")}</Badge>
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
