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
import { Loader2, Plus, Shield, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

type ComplianceReview = {
  id: number;
  reviewType: string;
  title: string;
  description: string | null;
  status: string;
  assignedToUserId: number | null;
  assignedToName: string | null;
  dueDate: string | null;
  completedAt: string | null;
  findings: string | null;
  createdAt: string;
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function ItCompliance() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewType, setReviewType] = useState("cipa");
  const [reviewDesc, setReviewDesc] = useState("");
  const [dueDate, setDueDate] = useState("");

  const { data: reviews = [], isLoading } = useQuery<ComplianceReview[]>({
    queryKey: ["/api/it/compliance-reviews"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/compliance-reviews", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/compliance-reviews"] });
      setCreateOpen(false);
      setReviewTitle("");
      setReviewDesc("");
      setDueDate("");
      toast({ title: "Compliance review created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const pendingCount = reviews.filter((r) => r.status === "pending").length;
  const completedCount = reviews.filter((r) => r.status === "completed").length;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Compliance Reviews</h1>
            <p className="text-muted-foreground mt-1">Track CIPA, E-Rate, and other compliance requirements</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-review"><Plus className="h-4 w-4 mr-2" />New Review</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Compliance Review</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm font-medium">Title</label>
                  <Input value={reviewTitle} onChange={(e) => setReviewTitle(e.target.value)} placeholder="e.g., Annual CIPA Review" data-testid="input-review-title" />
                </div>
                <div>
                  <label className="text-sm font-medium">Review Type</label>
                  <Select value={reviewType} onValueChange={setReviewType}>
                    <SelectTrigger data-testid="select-review-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cipa">CIPA</SelectItem>
                      <SelectItem value="erate">E-Rate</SelectItem>
                      <SelectItem value="ferpa">FERPA</SelectItem>
                      <SelectItem value="coppa">COPPA</SelectItem>
                      <SelectItem value="internal">Internal Audit</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Due Date</label>
                  <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} data-testid="input-review-due-date" />
                </div>
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Textarea value={reviewDesc} onChange={(e) => setReviewDesc(e.target.value)} rows={3} data-testid="input-review-description" />
                </div>
                <Button className="w-full" onClick={() => createMutation.mutate({ title: reviewTitle, reviewType, description: reviewDesc || null, dueDate: dueDate || null })} disabled={!reviewTitle.trim() || createMutation.isPending} data-testid="button-submit-review">
                  {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Create Review
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><div className="p-2 rounded-md bg-yellow-100 dark:bg-yellow-900"><Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-300" /></div><div><p className="text-2xl font-bold">{pendingCount}</p><p className="text-sm text-muted-foreground">Pending</p></div></div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><div className="p-2 rounded-md bg-green-100 dark:bg-green-900"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-300" /></div><div><p className="text-2xl font-bold">{completedCount}</p><p className="text-sm text-muted-foreground">Completed</p></div></div></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900"><Shield className="h-5 w-5 text-blue-600 dark:text-blue-300" /></div><div><p className="text-2xl font-bold">{reviews.length}</p><p className="text-sm text-muted-foreground">Total Reviews</p></div></div></CardContent></Card>
        </div>

        <Card>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : reviews.length === 0 ? (
              <div className="text-center py-8"><Shield className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No compliance reviews yet</p></div>
            ) : (
              <div className="space-y-2">
                {reviews.map((review) => (
                  <div key={review.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`review-row-${review.id}`}>
                    <Shield className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{review.title}</span>
                        <Badge variant="outline" className="text-xs uppercase">{review.reviewType}</Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {review.dueDate && <span className="text-xs text-muted-foreground">Due: {format(new Date(review.dueDate), "MMM d, yyyy")}</span>}
                        {review.assignedToName && <span className="text-xs text-muted-foreground">Assigned: {review.assignedToName}</span>}
                      </div>
                    </div>
                    <Badge className={statusColors[review.status] || ""}>{review.status.replace(/_/g, " ")}</Badge>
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
