import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import type { Student, AttendanceRecordWithStudent } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Calendar,
  Clock,
  UserCheck,
  UserX,
  AlertTriangle,
  Loader2,
  PlusCircle,
  Filter,
} from "lucide-react";

const statusConfig: Record<string, { label: string; className: string }> = {
  present: { label: "Present", className: "border-green-500/30 text-green-700 dark:text-green-400" },
  absent: { label: "Absent", className: "border-red-500/30 text-red-700 dark:text-red-400" },
  tardy: { label: "Tardy", className: "border-yellow-500/30 text-yellow-700 dark:text-yellow-400" },
  excused_absent: { label: "Excused Absent", className: "border-blue-500/30 text-blue-700 dark:text-blue-400" },
  excused_tardy: { label: "Excused Tardy", className: "border-blue-500/30 text-blue-700 dark:text-blue-400" },
};

function formatStatusLabel(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

type AttendanceSummary = {
  presentCount: number;
  absentCount: number;
  tardyCount: number;
};

export default function Attendance() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [recordDate, setRecordDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [period, setPeriod] = useState("");
  const [status, setStatus] = useState("");
  const [minutesLate, setMinutesLate] = useState("");
  const [notes, setNotes] = useState("");
  const [filterStudent, setFilterStudent] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate, setFilterDate] = useState("");
  const { toast } = useToast();

  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: records, isLoading } = useQuery<AttendanceRecordWithStudent[]>({
    queryKey: ["/api/attendance"],
  });

  const { data: summary, isLoading: summaryLoading } = useQuery<AttendanceSummary>({
    queryKey: ["/api/attendance/summary"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/attendance", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/attendance/summary"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Recorded", description: "Attendance record has been saved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to record attendance.", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setSelectedStudent("");
    setRecordDate(format(new Date(), "yyyy-MM-dd"));
    setPeriod("");
    setStatus("");
    setMinutesLate("");
    setNotes("");
  };

  const handleSubmit = () => {
    if (!selectedStudent || !status) return;
    createMutation.mutate({
      studentId: Number(selectedStudent),
      recordDate: new Date(recordDate).toISOString(),
      period: period ? Number(period) : undefined,
      status,
      minutesLate: minutesLate ? Number(minutesLate) : undefined,
      notes: notes || undefined,
    });
  };

  const showMinutesLate = status === "tardy" || status === "excused_tardy";

  const filteredRecords = records?.filter((rec) => {
    const matchesStudent = filterStudent === "all" || String(rec.studentId) === filterStudent;
    const matchesStatus = filterStatus === "all" || rec.status === filterStatus;
    const matchesDate = !filterDate || (rec.recordDate && format(new Date(rec.recordDate), "yyyy-MM-dd") === filterDate);
    return matchesStudent && matchesStatus && matchesDate;
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">Attendance</h1>
            <p className="text-muted-foreground">Track and manage student attendance and tardies.</p>
          </div>
          <Button
            onClick={() => setDialogOpen(true)}
            className="shadow-sm"
            data-testid="button-record-attendance"
          >
            <PlusCircle className="mr-2 h-4 w-4" /> Record Attendance
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Present Today</CardTitle>
              <UserCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold" data-testid="text-present-count">{summary?.presentCount ?? 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Absent Today</CardTitle>
              <UserX className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold" data-testid="text-absent-count">{summary?.absentCount ?? 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Tardy Today</CardTitle>
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold" data-testid="text-tardy-count">{summary?.tardyCount ?? 0}</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-xl border border-border shadow-sm">
          <div className="w-full sm:w-[200px]">
            <Select value={filterStudent} onValueChange={setFilterStudent}>
              <SelectTrigger className="bg-background" data-testid="select-filter-student">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Filter by student" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Students</SelectItem>
                {students?.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.lastName}, {s.firstName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-[180px]">
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="bg-background" data-testid="select-filter-status">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="present">Present</SelectItem>
                <SelectItem value="absent">Absent</SelectItem>
                <SelectItem value="tardy">Tardy</SelectItem>
                <SelectItem value="excused_absent">Excused Absent</SelectItem>
                <SelectItem value="excused_tardy">Excused Tardy</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-[180px]">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="pl-9 bg-background"
                data-testid="input-filter-date"
              />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead className="w-[120px]">Date</TableHead>
                <TableHead className="w-[80px]">Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]">Minutes Late</TableHead>
                <TableHead className="hidden md:table-cell">Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : filteredRecords?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No attendance records found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRecords?.map((rec) => {
                  const cfg = statusConfig[rec.status] || statusConfig.present;
                  return (
                    <TableRow key={rec.id} className="group hover:bg-muted/30 transition-colors" data-testid={`row-attendance-${rec.id}`}>
                      <TableCell className="font-semibold text-foreground" data-testid={`text-student-${rec.id}`}>
                        {rec.student.lastName}, {rec.student.firstName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {rec.recordDate && format(new Date(rec.recordDate), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {rec.period ?? "-"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`font-normal text-xs ${cfg.className}`}
                          data-testid={`badge-status-${rec.id}`}
                        >
                          {cfg.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {rec.minutesLate ? `${rec.minutesLate} min` : "-"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell max-w-[200px] truncate text-muted-foreground text-sm">
                        {rec.notes || "-"}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) { setDialogOpen(false); } else { setDialogOpen(true); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Record Attendance
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Student</Label>
              <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                <SelectTrigger data-testid="select-attendance-student">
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
              <Label>Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                  className="pl-9"
                  data-testid="input-attendance-date"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Period</Label>
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger data-testid="select-attendance-period">
                  <SelectValue placeholder="Select period..." />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6].map((p) => (
                    <SelectItem key={p} value={String(p)}>
                      Period {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger data-testid="select-attendance-status">
                  <SelectValue placeholder="Select status..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                  <SelectItem value="tardy">Tardy</SelectItem>
                  <SelectItem value="excused_absent">Excused Absent</SelectItem>
                  <SelectItem value="excused_tardy">Excused Tardy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {showMinutesLate && (
              <div className="space-y-2">
                <Label>Minutes Late</Label>
                <Input
                  type="number"
                  min="1"
                  value={minutesLate}
                  onChange={(e) => setMinutesLate(e.target.value)}
                  placeholder="Enter minutes late..."
                  data-testid="input-minutes-late"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes..."
                className="resize-none"
                rows={3}
                data-testid="input-attendance-notes"
              />
            </div>

            <Button
              className="w-full"
              onClick={handleSubmit}
              disabled={!selectedStudent || !status || createMutation.isPending}
              data-testid="button-submit-attendance"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <UserCheck className="h-4 w-4 mr-2" />
              )}
              Record Attendance
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
