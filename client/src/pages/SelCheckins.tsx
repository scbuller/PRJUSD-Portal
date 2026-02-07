import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useStudents } from "@/hooks/use-students";
import { useProfile } from "@/hooks/use-profile";
import { format, isToday } from "date-fns";
import type { SelCheckinWithStudent } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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

export default function SelCheckins() {
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedMood, setSelectedMood] = useState("");
  const [note, setNote] = useState("");
  const [needsFollowUp, setNeedsFollowUp] = useState(false);
  const [showFollowUpOnly, setShowFollowUpOnly] = useState(false);
  const [followUpDialogOpen, setFollowUpDialogOpen] = useState(false);
  const [followUpCheckinId, setFollowUpCheckinId] = useState<number | null>(null);
  const [followUpNotes, setFollowUpNotes] = useState("");
  const { toast } = useToast();

  const { data: profile } = useProfile();
  const { data: students } = useStudents();
  const { data: checkins, isLoading: checkinsLoading } = useQuery<SelCheckinWithStudent[]>({
    queryKey: ["/api/sel-checkins"],
  });

  const isStaff = profile?.role === "office" || profile?.role === "district_admin";

  const createMutation = useMutation({
    mutationFn: async (data: { studentId: number; mood: string; note?: string; needsFollowUp: boolean }) => {
      const res = await apiRequest("POST", "/api/sel-checkins", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sel-checkins"] });
      setSelectedStudent("");
      setSelectedMood("");
      setNote("");
      setNeedsFollowUp(false);
      toast({ title: "Check-In Recorded", description: "SEL check-in has been saved successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save check-in.", variant: "destructive" });
    },
  });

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

  const handleSubmit = () => {
    if (!selectedStudent || !selectedMood) return;
    createMutation.mutate({
      studentId: Number(selectedStudent),
      mood: selectedMood,
      note: note || undefined,
      needsFollowUp,
    });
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

  const todayCheckins = checkins?.filter((c) => c.checkinDate && isToday(new Date(c.checkinDate))) || [];
  const moodCounts = MOODS.map((m) => ({
    ...m,
    count: todayCheckins.filter((c) => c.mood === m.value).length,
  }));

  const filteredCheckins = showFollowUpOnly
    ? checkins?.filter((c) => c.needsFollowUp) || []
    : checkins || [];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
            SEL Check-Ins
          </h1>
          <p className="text-muted-foreground">
            Social-Emotional Learning check-ins to monitor student wellness.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">New Check-In</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Student</Label>
              <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                <SelectTrigger data-testid="select-checkin-student">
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
              <Label>How are you feeling?</Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {MOODS.map((mood) => {
                  const Icon = mood.icon;
                  const isSelected = selectedMood === mood.value;
                  return (
                    <button
                      key={mood.value}
                      type="button"
                      data-testid={`mood-${mood.value}`}
                      onClick={() => setSelectedMood(mood.value)}
                      className={`
                        flex flex-col items-center gap-2 p-4 rounded-md border-2 transition-colors cursor-pointer
                        ${isSelected
                          ? `${mood.bgClass} border-current ring-2 ring-offset-2`
                          : "border-border hover-elevate"
                        }
                      `}
                    >
                      <Icon className={`h-8 w-8 ${mood.color}`} />
                      <span className={`text-sm font-medium ${isSelected ? mood.color : "text-muted-foreground"}`}>
                        {mood.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Note (optional)</Label>
              <Textarea
                placeholder="Any additional context about how the student is feeling..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                data-testid="input-checkin-note"
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="needs-follow-up"
                checked={needsFollowUp}
                onCheckedChange={(checked) => setNeedsFollowUp(checked === true)}
                data-testid="checkbox-follow-up"
              />
              <Label htmlFor="needs-follow-up" className="cursor-pointer">
                Needs Follow Up
              </Label>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={!selectedStudent || !selectedMood || createMutation.isPending}
              data-testid="button-checkin-submit"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Heart className="h-4 w-4 mr-2" />
              )}
              Submit Check-In
            </Button>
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
                Show only needs follow-up
              </Label>
            </div>
          </CardHeader>
          <CardContent>
            {checkinsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filteredCheckins.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {showFollowUpOnly
                  ? "No check-ins needing follow-up."
                  : "No check-ins recorded yet."}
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
                            {checkin.needsFollowUp && (
                              <Badge variant="destructive" className="text-xs">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Follow-Up
                              </Badge>
                            )}
                          </div>
                          {checkin.note && (
                            <p className="text-sm text-muted-foreground mt-1 truncate max-w-md" data-testid={`text-checkin-note-${checkin.id}`}>
                              {checkin.note}
                            </p>
                          )}
                          {checkin.followUpNotes && (
                            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                              <MessageSquare className="h-3 w-3 flex-shrink-0" />
                              <span className="truncate max-w-md">{checkin.followUpNotes}</span>
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {checkin.checkinDate ? format(new Date(checkin.checkinDate), "MMM d, yyyy h:mm a") : "N/A"}
                          </p>
                        </div>
                      </div>
                      {isStaff && checkin.needsFollowUp && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleFollowUp(checkin)}
                          data-testid={`button-follow-up-${checkin.id}`}
                        >
                          <MessageSquare className="h-4 w-4 mr-1" />
                          Add Note
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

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
      </div>
    </Layout>
  );
}
