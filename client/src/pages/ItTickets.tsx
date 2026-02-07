import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useProfile } from "@/hooks/use-profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Loader2, Plus, Search, Ticket, Clock, CheckCircle2, AlertCircle, Filter, MessageSquare, Send } from "lucide-react";
import { format } from "date-fns";

type ItTicket = {
  id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  category: string | null;
  subcategory: string | null;
  requestorUserId: number;
  requestorName: string | null;
  assignedToUserId: number | null;
  assignedToName: string | null;
  siteId: number | null;
  roomId: number | null;
  assetId: number | null;
  dueDate: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type TimelineEntry = {
  id: number;
  ticketId: number;
  entryType: string;
  content: string | null;
  authorUserId: number | null;
  authorName: string | null;
  createdAt: string;
};

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  open: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  in_progress: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  pending_approval: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  on_hold: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
  resolved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  closed: "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

const priorityColors: Record<string, string> = {
  low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  medium: "bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-300",
  high: "bg-orange-100 text-orange-700 dark:bg-orange-800 dark:text-orange-300",
  critical: "bg-red-100 text-red-700 dark:bg-red-800 dark:text-red-300",
  emergency: "bg-red-200 text-red-900 dark:bg-red-900 dark:text-red-100",
};

export default function ItTickets() {
  const { toast } = useToast();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<ItTicket | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [comment, setComment] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("");

  const { data: tickets = [], isLoading, isError } = useQuery<ItTicket[]>({
    queryKey: ["/api/it/tickets"],
  });

  const { data: timeline = [] } = useQuery<TimelineEntry[]>({
    queryKey: [`/api/it/tickets/${selectedTicket?.id}/timeline`],
    enabled: !!selectedTicket,
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/tickets", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/tickets"] });
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setPriority("medium");
      setCategory("");
      toast({ title: "Ticket created successfully" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const res = await apiRequest("PATCH", `/api/it/tickets/${id}`, data);
      return res.json();
    },
    onSuccess: (updated: ItTicket) => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/tickets"] });
      setSelectedTicket(updated);
      toast({ title: "Ticket updated" });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async ({ ticketId, content }: { ticketId: number; content: string }) => {
      const res = await apiRequest("POST", `/api/it/tickets/${ticketId}/timeline`, {
        entryType: "comment",
        content,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/it/tickets/${selectedTicket?.id}/timeline`] });
      setComment("");
    },
  });

  const filteredTickets = tickets.filter((t) => {
    if (filterStatus !== "all" && t.status !== filterStatus) return false;
    if (filterPriority !== "all" && t.priority !== filterPriority) return false;
    if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase()) && !t.requestorName?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const openCount = tickets.filter((t) => ["new", "open", "in_progress"].includes(t.status)).length;
  const pendingCount = tickets.filter((t) => t.status === "pending_approval").length;
  const resolvedCount = tickets.filter((t) => ["resolved", "closed"].includes(t.status)).length;

  if (selectedTicket) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="ghost" onClick={() => setSelectedTicket(null)} data-testid="button-back-tickets">
              Back to Tickets
            </Button>
            <span className="text-muted-foreground">/</span>
            <span className="font-semibold">#{selectedTicket.id}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <CardTitle className="text-xl" data-testid="text-ticket-title">{selectedTicket.title}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Submitted by {selectedTicket.requestorName || "Unknown"} on {format(new Date(selectedTicket.createdAt), "MMM d, yyyy h:mm a")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge className={statusColors[selectedTicket.status] || ""}>{selectedTicket.status.replace(/_/g, " ")}</Badge>
                      <Badge className={priorityColors[selectedTicket.priority] || ""}>{selectedTicket.priority}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap" data-testid="text-ticket-description">{selectedTicket.description || "No description provided."}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Activity Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {timeline.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No activity yet.</p>
                  ) : (
                    timeline.map((entry) => (
                      <div key={entry.id} className="flex gap-3 pb-3 border-b last:border-0">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium">{entry.authorName || "System"}</span>
                            <Badge variant="outline" className="text-xs">{entry.entryType}</Badge>
                            <span className="text-xs text-muted-foreground">{format(new Date(entry.createdAt), "MMM d, h:mm a")}</span>
                          </div>
                          {entry.content && <p className="text-sm mt-1">{entry.content}</p>}
                        </div>
                      </div>
                    ))
                  )}

                  <Separator />
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add a comment..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && comment.trim()) {
                          addCommentMutation.mutate({ ticketId: selectedTicket.id, content: comment });
                        }
                      }}
                      data-testid="input-ticket-comment"
                    />
                    <Button
                      size="icon"
                      onClick={() => comment.trim() && addCommentMutation.mutate({ ticketId: selectedTicket.id, content: comment })}
                      disabled={!comment.trim() || addCommentMutation.isPending}
                      data-testid="button-send-comment"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Status</label>
                    <Select
                      value={selectedTicket.status}
                      onValueChange={(val) => updateMutation.mutate({ id: selectedTicket.id, data: { status: val } })}
                    >
                      <SelectTrigger data-testid="select-ticket-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="pending_approval">Pending Approval</SelectItem>
                        <SelectItem value="on_hold">On Hold</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Priority</label>
                    <Select
                      value={selectedTicket.priority}
                      onValueChange={(val) => updateMutation.mutate({ id: selectedTicket.id, data: { priority: val } })}
                    >
                      <SelectTrigger data-testid="select-ticket-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="emergency">Emergency</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {selectedTicket.category && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Category</label>
                      <p className="text-sm">{selectedTicket.category}{selectedTicket.subcategory ? ` / ${selectedTicket.subcategory}` : ""}</p>
                    </div>
                  )}
                  {selectedTicket.assignedToName && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Assigned To</label>
                      <p className="text-sm">{selectedTicket.assignedToName}</p>
                    </div>
                  )}
                  {selectedTicket.dueDate && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Due Date</label>
                      <p className="text-sm">{format(new Date(selectedTicket.dueDate), "MMM d, yyyy")}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">IT Help Desk</h1>
            <p className="text-muted-foreground mt-1">Manage support tickets and service requests</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-ticket">
                <Plus className="h-4 w-4 mr-2" />
                New Ticket
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Support Ticket</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm font-medium">Title</label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brief summary of the issue" data-testid="input-ticket-title" />
                </div>
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue in detail..." rows={4} data-testid="input-ticket-description" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Priority</label>
                    <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger data-testid="select-create-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Category</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger data-testid="select-create-category">
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hardware">Hardware</SelectItem>
                        <SelectItem value="software">Software</SelectItem>
                        <SelectItem value="network">Network</SelectItem>
                        <SelectItem value="account">Account/Access</SelectItem>
                        <SelectItem value="printer">Printer</SelectItem>
                        <SelectItem value="projector">Projector/Display</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate({ title, description, priority, category: category || null })}
                  disabled={!title.trim() || createMutation.isPending}
                  data-testid="button-submit-ticket"
                >
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Submit Ticket
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900">
                  <Ticket className="h-5 w-5 text-blue-600 dark:text-blue-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-open-count">{openCount}</p>
                  <p className="text-sm text-muted-foreground">Open Tickets</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-orange-100 dark:bg-orange-900">
                  <Clock className="h-5 w-5 text-orange-600 dark:text-orange-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-pending-count">{pendingCount}</p>
                  <p className="text-sm text-muted-foreground">Pending Approval</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-green-100 dark:bg-green-900">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-resolved-count">{resolvedCount}</p>
                  <p className="text-sm text-muted-foreground">Resolved</p>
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
                <Input
                  placeholder="Search tickets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-tickets"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[160px]" data-testid="select-filter-status">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="pending_approval">Pending Approval</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="w-[160px]" data-testid="select-filter-priority">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : isError ? (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-3" />
                <p className="text-muted-foreground" data-testid="text-tickets-error">Failed to load tickets. Please try again.</p>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="text-center py-8">
                <Ticket className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No tickets found</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center gap-4 p-3 rounded-md hover-elevate cursor-pointer border"
                    onClick={() => setSelectedTicket(ticket)}
                    data-testid={`ticket-row-${ticket.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-muted-foreground font-mono">#{ticket.id}</span>
                        <span className="font-medium truncate">{ticket.title}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs text-muted-foreground">{ticket.requestorName || "Unknown"}</span>
                        <span className="text-xs text-muted-foreground">{format(new Date(ticket.createdAt), "MMM d")}</span>
                        {ticket.assignedToName && (
                          <span className="text-xs text-muted-foreground">Assigned: {ticket.assignedToName}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {ticket.category && <Badge variant="outline" className="text-xs">{ticket.category}</Badge>}
                      <Badge className={priorityColors[ticket.priority] || ""}>{ticket.priority}</Badge>
                      <Badge className={statusColors[ticket.status] || ""}>{ticket.status.replace(/_/g, " ")}</Badge>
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
