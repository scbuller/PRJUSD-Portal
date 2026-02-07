import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  DoorOpen,
  Clock,
  ArrowLeftRight,
  AlertTriangle,
  Plus,
  Loader2,
} from "lucide-react";

const PASS_DESTINATIONS = [
  "restroom",
  "office",
  "nurse",
  "counselor",
  "library",
  "water_fountain",
  "locker",
  "other_classroom",
  "gym",
  "cafeteria",
  "other",
] as const;

function formatLabel(value: string | null | undefined): string {
  if (!value) return "N/A";
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function getElapsedMinutes(departedAt: string): number {
  return Math.floor((Date.now() - new Date(departedAt).getTime()) / 60000);
}

function getTimeColor(elapsed: number, expected: number): string {
  if (elapsed >= expected) return "text-red-500";
  if (elapsed >= expected - 1) return "text-yellow-500";
  return "text-green-500";
}

function getTimeBadgeVariant(elapsed: number, expected: number): "default" | "secondary" | "destructive" | "outline" {
  if (elapsed >= expected) return "destructive";
  return "secondary";
}

type Student = {
  id: number;
  firstName: string;
  lastName: string;
  grade: number;
};

type HallPass = {
  id: number;
  studentId: number;
  destination: string;
  destinationDetail?: string | null;
  departedAt: string;
  expectedReturnMinutes: number;
  returnedAt?: string | null;
  status: string;
  student: {
    firstName: string;
    lastName: string;
    grade: number;
  };
};

export default function HallPasses() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedDestination, setSelectedDestination] = useState("");
  const [destinationDetail, setDestinationDetail] = useState("");
  const [expectedMinutes, setExpectedMinutes] = useState("5");
  const [tick, setTick] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: activePasses, isLoading: activeLoading } = useQuery<HallPass[]>({
    queryKey: ["/api/hall-passes/active"],
  });

  const { data: passHistory, isLoading: historyLoading } = useQuery<HallPass[]>({
    queryKey: ["/api/hall-passes"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: {
      studentId: number;
      destination: string;
      destinationDetail?: string;
      expectedReturnMinutes: number;
    }) => {
      const res = await apiRequest("POST", "/api/hall-passes", data);
      return res.json();
    },
    onSuccess: (data) => {
      if (data?.denied) {
        toast({
          title: "Pass Denied",
          description: data.reason || "This student cannot receive a hall pass at this time.",
          variant: "destructive",
        });
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["/api/hall-passes/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hall-passes"] });
      setDialogOpen(false);
      setSelectedStudent("");
      setSelectedDestination("");
      setDestinationDetail("");
      setExpectedMinutes("5");
      toast({
        title: "Pass Issued",
        description: "Hall pass has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create hall pass.",
        variant: "destructive",
      });
    },
  });

  const returnMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("PATCH", `/api/hall-passes/${id}/return`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hall-passes/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hall-passes"] });
      toast({
        title: "Pass Returned",
        description: "Student has been marked as returned.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to return hall pass.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!selectedStudent || !selectedDestination) return;
    createMutation.mutate({
      studentId: Number(selectedStudent),
      destination: selectedDestination,
      destinationDetail: destinationDetail || undefined,
      expectedReturnMinutes: Number(expectedMinutes) || 5,
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              Hall Passes
            </h1>
            <p className="text-muted-foreground">
              Issue, monitor, and manage digital hall passes for students.
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-new-pass">
                <Plus className="h-4 w-4 mr-2" />
                New Pass
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Issue Hall Pass</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Student</Label>
                  <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                    <SelectTrigger data-testid="select-student">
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
                  <Label>Destination</Label>
                  <Select value={selectedDestination} onValueChange={setSelectedDestination}>
                    <SelectTrigger data-testid="select-destination">
                      <SelectValue placeholder="Select destination..." />
                    </SelectTrigger>
                    <SelectContent>
                      {PASS_DESTINATIONS.map((dest) => (
                        <SelectItem key={dest} value={dest}>
                          {formatLabel(dest)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Destination Detail (optional)</Label>
                  <Input
                    placeholder="e.g., Room 204, Mrs. Smith's class"
                    value={destinationDetail}
                    onChange={(e) => setDestinationDetail(e.target.value)}
                    data-testid="input-destination-detail"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Expected Return (minutes)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="60"
                    value={expectedMinutes}
                    onChange={(e) => setExpectedMinutes(e.target.value)}
                    data-testid="input-expected-minutes"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleSubmit}
                  disabled={!selectedStudent || !selectedDestination || createMutation.isPending}
                  data-testid="button-submit-pass"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <DoorOpen className="h-4 w-4 mr-2" />
                  )}
                  Issue Pass
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            Active Passes
          </h2>
          {activeLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="pt-4 space-y-3">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-9 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : !activePasses?.length ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <DoorOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No active hall passes right now.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activePasses.map((pass) => {
                const elapsed = getElapsedMinutes(pass.departedAt);
                const timeColor = getTimeColor(elapsed, pass.expectedReturnMinutes);
                const timeBadgeVariant = getTimeBadgeVariant(elapsed, pass.expectedReturnMinutes);
                return (
                  <Card key={pass.id} data-testid={`card-active-pass-${pass.id}`}>
                    <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-2">
                      <div>
                        <CardTitle className="text-base">
                          {pass.student.lastName}, {pass.student.firstName}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Grade {pass.student.grade}
                        </p>
                      </div>
                      <Badge variant={timeBadgeVariant} className="gap-1">
                        <Clock className="h-3 w-3" />
                        {elapsed} min
                      </Badge>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        <DoorOpen className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{formatLabel(pass.destination)}</span>
                        {pass.destinationDetail && (
                          <span className="text-muted-foreground">({pass.destinationDetail})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>Departed {format(new Date(pass.departedAt), "h:mm a")}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        {elapsed >= pass.expectedReturnMinutes && (
                          <AlertTriangle className="h-4 w-4 text-red-500" />
                        )}
                        <span className={timeColor}>
                          {elapsed >= pass.expectedReturnMinutes
                            ? `Over by ${elapsed - pass.expectedReturnMinutes} min`
                            : `${pass.expectedReturnMinutes - elapsed} min remaining`}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => returnMutation.mutate(pass.id)}
                        disabled={returnMutation.isPending}
                        data-testid={`button-return-pass-${pass.id}`}
                      >
                        {returnMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <ArrowLeftRight className="h-4 w-4 mr-2" />
                        )}
                        Return
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5 text-muted-foreground" />
            Pass History
          </h2>
          <Card>
            <CardContent className="pt-4">
              {historyLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : !passHistory?.length ? (
                <p className="text-center text-muted-foreground py-8">
                  No pass history yet. Issue a hall pass to get started.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead className="hidden md:table-cell">Departed</TableHead>
                      <TableHead className="hidden md:table-cell">Returned</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {passHistory.map((pass) => {
                      const duration = pass.returnedAt
                        ? Math.floor(
                            (new Date(pass.returnedAt).getTime() -
                              new Date(pass.departedAt).getTime()) /
                              60000
                          )
                        : null;

                      return (
                        <TableRow key={pass.id} data-testid={`row-pass-${pass.id}`}>
                          <TableCell className="font-semibold">
                            {pass.student.lastName}, {pass.student.firstName}
                          </TableCell>
                          <TableCell>{formatLabel(pass.destination)}</TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {format(new Date(pass.departedAt), "MMM d, h:mm a")}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {pass.returnedAt
                              ? format(new Date(pass.returnedAt), "h:mm a")
                              : "-"}
                          </TableCell>
                          <TableCell>
                            {duration !== null ? `${duration} min` : "-"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                pass.status === "returned"
                                  ? "secondary"
                                  : pass.status === "denied"
                                  ? "destructive"
                                  : "outline"
                              }
                            >
                              {formatLabel(pass.status)}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
