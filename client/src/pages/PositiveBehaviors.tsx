import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useStudents } from "@/hooks/use-students";
import { format } from "date-fns";
import type { Student, PositiveBehaviorWithStudent } from "@shared/schema";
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
  Star,
  Trophy,
  PlusCircle,
  Heart,
  Shield,
  BookOpen,
  HandHeart,
  Target,
  Sparkles,
  User,
  Medal,
} from "lucide-react";

const EXPECTATIONS = [
  { value: "respect", label: "Respect", icon: Heart, color: "text-rose-500" },
  { value: "responsibility", label: "Responsibility", icon: BookOpen, color: "text-blue-500" },
  { value: "safety", label: "Safety", icon: Shield, color: "text-green-500" },
  { value: "kindness", label: "Kindness", icon: HandHeart, color: "text-purple-500" },
  { value: "perseverance", label: "Perseverance", icon: Target, color: "text-orange-500" },
  { value: "integrity", label: "Integrity", icon: Sparkles, color: "text-amber-500" },
];

function getExpectation(value: string) {
  return EXPECTATIONS.find((e) => e.value === value) || EXPECTATIONS[0];
}

function formatLabel(value: string | null | undefined): string {
  if (!value) return "N/A";
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

type LeaderboardEntry = {
  studentId: number;
  firstName: string;
  lastName: string;
  grade: number;
  totalPoints: number;
};

export default function PositiveBehaviors() {
  const [location, setLocation] = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedExpectation, setSelectedExpectation] = useState("");
  const [points, setPoints] = useState("1");
  const [description, setDescription] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (location === "/positive-behaviors/new") {
      setDialogOpen(true);
      setLocation("/positive-behaviors", { replace: true });
    }
  }, [location, setLocation]);

  const { data: students } = useStudents();
  const { data: behaviors, isLoading: behaviorsLoading } = useQuery<PositiveBehaviorWithStudent[]>({
    queryKey: ["/api/positive-behaviors"],
  });
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/positive-behaviors/leaderboard"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/positive-behaviors", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/positive-behaviors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/positive-behaviors/leaderboard"] });
      setDialogOpen(false);
      setSelectedStudent("");
      setSelectedExpectation("");
      setPoints("1");
      setDescription("");
      setSelectedLocation("");
      toast({ title: "Points Awarded", description: "Positive behavior points have been recorded." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to award points.", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!selectedStudent || !selectedExpectation) return;
    createMutation.mutate({
      studentId: Number(selectedStudent),
      expectation: selectedExpectation,
      points: Number(points) || 1,
      description: description || undefined,
      location: selectedLocation || undefined,
    });
  };

  const totalPointsAwarded = behaviors?.reduce((sum, b) => sum + b.points, 0) || 0;
  const expectationBreakdown = EXPECTATIONS.map((exp) => ({
    ...exp,
    count: behaviors?.filter((b) => b.expectation === exp.value).length || 0,
    points: behaviors?.filter((b) => b.expectation === exp.value).reduce((s, b) => s + b.points, 0) || 0,
  }));

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              Positive Behavior Tracking
            </h1>
            <p className="text-muted-foreground">
              Award PBIS points for meeting school-wide expectations.
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-award-points">
                <PlusCircle className="h-4 w-4 mr-2" />
                Award Points
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Award PBIS Points</DialogTitle>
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
                  <Label>Expectation</Label>
                  <Select value={selectedExpectation} onValueChange={setSelectedExpectation}>
                    <SelectTrigger data-testid="select-expectation">
                      <SelectValue placeholder="Select expectation..." />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPECTATIONS.map((exp) => (
                        <SelectItem key={exp.value} value={exp.value}>
                          {exp.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Points</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    data-testid="input-points"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Location (optional)</Label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger data-testid="select-location">
                      <SelectValue placeholder="Where did this happen?" />
                    </SelectTrigger>
                    <SelectContent>
                      {["classroom", "hallway", "cafeteria", "playground", "bus", "gym", "library", "office", "other"].map((loc) => (
                        <SelectItem key={loc} value={loc}>
                          {formatLabel(loc)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Description (optional)</Label>
                  <Textarea
                    placeholder="What did the student do well?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    data-testid="input-description"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleSubmit}
                  disabled={!selectedStudent || !selectedExpectation || createMutation.isPending}
                  data-testid="button-submit-award"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Star className="h-4 w-4 mr-2" />
                  )}
                  Award Points
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Points Awarded</CardTitle>
              <Star className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-points">{totalPointsAwarded}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Awards Given</CardTitle>
              <Medal className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-awards">{behaviors?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Students Recognized</CardTitle>
              <User className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-students-recognized">
                {new Set(behaviors?.map((b) => b.studentId)).size}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {expectationBreakdown.map((exp) => {
            const Icon = exp.icon;
            return (
              <Card key={exp.value} className="text-center">
                <CardContent className="pt-4 pb-3 px-3">
                  <Icon className={`h-6 w-6 mx-auto mb-1 ${exp.color}`} />
                  <p className="text-xs font-medium text-muted-foreground">{exp.label}</p>
                  <p className="text-lg font-bold" data-testid={`text-expectation-${exp.value}`}>
                    {exp.points}
                  </p>
                  <p className="text-xs text-muted-foreground">{exp.count} awards</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Tabs defaultValue="leaderboard">
          <TabsList>
            <TabsTrigger value="leaderboard" data-testid="tab-leaderboard">
              <Trophy className="h-4 w-4 mr-1" />
              Leaderboard
            </TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">
              <Star className="h-4 w-4 mr-1" />
              Recent Awards
            </TabsTrigger>
          </TabsList>

          <TabsContent value="leaderboard">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">PBIS Points Leaderboard</CardTitle>
              </CardHeader>
              <CardContent>
                {leaderboardLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : leaderboard?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No points awarded yet. Start recognizing positive behaviors!
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Rank</TableHead>
                        <TableHead>Student</TableHead>
                        <TableHead>Grade</TableHead>
                        <TableHead className="text-right">Points</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leaderboard?.map((entry, idx) => (
                        <TableRow key={entry.studentId} data-testid={`row-leaderboard-${entry.studentId}`}>
                          <TableCell className="font-bold text-center">
                            {idx === 0 ? (
                              <span className="text-amber-500">1st</span>
                            ) : idx === 1 ? (
                              <span className="text-gray-400">2nd</span>
                            ) : idx === 2 ? (
                              <span className="text-orange-600">3rd</span>
                            ) : (
                              `${idx + 1}th`
                            )}
                          </TableCell>
                          <TableCell className="font-semibold">
                            {entry.lastName}, {entry.firstName}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">Grade {entry.grade}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant="secondary">
                              <Star className="h-3 w-3 mr-1" />
                              {entry.totalPoints}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Awards</CardTitle>
              </CardHeader>
              <CardContent>
                {behaviorsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : behaviors?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No awards yet. Click "Award Points" to get started!
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Student</TableHead>
                        <TableHead>Expectation</TableHead>
                        <TableHead>Points</TableHead>
                        <TableHead className="hidden md:table-cell">Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {behaviors?.map((b) => {
                        const exp = getExpectation(b.expectation);
                        const Icon = exp.icon;
                        return (
                          <TableRow key={b.id} data-testid={`row-award-${b.id}`}>
                            <TableCell className="text-sm text-muted-foreground">
                              {b.occurredAt ? format(new Date(b.occurredAt), "MMM d, yyyy") : "N/A"}
                            </TableCell>
                            <TableCell className="font-semibold">
                              {b.student.lastName}, {b.student.firstName}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="gap-1">
                                <Icon className={`h-3 w-3 ${exp.color}`} />
                                {exp.label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                <Star className="h-3 w-3 mr-1" />
                                {b.points}
                              </Badge>
                            </TableCell>
                            <TableCell className="hidden md:table-cell text-sm text-muted-foreground max-w-[250px] truncate">
                              {b.description || "-"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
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
