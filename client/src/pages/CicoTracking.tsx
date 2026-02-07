import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useStudents } from "@/hooks/use-students";
import { format } from "date-fns";
import type { CicoPlan, CicoDailyReport, Student } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2,
  PlusCircle,
  ClipboardCheck,
  TrendingUp,
  Target,
  CheckCircle2,
  XCircle,
  Pause,
  Play,
  ArrowLeft,
  CalendarPlus,
  Users,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";

type CicoPlanWithStudent = CicoPlan & { student: Student };

function StatusBadge({ status }: { status: string }) {
  if (status === "active") return <Badge data-testid="badge-status-active">Active</Badge>;
  if (status === "completed") return <Badge variant="secondary" data-testid="badge-status-completed">Completed</Badge>;
  return <Badge variant="outline" data-testid="badge-status-paused">Paused</Badge>;
}

function ScoreCell({ score, onChange }: { score: number | null | undefined; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[0, 1, 2, 3].map((v) => (
        <Button
          key={v}
          size="icon"
          variant={score === v ? "default" : "outline"}
          className="toggle-elevate"
          onClick={() => onChange(v)}
          data-testid={`button-score-${v}`}
        >
          {v}
        </Button>
      ))}
    </div>
  );
}

function PlanDetailView({ planId, onBack }: { planId: number; onBack: () => void }) {
  const [dprDialogOpen, setDprDialogOpen] = useState(false);
  const [scores, setScores] = useState<(number | null)[]>([null, null, null, null, null, null]);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);
  const [teacherNotes, setTeacherNotes] = useState("");
  const [parentInitials, setParentInitials] = useState("");
  const { toast } = useToast();

  const { data: plan, isLoading: planLoading } = useQuery<CicoPlanWithStudent>({
    queryKey: ["/api/cico/plans", planId],
    queryFn: async () => {
      const res = await fetch(`/api/cico/plans/${planId}`);
      return res.json();
    },
  });

  const { data: reports, isLoading: reportsLoading } = useQuery<CicoDailyReport[]>({
    queryKey: ["/api/cico/plans", planId, "reports"],
    queryFn: async () => {
      const res = await fetch(`/api/cico/plans/${planId}/reports`);
      return res.json();
    },
  });

  const createReportMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", `/api/cico/plans/${planId}/reports`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cico/plans", planId, "reports"] });
      setDprDialogOpen(false);
      setScores([null, null, null, null, null, null]);
      setCheckedIn(false);
      setCheckedOut(false);
      setTeacherNotes("");
      setParentInitials("");
      toast({ title: "Report Saved", description: "Daily progress report has been recorded." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save report.", variant: "destructive" });
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/cico/plans/${planId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cico/plans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cico/plans", planId] });
      toast({ title: "Plan Updated", description: "CICO plan has been updated." });
    },
  });

  const handleSubmitDpr = () => {
    createReportMutation.mutate({
      studentId: plan?.studentId,
      reportDate: new Date().toISOString(),
      checkedIn,
      checkedOut,
      period1Score: scores[0],
      period2Score: scores[1],
      period3Score: scores[2],
      period4Score: scores[3],
      period5Score: scores[4],
      period6Score: scores[5],
      teacherNotes: teacherNotes || undefined,
      parentInitials: parentInitials || undefined,
    });
  };

  if (planLoading) {
    return (
      <Layout>
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  if (!plan) return null;

  const goalPercent = plan.goalPercent || 80;
  const chartData = [...(reports || [])].reverse().map((r) => ({
    date: r.reportDate ? format(new Date(r.reportDate), "M/d") : "",
    percent: r.percentScore ?? 0,
    goal: goalPercent,
  }));

  const totalReports = reports?.length || 0;
  const metGoalCount = reports?.filter((r) => r.metGoal).length || 0;
  const avgPercent = totalReports > 0
    ? Math.round(reports!.reduce((s, r) => s + (r.percentScore ?? 0), 0) / totalReports)
    : 0;
  const goalRate = totalReports > 0 ? Math.round((metGoalCount / totalReports) * 100) : 0;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onBack} data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-display font-bold" data-testid="text-plan-title">
                {plan.student.firstName} {plan.student.lastName} - CICO Plan
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <StatusBadge status={plan.status} />
                <Badge variant="outline">Grade {plan.student.grade}</Badge>
                <Badge variant="outline">Goal: {goalPercent}%</Badge>
                {plan.startDate && (
                  <span className="text-sm text-muted-foreground">
                    Started {format(new Date(plan.startDate), "MMM d, yyyy")}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {plan.status === "active" && (
              <>
                <Dialog open={dprDialogOpen} onOpenChange={setDprDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-dpr">
                      <CalendarPlus className="h-4 w-4 mr-2" />
                      Add Daily Report
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Daily Progress Report</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-2">
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checkedIn}
                            onChange={(e) => setCheckedIn(e.target.checked)}
                            className="h-4 w-4 rounded border-border"
                            data-testid="checkbox-checked-in"
                          />
                          <span className="text-sm font-medium">Checked In</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checkedOut}
                            onChange={(e) => setCheckedOut(e.target.checked)}
                            className="h-4 w-4 rounded border-border"
                            data-testid="checkbox-checked-out"
                          />
                          <span className="text-sm font-medium">Checked Out</span>
                        </label>
                      </div>

                      <div className="space-y-3">
                        <Label className="text-sm font-medium">Period Scores (0-3)</Label>
                        <p className="text-xs text-muted-foreground">
                          0 = Not met, 1 = Partially met, 2 = Met, 3 = Exceeded
                        </p>
                        {[1, 2, 3, 4, 5, 6].map((period, idx) => (
                          <div key={period} className="flex items-center justify-between gap-2">
                            <Label className="text-sm min-w-[80px]">Period {period}</Label>
                            <ScoreCell
                              score={scores[idx]}
                              onChange={(v) => {
                                const next = [...scores];
                                next[idx] = v;
                                setScores(next);
                              }}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <Label>Teacher Notes (optional)</Label>
                        <Textarea
                          placeholder="How did the student do today?"
                          value={teacherNotes}
                          onChange={(e) => setTeacherNotes(e.target.value)}
                          data-testid="input-teacher-notes"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Parent Initials (optional)</Label>
                        <Input
                          placeholder="Parent/guardian initials"
                          value={parentInitials}
                          onChange={(e) => setParentInitials(e.target.value)}
                          data-testid="input-parent-initials"
                        />
                      </div>

                      <Button
                        className="w-full"
                        onClick={handleSubmitDpr}
                        disabled={createReportMutation.isPending}
                        data-testid="button-submit-dpr"
                      >
                        {createReportMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <ClipboardCheck className="h-4 w-4 mr-2" />
                        )}
                        Save Report
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                <Button
                  variant="outline"
                  onClick={() => updatePlanMutation.mutate({ status: "paused" })}
                  data-testid="button-pause-plan"
                >
                  <Pause className="h-4 w-4 mr-2" />
                  Pause
                </Button>
                <Button
                  variant="outline"
                  onClick={() => updatePlanMutation.mutate({ status: "completed", endDate: new Date().toISOString() })}
                  data-testid="button-complete-plan"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Complete
                </Button>
              </>
            )}
            {plan.status === "paused" && (
              <Button
                onClick={() => updatePlanMutation.mutate({ status: "active" })}
                data-testid="button-resume-plan"
              >
                <Play className="h-4 w-4 mr-2" />
                Resume
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Reports</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-reports">{totalReports}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-avg-score">{avgPercent}%</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Goal Met</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-goal-rate">{goalRate}%</div>
              <p className="text-xs text-muted-foreground">{metGoalCount} of {totalReports} days</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Goal Target</CardTitle>
              <Target className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400" data-testid="text-goal-target">
                {goalPercent}%
              </div>
            </CardContent>
          </Card>
        </div>

        {chartData.length > 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Progress Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" className="text-xs" />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} className="text-xs" />
                  <Tooltip formatter={(value: number) => [`${value}%`, "Score"]} />
                  <ReferenceLine y={goalPercent} stroke="hsl(var(--chart-2))" strokeDasharray="5 5" label={{ value: `Goal ${goalPercent}%`, position: "right", fill: "hsl(var(--chart-2))" }} />
                  <Line type="monotone" dataKey="percent" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Daily Progress Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {reportsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : reports?.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No daily reports yet. Click "Add Daily Report" to start tracking.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-center">In</TableHead>
                      <TableHead className="text-center">Out</TableHead>
                      <TableHead className="text-center">P1</TableHead>
                      <TableHead className="text-center">P2</TableHead>
                      <TableHead className="text-center">P3</TableHead>
                      <TableHead className="text-center">P4</TableHead>
                      <TableHead className="text-center">P5</TableHead>
                      <TableHead className="text-center">P6</TableHead>
                      <TableHead className="text-center">Total</TableHead>
                      <TableHead className="text-center">Score</TableHead>
                      <TableHead className="text-center">Goal</TableHead>
                      <TableHead className="hidden md:table-cell">Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports?.map((r) => (
                      <TableRow key={r.id} data-testid={`row-dpr-${r.id}`}>
                        <TableCell className="text-sm">
                          {r.reportDate ? format(new Date(r.reportDate), "MMM d") : "-"}
                        </TableCell>
                        <TableCell className="text-center">
                          {r.checkedIn ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                          ) : (
                            <XCircle className="h-4 w-4 text-muted-foreground mx-auto" />
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {r.checkedOut ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                          ) : (
                            <XCircle className="h-4 w-4 text-muted-foreground mx-auto" />
                          )}
                        </TableCell>
                        {[r.period1Score, r.period2Score, r.period3Score, r.period4Score, r.period5Score, r.period6Score].map((s, i) => (
                          <TableCell key={i} className="text-center text-sm">
                            {s !== null && s !== undefined ? s : "-"}
                          </TableCell>
                        ))}
                        <TableCell className="text-center font-medium">
                          {r.totalPoints ?? "-"}/{r.maxPoints ?? 18}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={r.metGoal ? "default" : "secondary"}>
                            {r.percentScore ?? 0}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {r.metGoal ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 mx-auto" />
                          )}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground max-w-[200px] truncate">
                          {r.teacherNotes || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {plan.notes && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Plan Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{plan.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}

export default function CicoTracking() {
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [goalPercent, setGoalPercent] = useState("80");
  const [planNotes, setPlanNotes] = useState("");
  const { toast } = useToast();

  const { data: students } = useStudents();
  const { data: plans, isLoading: plansLoading } = useQuery<CicoPlanWithStudent[]>({
    queryKey: ["/api/cico/plans"],
  });

  const createPlanMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/cico/plans", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cico/plans"] });
      setCreateDialogOpen(false);
      setSelectedStudent("");
      setGoalPercent("80");
      setPlanNotes("");
      toast({ title: "Plan Created", description: "CICO plan has been created." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create plan.", variant: "destructive" });
    },
  });

  const handleCreatePlan = () => {
    if (!selectedStudent) return;
    createPlanMutation.mutate({
      studentId: Number(selectedStudent),
      goalPercent: Number(goalPercent) || 80,
      notes: planNotes || undefined,
      startDate: new Date().toISOString(),
    });
  };

  if (selectedPlanId) {
    return <PlanDetailView planId={selectedPlanId} onBack={() => setSelectedPlanId(null)} />;
  }

  const activePlans = plans?.filter((p) => p.status === "active") || [];
  const otherPlans = plans?.filter((p) => p.status !== "active") || [];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              Check-In / Check-Out (CICO)
            </h1>
            <p className="text-muted-foreground">
              Tier 2 PBIS intervention with daily progress monitoring.
            </p>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-plan">
                <PlusCircle className="h-4 w-4 mr-2" />
                New CICO Plan
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create CICO Plan</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Student</Label>
                  <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                    <SelectTrigger data-testid="select-cico-student">
                      <SelectValue placeholder="Select a student..." />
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
                  <Label>Daily Goal (%)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={goalPercent}
                    onChange={(e) => setGoalPercent(e.target.value)}
                    data-testid="input-goal-percent"
                  />
                  <p className="text-xs text-muted-foreground">
                    Students scoring at or above this percentage will have "met goal" for the day.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Notes (optional)</Label>
                  <Textarea
                    placeholder="Behavior goals, intervention rationale, etc."
                    value={planNotes}
                    onChange={(e) => setPlanNotes(e.target.value)}
                    data-testid="input-plan-notes"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleCreatePlan}
                  disabled={!selectedStudent || createPlanMutation.isPending}
                  data-testid="button-submit-plan"
                >
                  {createPlanMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ClipboardCheck className="h-4 w-4 mr-2" />
                  )}
                  Create Plan
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Plans</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-active-plans">{activePlans.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Plans</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-plans">{plans?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Students on CICO</CardTitle>
              <Target className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-students-on-cico">
                {new Set(activePlans.map((p) => p.studentId)).size}
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="active">
          <TabsList>
            <TabsTrigger value="active" data-testid="tab-active">
              <Play className="h-4 w-4 mr-1" />
              Active ({activePlans.length})
            </TabsTrigger>
            <TabsTrigger value="all" data-testid="tab-all">
              <ClipboardCheck className="h-4 w-4 mr-1" />
              All Plans ({plans?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active">
            <Card>
              <CardContent className="pt-6">
                {plansLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : activePlans.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No active CICO plans. Click "New CICO Plan" to create one.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Grade</TableHead>
                        <TableHead>Goal</TableHead>
                        <TableHead>Started</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activePlans.map((plan) => (
                        <TableRow
                          key={plan.id}
                          className="cursor-pointer hover-elevate"
                          onClick={() => setSelectedPlanId(plan.id)}
                          data-testid={`row-plan-${plan.id}`}
                        >
                          <TableCell className="font-semibold">
                            {plan.student.lastName}, {plan.student.firstName}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">Grade {plan.student.grade}</Badge>
                          </TableCell>
                          <TableCell>{plan.goalPercent}%</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {plan.startDate ? format(new Date(plan.startDate), "MMM d, yyyy") : "-"}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={plan.status} />
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" data-testid={`button-view-plan-${plan.id}`}>
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="all">
            <Card>
              <CardContent className="pt-6">
                {plansLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (plans?.length || 0) === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No CICO plans yet.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Grade</TableHead>
                        <TableHead>Goal</TableHead>
                        <TableHead>Started</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plans?.map((plan) => (
                        <TableRow
                          key={plan.id}
                          className="cursor-pointer hover-elevate"
                          onClick={() => setSelectedPlanId(plan.id)}
                          data-testid={`row-plan-${plan.id}`}
                        >
                          <TableCell className="font-semibold">
                            {plan.student.lastName}, {plan.student.firstName}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">Grade {plan.student.grade}</Badge>
                          </TableCell>
                          <TableCell>{plan.goalPercent}%</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {plan.startDate ? format(new Date(plan.startDate), "MMM d, yyyy") : "-"}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={plan.status} />
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" data-testid={`button-view-plan-${plan.id}`}>
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
