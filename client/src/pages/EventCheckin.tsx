import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useProfile } from "@/hooks/use-profile";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { CalendarCheck, Users, Plus, MapPin, Loader2 } from "lucide-react";

type Event = {
  id: number;
  title: string;
  description: string | null;
  eventType: string;
  location: string | null;
  startTime: string;
  endTime: string | null;
  targetGrades: string | null;
  checkinCount?: number;
};

type Checkin = {
  id: number;
  eventId: number;
  studentId: number;
  checkedInAt: string;
  studentName?: string;
};

type Student = {
  id: number;
  firstName: string;
  lastName: string;
  grade: number;
};

const eventTypeConfig: Record<string, { label: string }> = {
  assembly: { label: "Assembly" },
  flex_period: { label: "Flex Period" },
  activity: { label: "Activity" },
  field_trip: { label: "Field Trip" },
  meeting: { label: "Meeting" },
  other: { label: "Other" },
};

function formatEventType(type: string): string {
  return eventTypeConfig[type]?.label || type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function EventCheckin() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [checkinDialogOpen, setCheckinDialogOpen] = useState(false);
  const [expandedEventId, setExpandedEventId] = useState<number | null>(null);
  const [checkinEventId, setCheckinEventId] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState("assembly");
  const [location, setLocation] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [targetGrades, setTargetGrades] = useState("");

  const [selectedStudent, setSelectedStudent] = useState("");

  const { toast } = useToast();
  const { data: profile } = useProfile();
  const canCreate = profile?.role === "site_leader" || profile?.role === "district_admin";

  const { data: events, isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: checkins, isLoading: checkinsLoading } = useQuery<Checkin[]>({
    queryKey: ["/api/events", expandedEventId, "checkins"],
    enabled: expandedEventId !== null,
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      eventType: string;
      location?: string;
      startTime: string;
      endTime?: string;
      targetGrades?: string;
    }) => {
      const res = await apiRequest("POST", "/api/events", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setCreateDialogOpen(false);
      setTitle("");
      setDescription("");
      setEventType("assembly");
      setLocation("");
      setStartTime("");
      setEndTime("");
      setTargetGrades("");
      toast({ title: "Event Created", description: "The event has been created successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create event.", variant: "destructive" });
    },
  });

  const checkinMutation = useMutation({
    mutationFn: async ({ eventId, studentId }: { eventId: number; studentId: number }) => {
      const res = await apiRequest("POST", `/api/events/${eventId}/checkins`, { studentId });
      return res.json();
    },
    onSuccess: () => {
      if (checkinEventId) {
        queryClient.invalidateQueries({ queryKey: ["/api/events", checkinEventId, "checkins"] });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setCheckinDialogOpen(false);
      setSelectedStudent("");
      toast({ title: "Checked In", description: "Student has been checked in." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to check in student.", variant: "destructive" });
    },
  });

  const handleCreateEvent = () => {
    if (!title.trim() || !startTime) return;
    createEventMutation.mutate({
      title: title.trim(),
      description: description.trim() || undefined,
      eventType,
      location: location.trim() || undefined,
      startTime,
      endTime: endTime || undefined,
      targetGrades: targetGrades.trim() || undefined,
    });
  };

  const handleCheckin = () => {
    if (!selectedStudent || !checkinEventId) return;
    checkinMutation.mutate({ eventId: checkinEventId, studentId: Number(selectedStudent) });
  };

  const handleEventClick = (eventId: number) => {
    setExpandedEventId(expandedEventId === eventId ? null : eventId);
  };

  const openCheckinDialog = (eventId: number) => {
    setCheckinEventId(eventId);
    setCheckinDialogOpen(true);
    setSelectedStudent("");
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold flex items-center gap-2" data-testid="text-page-title">
              <CalendarCheck className="h-6 w-6" />
              Events & Check-In
            </h1>
            <p className="text-muted-foreground">Manage events and track student check-ins.</p>
          </div>
          {canCreate && (
            <Button onClick={() => setCreateDialogOpen(true)} data-testid="button-new-event">
              <Plus className="h-4 w-4 mr-2" />
              New Event
            </Button>
          )}
        </div>

        {eventsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-2/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : events?.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CalendarCheck className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground text-center">No events scheduled yet.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {events?.map((event) => (
              <Card
                key={event.id}
                data-testid={`card-event-${event.id}`}
                className="cursor-pointer"
                onClick={() => handleEventClick(event.id)}
              >
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                  <div className="space-y-1 min-w-0">
                    <CardTitle className="text-lg leading-tight">{event.title}</CardTitle>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{formatEventType(event.eventType)}</Badge>
                      {event.targetGrades && (
                        <Badge variant="secondary" className="text-xs">
                          Grades: {event.targetGrades}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground shrink-0 mt-1">
                    <Users className="h-4 w-4" />
                    <span className="text-sm font-medium">{event.checkinCount ?? 0}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    {event.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {event.location}
                      </span>
                    )}
                    <span>{format(new Date(event.startTime), "MMM d, yyyy 'at' h:mm a")}</span>
                    {event.endTime && (
                      <span>- {format(new Date(event.endTime), "h:mm a")}</span>
                    )}
                  </div>
                  {event.description && (
                    <p className="text-sm text-muted-foreground mt-2">{event.description}</p>
                  )}

                  {expandedEventId === event.id && (
                    <div className="mt-4 pt-4 border-t border-border space-y-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold">Check-Ins</h4>
                        <Button
                          size="sm"
                          onClick={() => openCheckinDialog(event.id)}
                          data-testid={`button-checkin-${event.id}`}
                        >
                          <Plus className="h-3.5 w-3.5 mr-1" />
                          Check In Student
                        </Button>
                      </div>
                      {checkinsLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-3/4" />
                        </div>
                      ) : checkins?.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No check-ins yet.</p>
                      ) : (
                        <div className="space-y-1">
                          {checkins?.map((c) => (
                            <div
                              key={c.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-sm py-1"
                            >
                              <span className="font-medium">{c.studentName || `Student #${c.studentId}`}</span>
                              <span className="text-muted-foreground text-xs">
                                {format(new Date(c.checkedInAt), "h:mm a")}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>New Event</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  placeholder="Event title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  data-testid="input-event-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Textarea
                  placeholder="Event description..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  data-testid="input-event-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Event Type</Label>
                <Select value={eventType} onValueChange={setEventType}>
                  <SelectTrigger data-testid="select-event-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assembly">Assembly</SelectItem>
                    <SelectItem value="flex_period">Flex Period</SelectItem>
                    <SelectItem value="activity">Activity</SelectItem>
                    <SelectItem value="field_trip">Field Trip</SelectItem>
                    <SelectItem value="meeting">Meeting</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Location (optional)</Label>
                <Input
                  placeholder="e.g. Gymnasium, Room 101"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  data-testid="input-event-location"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    data-testid="input-event-start"
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Time (optional)</Label>
                  <Input
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    data-testid="input-event-end"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Target Grades (optional)</Label>
                <Input
                  placeholder="e.g. 9, 10, 11"
                  value={targetGrades}
                  onChange={(e) => setTargetGrades(e.target.value)}
                  data-testid="input-event-grades"
                />
              </div>
              <Button
                className="w-full"
                onClick={handleCreateEvent}
                disabled={!title.trim() || !startTime || createEventMutation.isPending}
                data-testid="button-submit-event"
              >
                {createEventMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CalendarCheck className="h-4 w-4 mr-2" />
                )}
                Create Event
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={checkinDialogOpen} onOpenChange={setCheckinDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Check In Student</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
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
              <Button
                className="w-full"
                onClick={handleCheckin}
                disabled={!selectedStudent || checkinMutation.isPending}
                data-testid="button-submit-checkin"
              >
                {checkinMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Users className="h-4 w-4 mr-2" />
                )}
                Check In
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
