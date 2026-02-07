import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Calendar, DoorOpen, Clock } from "lucide-react";
import { format } from "date-fns";

type CalendarEvent = {
  id: number;
  title: string;
  description: string | null;
  eventType: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  siteId: number | null;
  roomId: number | null;
  createdByUserId: number | null;
  createdByName: string | null;
  isRecurring: boolean;
  createdAt: string;
};

type RoomReservation = {
  id: number;
  roomId: number;
  reservedByUserId: number;
  reservedByName: string | null;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  status: string;
  attendeeCount: number | null;
  setupNotes: string | null;
  createdAt: string;
};

const eventTypeColors: Record<string, string> = {
  meeting: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  maintenance: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  deployment: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  training: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  other: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
};

export default function ItCalendarReservations() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [reservationDialogOpen, setReservationDialogOpen] = useState(false);

  const [eventTitle, setEventTitle] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [eventType, setEventType] = useState("meeting");
  const [eventStart, setEventStart] = useState("");
  const [eventEnd, setEventEnd] = useState("");

  const [resTitle, setResTitle] = useState("");
  const [resDesc, setResDesc] = useState("");
  const [resRoomId, setResRoomId] = useState("");
  const [resStart, setResStart] = useState("");
  const [resEnd, setResEnd] = useState("");
  const [resAttendees, setResAttendees] = useState("");

  const { data: events = [], isLoading: eventsLoading } = useQuery<CalendarEvent[]>({
    queryKey: ["/api/it/calendar-events"],
  });

  const { data: reservations = [], isLoading: reservationsLoading } = useQuery<RoomReservation[]>({
    queryKey: ["/api/it/room-reservations"],
  });

  const { data: rooms = [] } = useQuery<any[]>({
    queryKey: ["/api/it/rooms"],
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/calendar-events", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/calendar-events"] });
      setEventDialogOpen(false);
      setEventTitle("");
      setEventDesc("");
      setEventStart("");
      setEventEnd("");
      toast({ title: "Event created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const createReservationMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/room-reservations", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/room-reservations"] });
      setReservationDialogOpen(false);
      setResTitle("");
      setResDesc("");
      setResRoomId("");
      setResStart("");
      setResEnd("");
      setResAttendees("");
      toast({ title: "Reservation created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const upcomingEvents = events.filter((e) => new Date(e.startTime) >= new Date()).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Calendar & Room Reservations</h1>
          <p className="text-muted-foreground mt-1">Schedule IT events and reserve rooms</p>
        </div>

        <Tabs defaultValue="events">
          <TabsList>
            <TabsTrigger value="events" data-testid="tab-events">Calendar Events ({events.length})</TabsTrigger>
            <TabsTrigger value="reservations" data-testid="tab-reservations">Room Reservations ({reservations.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="events" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-event"><Plus className="h-4 w-4 mr-2" />New Event</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Create Calendar Event</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="text-sm font-medium">Title</label>
                      <Input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Event title" data-testid="input-event-title" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Type</label>
                      <Select value={eventType} onValueChange={setEventType}>
                        <SelectTrigger data-testid="select-event-type"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="meeting">Meeting</SelectItem>
                          <SelectItem value="maintenance">Maintenance</SelectItem>
                          <SelectItem value="deployment">Deployment</SelectItem>
                          <SelectItem value="training">Training</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Start</label>
                        <Input type="datetime-local" value={eventStart} onChange={(e) => setEventStart(e.target.value)} data-testid="input-event-start" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">End</label>
                        <Input type="datetime-local" value={eventEnd} onChange={(e) => setEventEnd(e.target.value)} data-testid="input-event-end" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Description</label>
                      <Textarea value={eventDesc} onChange={(e) => setEventDesc(e.target.value)} rows={2} data-testid="input-event-description" />
                    </div>
                    <Button className="w-full" onClick={() => createEventMutation.mutate({ title: eventTitle, eventType, startTime: new Date(eventStart).toISOString(), endTime: new Date(eventEnd).toISOString(), description: eventDesc || null })} disabled={!eventTitle.trim() || !eventStart || !eventEnd || createEventMutation.isPending} data-testid="button-submit-event">
                      {createEventMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Create Event
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                {eventsLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : events.length === 0 ? (
                  <div className="text-center py-8"><Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No events scheduled</p></div>
                ) : (
                  <div className="space-y-2">
                    {upcomingEvents.map((event) => (
                      <div key={event.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`event-row-${event.id}`}>
                        <Calendar className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{event.title}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-xs text-muted-foreground">{format(new Date(event.startTime), "MMM d, h:mm a")} - {format(new Date(event.endTime), "h:mm a")}</span>
                            {event.createdByName && <span className="text-xs text-muted-foreground">by {event.createdByName}</span>}
                          </div>
                        </div>
                        <Badge className={eventTypeColors[event.eventType] || eventTypeColors.other}>{event.eventType}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reservations" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Dialog open={reservationDialogOpen} onOpenChange={setReservationDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-reservation"><Plus className="h-4 w-4 mr-2" />Reserve Room</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Reserve a Room</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="text-sm font-medium">Title</label>
                      <Input value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="Meeting title" data-testid="input-res-title" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Room</label>
                      <Select value={resRoomId} onValueChange={setResRoomId}>
                        <SelectTrigger data-testid="select-res-room"><SelectValue placeholder="Select room" /></SelectTrigger>
                        <SelectContent>
                          {rooms.map((r: any) => <SelectItem key={r.id} value={r.id.toString()}>Room {r.roomNumber}{r.roomName ? ` - ${r.roomName}` : ""}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Start</label>
                        <Input type="datetime-local" value={resStart} onChange={(e) => setResStart(e.target.value)} data-testid="input-res-start" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">End</label>
                        <Input type="datetime-local" value={resEnd} onChange={(e) => setResEnd(e.target.value)} data-testid="input-res-end" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Attendees</label>
                      <Input type="number" value={resAttendees} onChange={(e) => setResAttendees(e.target.value)} placeholder="Number of attendees" data-testid="input-res-attendees" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Description</label>
                      <Textarea value={resDesc} onChange={(e) => setResDesc(e.target.value)} rows={2} data-testid="input-res-description" />
                    </div>
                    <Button className="w-full" onClick={() => createReservationMutation.mutate({ title: resTitle, roomId: Number(resRoomId), startTime: new Date(resStart).toISOString(), endTime: new Date(resEnd).toISOString(), description: resDesc || null, attendeeCount: resAttendees ? Number(resAttendees) : null })} disabled={!resTitle.trim() || !resRoomId || !resStart || !resEnd || createReservationMutation.isPending} data-testid="button-submit-reservation">
                      {createReservationMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Reserve Room
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                {reservationsLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : reservations.length === 0 ? (
                  <div className="text-center py-8"><DoorOpen className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No reservations yet</p></div>
                ) : (
                  <div className="space-y-2">
                    {reservations.map((res) => (
                      <div key={res.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`reservation-row-${res.id}`}>
                        <DoorOpen className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{res.title}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-xs text-muted-foreground">{format(new Date(res.startTime), "MMM d, h:mm a")} - {format(new Date(res.endTime), "h:mm a")}</span>
                            {res.reservedByName && <span className="text-xs text-muted-foreground">by {res.reservedByName}</span>}
                            {res.attendeeCount && <span className="text-xs text-muted-foreground">{res.attendeeCount} attendees</span>}
                          </div>
                        </div>
                        <Badge variant={res.status === "confirmed" ? "default" : "secondary"}>{res.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
