import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useProfile } from "@/hooks/use-profile";
import { useDueDateCheck } from "@/components/DueDateWarningDialog";
import { format, isToday, subDays } from "date-fns";
import type { SelCheckinWithStudent, SelFollowUpTask, Student } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Heart,
  Smile,
  Meh,
  Frown,
  AlertCircle,
  MessageSquare,
  Loader2,
  Copy,
  ExternalLink,
  ListTodo,
  TrendingDown,
  ClipboardCheck,
  FileText,
  Shield,
  BookOpen,
} from "lucide-react";

const MOODS = [
  { value: "great", label: "Great", icon: Heart, color: "text-green-500", bgClass: "bg-green-500/10 border-green-500/30", badgeClass: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" },
  { value: "good", label: "Good", icon: Smile, color: "text-blue-500", bgClass: "bg-blue-500/10 border-blue-500/30", badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300" },
  { value: "okay", label: "Okay", icon: Meh, color: "text-yellow-500", bgClass: "bg-yellow-500/10 border-yellow-500/30", badgeClass: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300" },
  { value: "struggling", label: "Struggling", icon: Frown, color: "text-orange-500", bgClass: "bg-orange-500/10 border-orange-500/30", badgeClass: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300" },
  { value: "crisis", label: "Crisis", icon: AlertCircle, color: "text-red-500", bgClass: "bg-red-500/10 border-red-500/30", badgeClass: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300" },
] as const;

function getMood(value: string) {
  return MOODS.find((m) => m.value === value) || MOODS[2];
}

type TaskWithStudent = SelFollowUpTask & { student: Student };

export default function SelCheckins() {
  const [showFollowUpOnly, setShowFollowUpOnly] = useState(false);
  const [followUpDialogOpen, setFollowUpDialogOpen] = useState(false);
  const [followUpCheckinId, setFollowUpCheckinId] = useState<number | null>(null);
  const [followUpNotes, setFollowUpNotes] = useState("");
  const [createTaskDialogOpen, setCreateTaskDialogOpen] = useState(false);
  const [taskStudentId, setTaskStudentId] = useState<number | null>(null);
  const [taskCheckinId, setTaskCheckinId] = useState<number | null>(null);
  const [taskReason, setTaskReason] = useState("");
  const [taskAssignedTo, setTaskAssignedTo] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskNotes, setTaskNotes] = useState("");
  const { toast } = useToast();

  const handleDueDateConfirmed = useCallback((date: string) => {
    setTaskDueDate(date);
  }, []);

  const { checkDate: checkDueDate, checking: checkingDueDate, dialog: dueDateDialog } = useDueDateCheck({
    onDateConfirmed: handleDueDateConfirmed,
  });

  const { data: profile } = useProfile();
  const { data: checkins, isLoading: checkinsLoading } = useQuery<SelCheckinWithStudent[]>({
    queryKey: ["/api/sel-checkins"],
  });
  const { data: tasks, isLoading: tasksLoading } = useQuery<TaskWithStudent[]>({
    queryKey: ["/api/sel-tasks"],
  });
  const { data: staffList } = useQuery<any[]>({
    queryKey: ["/api/staff"],
  });

  const isStaff = profile?.role === "site_leader" || profile?.role === "district_admin" || profile?.role === "teacher";

  const followUpMutation = useMutation({
    mutationFn: async ({ id, followUpNotes }: { id: number; followUpNotes: string }) => {
      const res = await apiRequest("PATCH", `/api/sel-checkins/${id}`, { followUpNotes });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sel-checkins"] });
      setFollowUpDialogOpen(false);
      setFollowUpCheckinId(null);
      setFollowUpNotes("");
      toast({ title: "Follow-Up Added", description: "Follow-up notes have been saved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save follow-up notes.", variant: "destructive" });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/sel-tasks", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sel-tasks"] });
      setCreateTaskDialogOpen(false);
      resetTaskForm();
      toast({ title: "Task Created", description: "Follow-up task has been assigned." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create task.", variant: "destructive" });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: number; status: string; notes?: string }) => {
      const res = await apiRequest("PATCH", `/api/sel-tasks/${id}`, { status, notes });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sel-tasks"] });
      toast({ title: "Task Updated", description: "Task status has been updated." });
    },
  });

  const resetTaskForm = () => {
    setTaskStudentId(null);
    setTaskCheckinId(null);
    setTaskReason("");
    setTaskAssignedTo("");
    setTaskDueDate("");
    setTaskNotes("");
  };

  const handleFollowUp = (checkin: SelCheckinWithStudent) => {
    setFollowUpCheckinId(checkin.id);
    setFollowUpNotes(checkin.followUpNotes || "");
    setFollowUpDialogOpen(true);
  };

  const handleFollowUpSubmit = () => {
    if (followUpCheckinId === null) return;
    followUpMutation.mutate({ id: followUpCheckinId, followUpNotes });
  };

  const handleCreateTask = (checkin: SelCheckinWithStudent) => {
    setTaskStudentId(checkin.studentId);
    setTaskCheckinId(checkin.id);
    setTaskReason(checkin.talkAboutReason || `${checkin.student.firstName} ${checkin.student.lastName} reported feeling ${checkin.mood}`);
    setCreateTaskDialogOpen(true);
  };

  const handleTaskSubmit = () => {
    if (!taskStudentId || !taskAssignedTo || !taskReason) return;
    createTaskMutation.mutate({
      studentId: taskStudentId,
      checkinId: taskCheckinId,
      assignedTo: taskAssignedTo,
      reason: taskReason,
      dueDate: taskDueDate || null,
      notes: taskNotes || null,
    });
  };

  const todayCheckins = checkins?.filter((c) => c.checkinDate && isToday(new Date(c.checkinDate))) || [];
  const moodCounts = MOODS.map((m) => ({
    ...m,
    count: todayCheckins.filter((c) => c.mood === m.value).length,
  }));

  const filteredCheckins = showFollowUpOnly
    ? checkins?.filter((c) => c.needsFollowUp) || []
    : checkins || [];

  const priorityStudents = useMemo(() => {
    if (!checkins) return [];
    const recent = checkins.filter((c) => c.checkinDate && new Date(c.checkinDate) >= subDays(new Date(), 7));
    const studentMap = new Map<number, { student: Student; checkins: SelCheckinWithStudent[]; urgencyScore: number }>();

    for (const c of recent) {
      if (!studentMap.has(c.studentId)) {
        studentMap.set(c.studentId, { student: c.student, checkins: [], urgencyScore: 0 });
      }
      const entry = studentMap.get(c.studentId)!;
      entry.checkins.push(c);
      if (c.needsFollowUp) entry.urgencyScore += 10;
      if (c.mood === 'crisis') entry.urgencyScore += 8;
      if (c.mood === 'struggling') entry.urgencyScore += 4;
      if (c.student.iepStatus) entry.urgencyScore += 2;
      if (c.student.plan504Status) entry.urgencyScore += 2;
    }

    return Array.from(studentMap.values())
      .filter((s) => s.urgencyScore > 0)
      .sort((a, b) => b.urgencyScore - a.urgencyScore)
      .slice(0, 20);
  }, [checkins]);

  const sharableLink = typeof window !== 'undefined' ? `${window.location.origin}/sel-checkin` : '/sel-checkin';

  const copyLink = () => {
    navigator.clipboard.writeText(sharableLink);
    toast({ title: "Link Copied", description: "Share this link with students to complete their check-in." });
  };

  const openTasks = tasks?.filter((t) => t.status !== 'completed') || [];
  const completedTasks = tasks?.filter((t) => t.status === 'completed') || [];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              SEL Check-Ins
            </h1>
            <p className="text-muted-foreground">
              Social-Emotional Learning check-ins and student wellness monitoring
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyLink} data-testid="button-copy-link">
              <Copy className="h-4 w-4 mr-2" />
              Copy Student Link
            </Button>
            <a href="/sel-checkin" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" data-testid="button-open-form">
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Student Form
              </Button>
            </a>
          </div>
        </div>

        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground font-medium">Student check-in link:</span>
              <code className="bg-muted px-2 py-1 rounded text-xs" data-testid="text-share-link">{sharableLink}</code>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {moodCounts.map((mood) => {
            const Icon = mood.icon;
            return (
              <Card key={mood.value}>
                <CardContent className="pt-4 pb-3 px-3 text-center">
                  <Icon className={`h-6 w-6 mx-auto mb-1 ${mood.color}`} />
                  <p className="text-xs font-medium text-muted-foreground">{mood.label} Today</p>
                  <p className="text-lg font-bold" data-testid={`text-mood-count-${mood.value}`}>
                    {mood.count}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Tabs defaultValue="priority" data-testid="sel-tabs">
          <TabsList>
            <TabsTrigger value="priority" data-testid="tab-priority">
              <TrendingDown className="h-4 w-4 mr-1" />
              Priority Students
            </TabsTrigger>
            <TabsTrigger value="checkins" data-testid="tab-checkins">
              <Heart className="h-4 w-4 mr-1" />
              All Check-Ins
            </TabsTrigger>
            <TabsTrigger value="tasks" data-testid="tab-tasks">
              <ListTodo className="h-4 w-4 mr-1" />
              Follow-Up Tasks
              {openTasks.length > 0 && (
                <Badge variant="destructive" className="ml-1 text-xs no-default-hover-elevate no-default-active-elevate">
                  {openTasks.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="priority" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Students Needing Attention</CardTitle>
              </CardHeader>
              <CardContent>
                {checkinsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
                  </div>
                ) : priorityStudents.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No students currently flagged for priority attention.</p>
                ) : (
                  <div className="space-y-3">
                    {priorityStudents.map(({ student, checkins: studentCheckins, urgencyScore }) => {
                      const latestCheckin = studentCheckins[0];
                      const latestMood = getMood(latestCheckin?.mood || 'okay');
                      const LatestIcon = latestMood.icon;
                      const needsTalkCount = studentCheckins.filter((c) => c.needsFollowUp).length;
                      const hasCico = studentCheckins.some((c: any) => c.hasCicoPlan);

                      return (
                        <div
                          key={student.id}
                          className="flex flex-wrap items-start justify-between gap-3 p-4 rounded-md border"
                          data-testid={`priority-student-${student.id}`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className={`flex-shrink-0 p-2 rounded-md ${latestMood.bgClass}`}>
                              <LatestIcon className={`h-5 w-5 ${latestMood.color}`} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold">{student.lastName}, {student.firstName}</span>
                                <Badge variant="secondary" className="text-xs no-default-hover-elevate no-default-active-elevate">
                                  Grade {student.grade}
                                </Badge>
                                {student.iepStatus && (
                                  <Badge className="text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 no-default-hover-elevate no-default-active-elevate">
                                    <Shield className="h-3 w-3 mr-1" />
                                    IEP
                                  </Badge>
                                )}
                                {student.plan504Status && (
                                  <Badge className="text-xs bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 no-default-hover-elevate no-default-active-elevate">
                                    <FileText className="h-3 w-3 mr-1" />
                                    504
                                  </Badge>
                                )}
                                {hasCico && (
                                  <Badge className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 no-default-hover-elevate no-default-active-elevate">
                                    <ClipboardCheck className="h-3 w-3 mr-1" />
                                    CICO
                                  </Badge>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span className="text-sm text-muted-foreground">
                                  {studentCheckins.length} check-in{studentCheckins.length !== 1 ? 's' : ''} this week
                                </span>
                                {needsTalkCount > 0 && (
                                  <Badge variant="destructive" className="text-xs no-default-hover-elevate no-default-active-elevate">
                                    <MessageSquare className="h-3 w-3 mr-1" />
                                    {needsTalkCount} needs to talk
                                  </Badge>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {studentCheckins.slice(0, 7).map((c) => {
                                  const m = getMood(c.mood);
                                  const MIcon = m.icon;
                                  return (
                                    <div
                                      key={c.id}
                                      className={`p-1 rounded ${m.bgClass}`}
                                      title={`${m.label} - ${c.checkinDate ? format(new Date(c.checkinDate), "MMM d h:mm a") : "N/A"}`}
                                    >
                                      <MIcon className={`h-4 w-4 ${m.color}`} />
                                    </div>
                                  );
                                })}
                              </div>
                              {latestCheckin?.talkAboutReason && (
                                <p className="text-sm text-muted-foreground mt-2 flex items-start gap-1">
                                  <MessageSquare className="h-3 w-3 flex-shrink-0 mt-1" />
                                  <span className="italic">"{latestCheckin.talkAboutReason}"</span>
                                </p>
                              )}
                            </div>
                          </div>
                          {isStaff && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCreateTask(latestCheckin)}
                              data-testid={`button-create-task-${student.id}`}
                            >
                              <ClipboardCheck className="h-4 w-4 mr-1" />
                              Create Task
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="checkins" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                <CardTitle className="text-lg">Recent Check-Ins</CardTitle>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="filter-follow-up"
                    checked={showFollowUpOnly}
                    onCheckedChange={(checked) => setShowFollowUpOnly(checked === true)}
                    data-testid="toggle-follow-up"
                  />
                  <Label htmlFor="filter-follow-up" className="text-sm cursor-pointer whitespace-nowrap">
                    Needs to talk only
                  </Label>
                </div>
              </CardHeader>
              <CardContent>
                {checkinsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
                  </div>
                ) : filteredCheckins.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    {showFollowUpOnly ? "No check-ins where students need to talk." : "No check-ins recorded yet."}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredCheckins.map((checkin) => {
                      const mood = getMood(checkin.mood);
                      const Icon = mood.icon;
                      return (
                        <div
                          key={checkin.id}
                          className="flex flex-wrap items-start justify-between gap-3 p-3 rounded-md border"
                          data-testid={`checkin-row-${checkin.id}`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className={`flex-shrink-0 p-2 rounded-md ${mood.bgClass}`}>
                              <Icon className={`h-5 w-5 ${mood.color}`} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold" data-testid={`text-checkin-student-${checkin.id}`}>
                                  {checkin.student.lastName}, {checkin.student.firstName}
                                </span>
                                <Badge className={`no-default-hover-elevate no-default-active-elevate ${mood.badgeClass}`}>
                                  <Icon className={`h-3 w-3 mr-1 ${mood.color}`} />
                                  {mood.label}
                                </Badge>
                                {checkin.student.iepStatus && (
                                  <Badge className="text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 no-default-hover-elevate no-default-active-elevate">
                                    IEP
                                  </Badge>
                                )}
                                {checkin.student.plan504Status && (
                                  <Badge className="text-xs bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 no-default-hover-elevate no-default-active-elevate">
                                    504
                                  </Badge>
                                )}
                                {(checkin as any).hasCicoPlan && (
                                  <Badge className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 no-default-hover-elevate no-default-active-elevate">
                                    CICO
                                  </Badge>
                                )}
                                {checkin.needsFollowUp && (
                                  <Badge variant="destructive" className="text-xs no-default-hover-elevate no-default-active-elevate">
                                    <MessageSquare className="h-3 w-3 mr-1" />
                                    Needs to Talk
                                  </Badge>
                                )}
                              </div>
                              {checkin.talkAboutReason && (
                                <p className="text-sm mt-1 flex items-start gap-1">
                                  <MessageSquare className="h-3 w-3 flex-shrink-0 mt-1 text-primary" />
                                  <span className="italic text-foreground">"{checkin.talkAboutReason}"</span>
                                </p>
                              )}
                              {checkin.note && (
                                <p className="text-sm text-muted-foreground mt-1 truncate max-w-md" data-testid={`text-checkin-note-${checkin.id}`}>
                                  {checkin.note}
                                </p>
                              )}
                              {checkin.followUpNotes && (
                                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                                  <BookOpen className="h-3 w-3 flex-shrink-0" />
                                  <span className="truncate max-w-md">{checkin.followUpNotes}</span>
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground mt-1">
                                {checkin.checkinDate ? format(new Date(checkin.checkinDate), "MMM d, yyyy h:mm a") : "N/A"}
                                {" · "}ID: {checkin.student.studentId} · Grade {checkin.student.grade}
                              </p>
                            </div>
                          </div>
                          {isStaff && (
                            <div className="flex flex-col gap-1">
                              {checkin.needsFollowUp && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleCreateTask(checkin)}
                                  data-testid={`button-assign-task-${checkin.id}`}
                                >
                                  <ClipboardCheck className="h-4 w-4 mr-1" />
                                  Assign Task
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleFollowUp(checkin)}
                                data-testid={`button-follow-up-${checkin.id}`}
                              >
                                <MessageSquare className="h-4 w-4 mr-1" />
                                Add Note
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tasks" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Open Follow-Up Tasks ({openTasks.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {tasksLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
                  </div>
                ) : openTasks.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No open follow-up tasks.</p>
                ) : (
                  <div className="space-y-3">
                    {openTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-wrap items-start justify-between gap-3 p-3 rounded-md border"
                        data-testid={`task-row-${task.id}`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{task.student.lastName}, {task.student.firstName}</span>
                            <Badge variant="secondary" className="text-xs no-default-hover-elevate no-default-active-elevate">
                              Grade {task.student.grade}
                            </Badge>
                            {task.student.iepStatus && (
                              <Badge className="text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 no-default-hover-elevate no-default-active-elevate">
                                IEP
                              </Badge>
                            )}
                            {task.student.plan504Status && (
                              <Badge className="text-xs bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 no-default-hover-elevate no-default-active-elevate">
                                504
                              </Badge>
                            )}
                            <Badge
                              className={`text-xs no-default-hover-elevate no-default-active-elevate ${
                                task.status === 'open'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300'
                              }`}
                            >
                              {task.status === 'open' ? 'Open' : 'In Progress'}
                            </Badge>
                          </div>
                          <p className="text-sm mt-1">{task.reason}</p>
                          {task.notes && (
                            <p className="text-xs text-muted-foreground mt-1">{task.notes}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            Created {task.createdAt ? format(new Date(task.createdAt), "MMM d, yyyy") : "N/A"}
                            {task.dueDate && ` · Due ${format(new Date(task.dueDate), "MMM d, yyyy")}`}
                          </p>
                        </div>
                        <div className="flex flex-col gap-1">
                          {task.status === 'open' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateTaskMutation.mutate({ id: task.id, status: 'in_progress' })}
                              data-testid={`button-start-task-${task.id}`}
                            >
                              Start
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateTaskMutation.mutate({ id: task.id, status: 'completed' })}
                            data-testid={`button-complete-task-${task.id}`}
                          >
                            Complete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {completedTasks.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-muted-foreground">Completed Tasks ({completedTasks.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {completedTasks.slice(0, 10).map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md border opacity-60"
                        data-testid={`task-completed-${task.id}`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{task.student.lastName}, {task.student.firstName}</span>
                            <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 no-default-hover-elevate no-default-active-elevate">
                              Completed
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1 truncate">{task.reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={followUpDialogOpen} onOpenChange={setFollowUpDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Follow-Up Notes</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Follow-Up Notes</Label>
                <Textarea
                  placeholder="Document follow-up actions taken..."
                  value={followUpNotes}
                  onChange={(e) => setFollowUpNotes(e.target.value)}
                  data-testid="input-follow-up-notes"
                />
              </div>
              <Button
                className="w-full"
                onClick={handleFollowUpSubmit}
                disabled={!followUpNotes.trim() || followUpMutation.isPending}
                data-testid="button-follow-up-submit"
              >
                {followUpMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <MessageSquare className="h-4 w-4 mr-2" />
                )}
                Save Follow-Up
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={createTaskDialogOpen} onOpenChange={setCreateTaskDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Follow-Up Task</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Reason / Description</Label>
                <Textarea
                  value={taskReason}
                  onChange={(e) => setTaskReason(e.target.value)}
                  placeholder="Why does this student need follow-up?"
                  data-testid="input-task-reason"
                />
              </div>
              <div className="space-y-2">
                <Label>Assign To</Label>
                <Select value={taskAssignedTo} onValueChange={setTaskAssignedTo}>
                  <SelectTrigger data-testid="select-task-assignee">
                    <SelectValue placeholder="Select staff member..." />
                  </SelectTrigger>
                  <SelectContent>
                    {staffList?.map((s: any) => (
                      <SelectItem key={s.userId} value={s.userId}>
                        {s.user?.firstName || ''} {s.user?.lastName || ''} ({s.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Due Date (optional)</Label>
                <div className="relative">
                  <Input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        checkDueDate(val);
                      } else {
                        setTaskDueDate("");
                      }
                    }}
                    disabled={checkingDueDate}
                    data-testid="input-task-due-date"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea
                  value={taskNotes}
                  onChange={(e) => setTaskNotes(e.target.value)}
                  placeholder="Additional notes..."
                  data-testid="input-task-notes"
                />
              </div>
              <Button
                className="w-full"
                onClick={handleTaskSubmit}
                disabled={!taskReason.trim() || !taskAssignedTo || createTaskMutation.isPending}
                data-testid="button-task-submit"
              >
                {createTaskMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ClipboardCheck className="h-4 w-4 mr-2" />
                )}
                Create Task
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      {dueDateDialog}
      </div>
    </Layout>
  );
}
