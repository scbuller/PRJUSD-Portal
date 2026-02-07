import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ListTodo,
  CheckCircle2,
  Clock,
  Heart,
  ClipboardCheck,
  Star,
  MessageSquare,
  Filter,
  X,
  AlertCircle,
} from "lucide-react";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { motion } from "framer-motion";

const TASK_TYPE_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  sel_followup: { label: "SEL Follow-Up", icon: Heart, color: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300" },
  cico_checkin: { label: "CICO Check-In", icon: ClipboardCheck, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  pbis_points: { label: "PBIS Points", icon: Star, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  sel_link_share: { label: "SEL Link Share", icon: MessageSquare, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  custom: { label: "Custom Task", icon: ListTodo, color: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300" },
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  open: { label: "Open", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  in_progress: { label: "In Progress", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  completed: { label: "Completed", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  cancelled: { label: "Cancelled", color: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300" },
};

function TaskRow({ task, showAssignee = false }: { task: any; showAssignee?: boolean }) {
  const { toast } = useToast();
  const config = TASK_TYPE_CONFIG[task.taskType] || TASK_TYPE_CONFIG.custom;
  const statusConfig = STATUS_CONFIG[task.status] || STATUS_CONFIG.open;
  const Icon = config.icon;
  const isOverdue = task.isOverdue;

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (task.isLegacySelTask) {
        await apiRequest("PATCH", `/api/sel-tasks/${task.sourceId}`, { status: "completed" });
      } else {
        await apiRequest("PATCH", `/api/tasks/${task.id}`, { status: "completed" });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/my-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/site-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/all"] });
      toast({ title: "Completed", description: "Task marked as completed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to complete task.", variant: "destructive" });
    },
  });

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-md ${isOverdue ? "bg-destructive/5 border border-destructive/20" : "hover-elevate"}`}
      data-testid={`task-row-${task.id}`}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${config.color}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm text-foreground truncate">{task.title}</span>
          {isOverdue && (
            <AlertCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {task.student && (
            <span className="text-xs text-muted-foreground">
              {task.student.firstName} {task.student.lastName}
            </span>
          )}
          {showAssignee && task.assignee && (
            <span className="text-xs text-muted-foreground">
              {task.assignee.firstName} {task.assignee.lastName}
            </span>
          )}
          {task.dueDate && (
            <span className={`text-xs ${isOverdue ? "text-destructive font-medium" : "text-muted-foreground"}`}>
              <Clock className="h-3 w-3 inline mr-0.5" />
              {isPast(new Date(task.dueDate))
                ? `Overdue by ${formatDistanceToNow(new Date(task.dueDate))}`
                : `Due ${format(new Date(task.dueDate), "MMM d")}`}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge variant="secondary" className={`text-xs ${config.color}`}>
          {config.label}
        </Badge>
        <Badge variant="secondary" className={`text-xs ${statusConfig.color}`}>
          {statusConfig.label}
        </Badge>
        {task.status !== 'completed' && task.status !== 'cancelled' && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => completeMutation.mutate()}
            disabled={completeMutation.isPending}
            data-testid={`button-complete-task-${task.id}`}
          >
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Done
          </Button>
        )}
      </div>
    </div>
  );
}

export default function Tasks() {
  const { data: profile } = useProfile();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const isTeacher = profile?.role === "teacher";
  const isOffice = profile?.role === "office";
  const isDistrict = profile?.role === "district_admin";

  const endpoint = isDistrict
    ? "/api/tasks/all"
    : isOffice
    ? "/api/tasks/site-tasks"
    : "/api/tasks/my-tasks";

  const buildQueryParams = () => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (typeFilter !== "all") params.set("taskType", typeFilter);
    return params.toString();
  };

  const { data: tasks, isLoading } = useQuery<any[]>({
    queryKey: [endpoint, statusFilter, typeFilter],
    queryFn: async () => {
      const qs = buildQueryParams();
      const url = qs ? `${endpoint}?${qs}` : endpoint;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch tasks");
      return res.json();
    },
  });

  const clearFilters = () => {
    setStatusFilter("all");
    setTypeFilter("all");
    setDateFrom("");
    setDateTo("");
  };

  const hasActiveFilters = statusFilter !== "all" || typeFilter !== "all" || dateFrom || dateTo;

  let filteredTasks = tasks || [];
  if (dateFrom) {
    filteredTasks = filteredTasks.filter((t) => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate) >= new Date(dateFrom);
    });
  }
  if (dateTo) {
    filteredTasks = filteredTasks.filter((t) => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate) <= new Date(dateTo + "T23:59:59");
    });
  }

  const openCount = filteredTasks.filter((t) => t.status === "open" || t.status === "in_progress").length;
  const overdueCount = filteredTasks.filter((t) => t.isOverdue).length;
  const completedCount = filteredTasks.filter((t) => t.status === "completed").length;

  const showAssignee = isOffice || isDistrict;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              Tasks
            </h1>
            <p className="text-muted-foreground">
              {isDistrict
                ? "View and manage all tasks across the district."
                : isOffice
                ? "View and manage tasks for your site."
                : "View and manage your assigned tasks."}
            </p>
          </div>
          <Button
            variant={showFilters ? "default" : "outline"}
            onClick={() => setShowFilters(!showFilters)}
            data-testid="button-toggle-filters"
          >
            <Filter className="mr-2 h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <Badge variant="secondary" className="ml-2 text-xs">
                Active
              </Badge>
            )}
          </Button>
        </div>

        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger data-testid="select-filter-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Task Type</Label>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger data-testid="select-filter-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {Object.entries(TASK_TYPE_CONFIG).map(([key, cfg]) => (
                          <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Due Date From</Label>
                    <Input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      data-testid="input-filter-date-from"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Due Date To</Label>
                    <Input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      data-testid="input-filter-date-to"
                    />
                  </div>
                </div>
                {hasActiveFilters && (
                  <div className="mt-4 flex justify-end">
                    <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="button-clear-filters">
                      <X className="mr-1 h-3 w-3" />
                      Clear Filters
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                <ListTodo className="h-5 w-5 text-blue-700 dark:text-blue-300" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-open-count">{openCount}</p>
                <p className="text-xs text-muted-foreground">Open Tasks</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-overdue-count">{overdueCount}</p>
                <p className="text-xs text-muted-foreground">Overdue</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-completed-count">{completedCount}</p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
            </div>
          </Card>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-display font-bold flex items-center gap-2">
                  <ListTodo className="h-5 w-5 text-muted-foreground" />
                  {isDistrict ? "All District Tasks" : isOffice ? "Site Tasks" : "My Tasks"}
                </h2>
                <span className="text-sm text-muted-foreground">
                  {filteredTasks.length} task{filteredTasks.length !== 1 ? "s" : ""}
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-md" />
                  ))}
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ListTodo className="h-10 w-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No tasks found</p>
                  <p className="text-sm mt-1">
                    {hasActiveFilters ? "Try adjusting your filters." : "Tasks will appear here when assigned."}
                  </p>
                </div>
              ) : (
                <div className="space-y-1" data-testid="task-list">
                  {filteredTasks.map((task: any) => (
                    <TaskRow key={task.id} task={task} showAssignee={showAssignee} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </Layout>
  );
}
