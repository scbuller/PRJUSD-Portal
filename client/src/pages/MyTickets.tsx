import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Ticket, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { format } from "date-fns";

type ItTicket = {
  id: number;
  ticketNumber: number | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  category: string | null;
  createdByUserId: string | null;
  createdAt: string;
};

const statusColors: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  new: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  open: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  in_progress: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  pending_approval: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  on_hold: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300",
  resolved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  closed: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

const priorityColors: Record<string, string> = {
  low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  medium: "bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-300",
  high: "bg-orange-100 text-orange-700 dark:bg-orange-800 dark:text-orange-300",
  critical: "bg-red-100 text-red-700 dark:bg-red-800 dark:text-red-300",
  emergency: "bg-red-200 text-red-900 dark:bg-red-900 dark:text-red-100",
};

function formatLabel(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function MyTickets() {
  const { user } = useAuth();

  const { data: allTickets = [], isLoading } = useQuery<ItTicket[]>({
    queryKey: ["/api/it/tickets"],
  });

  const myTickets = allTickets.filter((t) => t.createdByUserId === user?.id);

  const openCount = myTickets.filter((t) =>
    ["submitted", "new", "open", "in_progress", "pending_approval", "on_hold"].includes(t.status)
  ).length;
  const resolvedCount = myTickets.filter((t) =>
    ["resolved", "closed"].includes(t.status)
  ).length;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">My Tickets</h1>
          <p className="text-muted-foreground" data-testid="text-page-description">IT support tickets you've submitted</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : myTickets.length === 0 ? (
          <Card data-testid="card-empty-state">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Ticket className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium" data-testid="text-empty-title">No Tickets</h3>
              <p className="text-sm text-muted-foreground mt-1" data-testid="text-empty-description">
                You haven't submitted any IT support tickets yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex items-center gap-4 flex-wrap">
              <Card data-testid="card-open-count">
                <CardContent className="flex items-center gap-3 p-4">
                  <Clock className="h-5 w-5 text-amber-500" />
                  <div>
                    <p className="text-2xl font-bold" data-testid="text-open-count">{openCount}</p>
                    <p className="text-xs text-muted-foreground">Open</p>
                  </div>
                </CardContent>
              </Card>
              <Card data-testid="card-resolved-count">
                <CardContent className="flex items-center gap-3 p-4">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  <div>
                    <p className="text-2xl font-bold" data-testid="text-resolved-count">{resolvedCount}</p>
                    <p className="text-xs text-muted-foreground">Resolved</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-3">
              {myTickets.map((ticket) => (
                <Card key={ticket.id} className="hover-elevate" data-testid={`card-ticket-${ticket.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {ticket.ticketNumber && (
                            <span className="text-sm font-mono text-muted-foreground" data-testid={`text-ticket-number-${ticket.id}`}>
                              #{ticket.ticketNumber}
                            </span>
                          )}
                          <p className="font-medium truncate" data-testid={`text-ticket-title-${ticket.id}`}>
                            {ticket.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <Badge
                            className={statusColors[ticket.status] || statusColors.open}
                            data-testid={`badge-ticket-status-${ticket.id}`}
                          >
                            {formatLabel(ticket.status)}
                          </Badge>
                          <Badge
                            className={priorityColors[ticket.priority] || priorityColors.medium}
                            data-testid={`badge-ticket-priority-${ticket.id}`}
                          >
                            {formatLabel(ticket.priority)}
                          </Badge>
                          {ticket.category && (
                            <Badge variant="outline" data-testid={`badge-ticket-category-${ticket.id}`}>
                              {formatLabel(ticket.category)}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0" data-testid={`text-ticket-date-${ticket.id}`}>
                        {format(new Date(ticket.createdAt), "MMM d, yyyy")}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
