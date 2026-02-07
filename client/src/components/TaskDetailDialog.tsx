import { useState, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Heart,
  ClipboardCheck,
  Star,
  MessageSquare,
  ListTodo,
  Clock,
  CheckCircle2,
  Shield,
  UserCircle,
  Phone,
  Mail,
  MapPin,
  StickyNote,
  RefreshCw,
  AlertCircle,
  Lock,
  Users,
} from "lucide-react";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { useDueDateCheck } from "@/components/DueDateWarningDialog";
import { Calendar as CalendarIcon, Edit2, History } from "lucide-react";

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

const MIN_WIDTH = 420;
const MIN_HEIGHT = 400;

function invalidateAllTaskQueries() {
  queryClient.invalidateQueries({ queryKey: ["/api/tasks/my-tasks"] });
  queryClient.invalidateQueries({ queryKey: ["/api/tasks/site-tasks"] });
  queryClient.invalidateQueries({ queryKey: ["/api/tasks/all"] });
}

function ContactDialog({ studentId, open, onOpenChange }: { studentId: number; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: contact, isLoading } = useQuery<any>({
    queryKey: ["/api/students", studentId, "contact"],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}/contact`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load contact");
      return res.json();
    },
    enabled: open && !!studentId,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            Student & Family Contact
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : contact ? (
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-1.5">
                <UserCircle className="h-4 w-4" /> Student
              </h4>
              <div className="text-sm text-muted-foreground space-y-1 pl-5">
                <p data-testid="text-contact-student-name">{contact.firstName} {contact.lastName}</p>
                <p>ID: {contact.studentId} | Grade: {contact.grade}</p>
              </div>
            </div>
            <div className="border-t pt-3">
              <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-1.5">
                <Users className="h-4 w-4" /> Parent / Guardian
              </h4>
              <div className="text-sm text-muted-foreground space-y-1.5 pl-5">
                {contact.parentGuardianName ? (
                  <p data-testid="text-contact-parent-name">{contact.parentGuardianName}</p>
                ) : (
                  <p className="italic">No parent/guardian name on file</p>
                )}
                {contact.parentGuardianPhone ? (
                  <p className="flex items-center gap-1.5" data-testid="text-contact-parent-phone">
                    <Phone className="h-3.5 w-3.5" />
                    <a href={`tel:${contact.parentGuardianPhone}`} className="text-primary hover:underline">{contact.parentGuardianPhone}</a>
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 italic"><Phone className="h-3.5 w-3.5" /> No phone on file</p>
                )}
                {contact.parentGuardianEmail ? (
                  <p className="flex items-center gap-1.5" data-testid="text-contact-parent-email">
                    <Mail className="h-3.5 w-3.5" />
                    <a href={`mailto:${contact.parentGuardianEmail}`} className="text-primary hover:underline">{contact.parentGuardianEmail}</a>
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 italic"><Mail className="h-3.5 w-3.5" /> No email on file</p>
                )}
                {contact.parentGuardianAddress ? (
                  <p className="flex items-center gap-1.5" data-testid="text-contact-parent-address">
                    <MapPin className="h-3.5 w-3.5 shrink-0" /> {contact.parentGuardianAddress}
                  </p>
                ) : null}
              </div>
            </div>
            {(contact.emergencyContactName || contact.emergencyContactPhone) && (
              <div className="border-t pt-3">
                <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4" /> Emergency Contact
                </h4>
                <div className="text-sm text-muted-foreground space-y-1.5 pl-5">
                  {contact.emergencyContactName && <p data-testid="text-contact-emergency-name">{contact.emergencyContactName}</p>}
                  {contact.emergencyContactPhone && (
                    <p className="flex items-center gap-1.5" data-testid="text-contact-emergency-phone">
                      <Phone className="h-3.5 w-3.5" />
                      <a href={`tel:${contact.emergencyContactPhone}`} className="text-primary hover:underline">{contact.emergencyContactPhone}</a>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No contact information available.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface TaskDetailDialogProps {
  task: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskDetailDialog({ task, open, onOpenChange }: TaskDetailDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [newNote, setNewNote] = useState("");
  const [isConfidential, setIsConfidential] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [showReassign, setShowReassign] = useState(false);
  const [editingDueDate, setEditingDueDate] = useState(false);
  const [newDueDate, setNewDueDate] = useState("");

  const [dialogSize, setDialogSize] = useState({ width: 512, height: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ startX: number; startY: number; startW: number; startH: number } | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setDialogSize({ width: 512, height: 0 });
    }
  }, [open]);

  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = contentRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startW: rect.width,
      startH: rect.height,
    };
    setIsResizing(true);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const { startX, startY, startW, startH } = resizeRef.current;
      const newW = Math.max(MIN_WIDTH, startW + (e.clientX - startX) * 2);
      const newH = Math.max(MIN_HEIGHT, startH + (e.clientY - startY) * 2);
      const maxW = window.innerWidth - 32;
      const maxH = window.innerHeight - 32;
      setDialogSize({
        width: Math.min(newW, maxW),
        height: Math.min(newH, maxH),
      });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      resizeRef.current = null;
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  const isLegacy = task?.isLegacySelTask;
  const taskId = isLegacy ? null : task?.id;

  const config = task ? (TASK_TYPE_CONFIG[task.taskType] || TASK_TYPE_CONFIG.custom) : TASK_TYPE_CONFIG.custom;
  const statusConfig = task ? (STATUS_CONFIG[task.status] || STATUS_CONFIG.open) : STATUS_CONFIG.open;
  const Icon = config.icon;
  const isOverdue = task?.isOverdue;

  const { data: notes, isLoading: notesLoading } = useQuery<any[]>({
    queryKey: ["/api/tasks", taskId, "notes"],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}/notes`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load notes");
      return res.json();
    },
    enabled: open && !!taskId,
  });

  const { data: staff } = useQuery<any[]>({
    queryKey: ["/api/staff"],
    enabled: open && showReassign,
  });

  const addNoteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/tasks/${taskId}/notes`, {
        content: newNote.trim(),
        isConfidential,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "notes"] });
      setNewNote("");
      setIsConfidential(false);
      toast({ title: "Note added" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add note.", variant: "destructive" });
    },
  });

  const reassignMutation = useMutation({
    mutationFn: async (assignTo: string) => {
      await apiRequest("PATCH", `/api/tasks/${taskId}/reassign`, { assignTo });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "notes"] });
      invalidateAllTaskQueries();
      setShowReassign(false);
      toast({ title: "Task reassigned" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to reassign task.", variant: "destructive" });
    },
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (isLegacy) {
        await apiRequest("PATCH", `/api/sel-tasks/${task.sourceId}`, { status: "completed" });
      } else {
        await apiRequest("PATCH", `/api/tasks/${task.id}`, { status: "completed" });
      }
    },
    onSuccess: () => {
      invalidateAllTaskQueries();
      onOpenChange(false);
      toast({ title: "Task completed" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to complete task.", variant: "destructive" });
    },
  });

  const updateDueDateMutation = useMutation({
    mutationFn: async (confirmedDate: string) => {
      await apiRequest("PATCH", `/api/tasks/${taskId}`, { dueDate: confirmedDate });
    },
    onSuccess: () => {
      invalidateAllTaskQueries();
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "due-date-changes"] });
      setEditingDueDate(false);
      setNewDueDate("");
      toast({ title: "Due date updated" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update due date.", variant: "destructive" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      await apiRequest("PATCH", `/api/tasks/${taskId}`, { status: newStatus });
    },
    onSuccess: () => {
      invalidateAllTaskQueries();
      toast({ title: "Status updated" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update status.", variant: "destructive" });
    },
  });

  const { data: dueDateChanges } = useQuery<any[]>({
    queryKey: ["/api/tasks", taskId, "due-date-changes"],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}/due-date-changes`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: open && !!taskId,
  });

  const { checkDate, checking, dialog: dueDateWarningDialog } = useDueDateCheck({
    onDateConfirmed: (confirmedDate: string) => {
      updateDueDateMutation.mutate(confirmedDate);
    },
    onCancel: () => {
      // keep editing open
    },
  });

  const handleSaveDueDate = () => {
    if (!newDueDate) return;
    checkDate(newDueDate);
  };

  if (!task) return null;

  const sizeStyle: React.CSSProperties = {
    width: dialogSize.width > 0 ? `${dialogSize.width}px` : undefined,
    maxWidth: dialogSize.width > 0 ? `${dialogSize.width}px` : undefined,
    height: dialogSize.height > 0 ? `${dialogSize.height}px` : undefined,
    maxHeight: dialogSize.height > 0 ? `${dialogSize.height}px` : "85vh",
    minWidth: `${MIN_WIDTH}px`,
    minHeight: `${MIN_HEIGHT}px`,
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          ref={contentRef}
          className="flex flex-col sm:max-w-lg p-0 gap-0 overflow-hidden"
          style={sizeStyle}
        >
          <div className="p-6 pb-0 shrink-0">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 pr-6" data-testid="text-task-detail-title">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${config.color}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="truncate">{task.title}</span>
              </DialogTitle>
            </DialogHeader>
          </div>

          <div className="flex-1 flex flex-col p-6 pt-4 min-h-0 overflow-hidden">
            <div className="flex flex-col flex-1 min-h-0 gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className={`text-xs ${config.color}`}>{config.label}</Badge>
                {!isLegacy && taskId ? (
                  <Select
                    value={task.status}
                    onValueChange={(value) => updateStatusMutation.mutate(value)}
                    disabled={updateStatusMutation.isPending}
                  >
                    <SelectTrigger className="h-7 w-[130px] text-xs" data-testid="select-status-trigger">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open" data-testid="option-status-open">Open</SelectItem>
                      <SelectItem value="in_progress" data-testid="option-status-in_progress">In Progress</SelectItem>
                      <SelectItem value="completed" data-testid="option-status-completed">Completed</SelectItem>
                      <SelectItem value="cancelled" data-testid="option-status-cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Badge variant="secondary" className={`text-xs ${statusConfig.color}`}>{statusConfig.label}</Badge>
                )}
                {isOverdue && (
                  <Badge variant="destructive" className="text-xs">
                    <AlertCircle className="h-3 w-3 mr-1" /> Overdue
                  </Badge>
                )}
                {isLegacy && (
                  <Badge variant="outline" className="text-xs">Legacy SEL Task</Badge>
                )}
              </div>

              {task.description && (
                <div>
                  <Label className="text-xs text-muted-foreground">Description</Label>
                  <p className="text-sm mt-0.5" data-testid="text-task-description">{task.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                {task.student && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Student</Label>
                    <p className="mt-0.5 font-medium" data-testid="text-task-student">
                      {task.student.firstName} {task.student.lastName}
                    </p>
                  </div>
                )}
                {task.assignee && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Assigned To</Label>
                    <p className="mt-0.5" data-testid="text-task-assignee">
                      {task.assignee.firstName} {task.assignee.lastName}
                    </p>
                  </div>
                )}
                {task.dueDate && (
                  <div className="col-span-2 sm:col-span-1">
                    <Label className="text-xs text-muted-foreground">Due Date</Label>
                    {editingDueDate && !isLegacy && taskId ? (
                      <div className="flex items-center gap-2 mt-0.5">
                        <input
                          type="date"
                          value={newDueDate}
                          onChange={(e) => setNewDueDate(e.target.value)}
                          className="text-sm border rounded-md px-2 py-1 bg-background"
                          data-testid="input-edit-due-date"
                        />
                        <Button
                          size="sm"
                          onClick={handleSaveDueDate}
                          disabled={!newDueDate || checking || updateDueDateMutation.isPending}
                          data-testid="button-save-due-date"
                        >
                          {checking || updateDueDateMutation.isPending ? "Saving..." : "Save"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setEditingDueDate(false); setNewDueDate(""); }}
                          data-testid="button-cancel-due-date"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p className={`${isOverdue ? "text-destructive font-medium" : ""}`} data-testid="text-task-due">
                          <Clock className="h-3.5 w-3.5 inline mr-1" />
                          {format(new Date(task.dueDate), "MMM d, yyyy")}
                          {isOverdue && ` (${formatDistanceToNow(new Date(task.dueDate))} ago)`}
                        </p>
                        {!isLegacy && taskId && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setEditingDueDate(true);
                              setNewDueDate(new Date(task.dueDate).toISOString().slice(0, 10));
                            }}
                            data-testid="button-edit-due-date"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {task.createdAt && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Created</Label>
                    <p className="mt-0.5">{format(new Date(task.createdAt), "MMM d, yyyy")}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap border-t pt-3">
                {task.status !== 'completed' && task.status !== 'cancelled' && (
                  <Button
                    size="sm"
                    onClick={() => completeMutation.mutate()}
                    disabled={completeMutation.isPending}
                    data-testid="button-complete-task-detail"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                    Mark Complete
                  </Button>
                )}
                {!isLegacy && task.status !== 'completed' && task.status !== 'cancelled' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowReassign(!showReassign)}
                    data-testid="button-reassign-task"
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1" />
                    Reassign
                  </Button>
                )}
                {task.studentId && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowContact(true)}
                    data-testid="button-contact-family"
                  >
                    <Phone className="h-3.5 w-3.5 mr-1" />
                    Contact
                  </Button>
                )}
              </div>

              {!isLegacy && taskId && dueDateChanges && dueDateChanges.length > 0 && (
                <div className="border-t pt-3">
                  <h4 className="text-sm font-medium flex items-center gap-1.5 mb-2">
                    <History className="h-4 w-4" />
                    Due Date Change History
                  </h4>
                  <div className="space-y-1.5 max-h-[120px] overflow-y-auto">
                    {dueDateChanges.map((change: any) => (
                      <div key={change.id} className="text-xs p-2 rounded-md bg-muted/30 border" data-testid={`due-date-change-${change.id}`}>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <CalendarIcon className="h-3 w-3 shrink-0 text-muted-foreground" />
                          <span className="text-muted-foreground">
                            {change.oldDueDate ? format(new Date(change.oldDueDate), "MMM d, yyyy") : "No date"}
                          </span>
                          <span className="text-muted-foreground">&rarr;</span>
                          <span className="font-medium">
                            {change.newDueDate ? format(new Date(change.newDueDate), "MMM d, yyyy") : "No date"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-muted-foreground">
                          <span>
                            by {change.changedByUser ? `${change.changedByUser.firstName} ${change.changedByUser.lastName}` : "Unknown"}
                          </span>
                          <span>&middot;</span>
                          <span>{change.createdAt && format(new Date(change.createdAt), "MMM d, h:mm a")}</span>
                        </div>
                        {change.reason && (
                          <p className="mt-0.5 text-muted-foreground italic">Reason: {change.reason}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showReassign && (
                <div className="border rounded-md p-3 space-y-2">
                  <Label className="text-sm font-medium">Reassign Task To</Label>
                  <Select
                    onValueChange={(value) => {
                      if (value) reassignMutation.mutate(value);
                    }}
                    data-testid="select-reassign-staff"
                  >
                    <SelectTrigger data-testid="select-reassign-trigger">
                      <SelectValue placeholder="Select staff member..." />
                    </SelectTrigger>
                    <SelectContent>
                      {staff?.map((s: any) => (
                        <SelectItem key={s.userId} value={s.userId} data-testid={`option-staff-${s.userId}`}>
                          {s.firstName} {s.lastName} ({s.role}{s.site ? ` - ${s.site}` : ''})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {reassignMutation.isPending && (
                    <p className="text-xs text-muted-foreground">Reassigning...</p>
                  )}
                </div>
              )}

              {!isLegacy && (
                <div className="border-t pt-3 flex flex-col flex-1 min-h-0">
                  <div className="flex items-center justify-between mb-2 shrink-0">
                    <h4 className="text-sm font-medium flex items-center gap-1.5">
                      <StickyNote className="h-4 w-4" />
                      Notes
                    </h4>
                    {notes && notes.length > 0 && (
                      <span className="text-xs text-muted-foreground">{notes.length} note{notes.length !== 1 ? 's' : ''}</span>
                    )}
                  </div>

                  {notesLoading ? (
                    <div className="space-y-2 shrink-0">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                  ) : notes && notes.length > 0 ? (
                    <div className="space-y-2 flex-1 min-h-[4rem] overflow-y-auto mb-3">
                      {notes.map((note: any) => (
                        <div
                          key={note.id}
                          className={`text-sm p-2.5 rounded-md border ${
                            note.isConfidential ? "border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/20" : "bg-muted/30"
                          }`}
                          data-testid={`task-note-${note.id}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-medium text-foreground">
                              {note.author?.firstName} {note.author?.lastName}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {note.isConfidential && (
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-400 text-amber-600 dark:text-amber-400">
                                  <Lock className="h-2.5 w-2.5 mr-0.5" />
                                  FERPA
                                </Badge>
                              )}
                              <span className="text-[10px] text-muted-foreground">
                                {note.createdAt && format(new Date(note.createdAt), "MMM d, h:mm a")}
                              </span>
                            </div>
                          </div>
                          <p className="text-sm text-foreground/80 whitespace-pre-wrap">{note.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground mb-3 shrink-0">No notes yet.</p>
                  )}

                  <div className="space-y-2 shrink-0">
                    <Textarea
                      placeholder="Add a note..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="text-sm min-h-[60px] resize-none"
                      data-testid="textarea-new-note"
                    />
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="confidential"
                          checked={isConfidential}
                          onCheckedChange={(v) => setIsConfidential(v === true)}
                          data-testid="checkbox-confidential"
                        />
                        <label htmlFor="confidential" className="text-xs text-muted-foreground flex items-center gap-1 cursor-pointer select-none">
                          <Shield className="h-3 w-3" />
                          Mark as confidential (FERPA)
                        </label>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => addNoteMutation.mutate()}
                        disabled={!newNote.trim() || addNoteMutation.isPending}
                        data-testid="button-add-note"
                      >
                        <StickyNote className="h-3.5 w-3.5 mr-1" />
                        Add Note
                      </Button>
                    </div>
                    {isConfidential && (
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <Lock className="h-3 w-3" />
                        This note will only be visible to you and your supervisors (site office staff, district admins).
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div
            className="absolute bottom-0 right-0 w-5 h-5 cursor-se-resize flex items-center justify-center text-muted-foreground/50 hover:text-muted-foreground transition-colors z-10"
            onMouseDown={handleResizeStart}
            data-testid="resize-handle"
            title="Drag to resize"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" className="pointer-events-none">
              <line x1="9" y1="1" x2="1" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="9" y1="5" x2="5" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="9" y1="8" x2="8" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        </DialogContent>
      </Dialog>

      {task.studentId && (
        <ContactDialog
          studentId={task.studentId}
          open={showContact}
          onOpenChange={setShowContact}
        />
      )}
      {dueDateWarningDialog}
    </>
  );
}
