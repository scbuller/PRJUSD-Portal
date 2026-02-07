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
import { Loader2, Plus, Clock, Car, MapPin } from "lucide-react";
import { format } from "date-fns";

type TimeEntry = {
  id: number;
  userId: number;
  ticketId: number | null;
  siteId: number | null;
  entryDate: string;
  hours: string;
  description: string | null;
  workType: string | null;
  isBillable: boolean;
  approvedByUserId: number | null;
  approvalStatus: string;
  createdAt: string;
};

type MileageEntry = {
  id: number;
  userId: number;
  entryDate: string;
  fromSiteId: number | null;
  toSiteId: number | null;
  fromLocation: string | null;
  toLocation: string | null;
  miles: string;
  purpose: string | null;
  approvalStatus: string;
  createdAt: string;
};

export default function ItTimeMileage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [timeDialogOpen, setTimeDialogOpen] = useState(false);
  const [mileageDialogOpen, setMileageDialogOpen] = useState(false);

  const [hours, setHours] = useState("");
  const [timeDesc, setTimeDesc] = useState("");
  const [workType, setWorkType] = useState("repair");
  const [entryDate, setEntryDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const [miles, setMiles] = useState("");
  const [fromLoc, setFromLoc] = useState("");
  const [toLoc, setToLoc] = useState("");
  const [mileagePurpose, setMileagePurpose] = useState("");
  const [mileageDate, setMileageDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const { data: timeEntries = [], isLoading: timeLoading } = useQuery<TimeEntry[]>({
    queryKey: ["/api/it/time-entries"],
  });

  const { data: mileageEntries = [], isLoading: mileageLoading } = useQuery<MileageEntry[]>({
    queryKey: ["/api/it/mileage-entries"],
  });

  const createTimeMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/time-entries", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/time-entries"] });
      setTimeDialogOpen(false);
      setHours("");
      setTimeDesc("");
      toast({ title: "Time entry saved" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const createMileageMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/mileage-entries", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/mileage-entries"] });
      setMileageDialogOpen(false);
      setMiles("");
      setFromLoc("");
      setToLoc("");
      setMileagePurpose("");
      toast({ title: "Mileage entry saved" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const totalHours = timeEntries.reduce((sum, t) => sum + parseFloat(t.hours || "0"), 0);
  const totalMiles = mileageEntries.reduce((sum, m) => sum + parseFloat(m.miles || "0"), 0);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Time & Mileage</h1>
          <p className="text-muted-foreground mt-1">Track time spent and mileage between sites</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900"><Clock className="h-5 w-5 text-blue-600 dark:text-blue-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-hours">{totalHours.toFixed(1)}h</p>
                  <p className="text-sm text-muted-foreground">Total Hours Logged</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-green-100 dark:bg-green-900"><Car className="h-5 w-5 text-green-600 dark:text-green-300" /></div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-miles">{totalMiles.toFixed(1)} mi</p>
                  <p className="text-sm text-muted-foreground">Total Miles</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="time">
          <TabsList>
            <TabsTrigger value="time" data-testid="tab-time">Time Entries ({timeEntries.length})</TabsTrigger>
            <TabsTrigger value="mileage" data-testid="tab-mileage">Mileage ({mileageEntries.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="time" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Dialog open={timeDialogOpen} onOpenChange={setTimeDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-time"><Plus className="h-4 w-4 mr-2" />Log Time</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Log Time Entry</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Date</label>
                        <Input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} data-testid="input-time-date" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Hours</label>
                        <Input type="number" step="0.25" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="0.0" data-testid="input-hours" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Work Type</label>
                      <Select value={workType} onValueChange={setWorkType}>
                        <SelectTrigger data-testid="select-work-type"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="repair">Repair</SelectItem>
                          <SelectItem value="setup">Setup/Install</SelectItem>
                          <SelectItem value="maintenance">Maintenance</SelectItem>
                          <SelectItem value="training">Training</SelectItem>
                          <SelectItem value="meeting">Meeting</SelectItem>
                          <SelectItem value="travel">Travel</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Description</label>
                      <Textarea value={timeDesc} onChange={(e) => setTimeDesc(e.target.value)} rows={2} data-testid="input-time-description" />
                    </div>
                    <Button className="w-full" onClick={() => createTimeMutation.mutate({ entryDate, hours, workType, description: timeDesc || null })} disabled={!hours || createTimeMutation.isPending} data-testid="button-submit-time">
                      {createTimeMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save Entry
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                {timeLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : timeEntries.length === 0 ? (
                  <div className="text-center py-8"><Clock className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No time entries yet</p></div>
                ) : (
                  <div className="space-y-2">
                    {timeEntries.map((t) => (
                      <div key={t.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`time-row-${t.id}`}>
                        <Clock className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{t.hours}h</span>
                            {t.workType && <Badge variant="outline" className="text-xs capitalize">{t.workType}</Badge>}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground">{format(new Date(t.entryDate), "MMM d, yyyy")}</span>
                            {t.description && <span className="text-xs text-muted-foreground truncate">{t.description}</span>}
                          </div>
                        </div>
                        <Badge variant={t.approvalStatus === "approved" ? "default" : "secondary"}>{t.approvalStatus}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mileage" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Dialog open={mileageDialogOpen} onOpenChange={setMileageDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-mileage"><Plus className="h-4 w-4 mr-2" />Log Mileage</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Log Mileage</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Date</label>
                        <Input type="date" value={mileageDate} onChange={(e) => setMileageDate(e.target.value)} data-testid="input-mileage-date" />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Miles</label>
                        <Input type="number" step="0.1" value={miles} onChange={(e) => setMiles(e.target.value)} placeholder="0.0" data-testid="input-miles" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">From</label>
                      <Input value={fromLoc} onChange={(e) => setFromLoc(e.target.value)} placeholder="Starting location" data-testid="input-from-location" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">To</label>
                      <Input value={toLoc} onChange={(e) => setToLoc(e.target.value)} placeholder="Destination" data-testid="input-to-location" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Purpose</label>
                      <Input value={mileagePurpose} onChange={(e) => setMileagePurpose(e.target.value)} placeholder="Reason for travel" data-testid="input-mileage-purpose" />
                    </div>
                    <Button className="w-full" onClick={() => createMileageMutation.mutate({ entryDate: mileageDate, miles, fromLocation: fromLoc || null, toLocation: toLoc || null, purpose: mileagePurpose || null })} disabled={!miles || createMileageMutation.isPending} data-testid="button-submit-mileage">
                      {createMileageMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save Entry
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                {mileageLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : mileageEntries.length === 0 ? (
                  <div className="text-center py-8"><Car className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No mileage entries yet</p></div>
                ) : (
                  <div className="space-y-2">
                    {mileageEntries.map((m) => (
                      <div key={m.id} className="flex items-center gap-4 p-3 rounded-md border" data-testid={`mileage-row-${m.id}`}>
                        <Car className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{m.miles} miles</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-xs text-muted-foreground">{format(new Date(m.entryDate), "MMM d, yyyy")}</span>
                            {m.fromLocation && m.toLocation && <span className="text-xs text-muted-foreground">{m.fromLocation} to {m.toLocation}</span>}
                            {m.purpose && <span className="text-xs text-muted-foreground">{m.purpose}</span>}
                          </div>
                        </div>
                        <Badge variant={m.approvalStatus === "approved" ? "default" : "secondary"}>{m.approvalStatus}</Badge>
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
