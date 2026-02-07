import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useIncidents } from "@/hooks/use-incidents";
import { useProfile } from "@/hooks/use-profile";
import { format } from "date-fns";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  Search,
  PlusCircle,
  Filter,
  CheckCircle2,
  Clock,
  CircleDot,
  XCircle,
  Gavel,
} from "lucide-react";
import { incidentTypeEnum } from "@shared/schema";

const statusConfig: Record<string, { label: string; icon: any; className: string }> = {
  pending: { label: "Pending", icon: Clock, className: "border-yellow-500/30 text-yellow-700 dark:text-yellow-400" },
  in_progress: { label: "In Progress", icon: CircleDot, className: "border-blue-500/30 text-blue-700 dark:text-blue-400" },
  completed: { label: "Completed", icon: CheckCircle2, className: "border-green-500/30 text-green-700 dark:text-green-400" },
  cancelled: { label: "Cancelled", icon: XCircle, className: "border-muted-foreground/30 text-muted-foreground" },
};

export default function IncidentsList() {
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedIncident, setSelectedIncident] = useState<any>(null);
  const [consequenceNotes, setConsequenceNotes] = useState("");
  const [consequenceStatus, setConsequenceStatus] = useState("");
  const [teacherNotified, setTeacherNotified] = useState(false);
  const { data: incidents, isLoading } = useIncidents(
    filterType !== "all" ? { type: filterType } : undefined
  );
  const { data: profile } = useProfile();
  const { toast } = useToast();

  const canManageConsequences = profile?.role === 'site_leader' || profile?.role === 'district_admin';

  const updateConsequence = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const res = await apiRequest("PATCH", `/api/incidents/${id}/consequence`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/incidents'] });
      setSelectedIncident(null);
      toast({ title: "Updated", description: "Consequence status updated successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update consequence.", variant: "destructive" });
    },
  });

  const openConsequenceDialog = (incident: any) => {
    setSelectedIncident(incident);
    setConsequenceNotes(incident.consequenceNotes || "");
    setConsequenceStatus(incident.consequenceStatus || "pending");
    setTeacherNotified(incident.teacherNotified || false);
  };

  const filteredIncidents = incidents?.filter(inc => {
    const fullName = `${inc.student.firstName} ${inc.student.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(search.toLowerCase());
    const matchesStatus = filterStatus === "all" || (inc as any).consequenceStatus === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">Incidents</h1>
            <p className="text-muted-foreground">Manage and track student behavioral reports.</p>
          </div>
          <Link href="/incidents/new">
            <Button className="shadow-sm" data-testid="button-new-incident">
              <PlusCircle className="mr-2 h-4 w-4" /> New Incident
            </Button>
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-xl border border-border shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by student name..."
              className="pl-9 bg-background"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search"
            />
          </div>
          <div className="w-full sm:w-[180px]">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="bg-background" data-testid="select-type-filter">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {incidentTypeEnum.enumValues.map((type) => (
                  <SelectItem key={type} value={type} className="capitalize">
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {canManageConsequences && (
            <div className="w-full sm:w-[180px]">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="bg-background" data-testid="select-status-filter">
                  <Gavel className="mr-2 h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-[140px]">Date</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Level</TableHead>
                {canManageConsequences && <TableHead>Status</TableHead>}
                <TableHead className="hidden md:table-cell">Location</TableHead>
                <TableHead className="hidden lg:table-cell">Description</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={canManageConsequences ? 8 : 7} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : filteredIncidents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={canManageConsequences ? 8 : 7} className="h-32 text-center text-muted-foreground">
                    No incidents found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredIncidents?.map((incident: any) => {
                  const status = statusConfig[(incident as any).consequenceStatus || 'pending'] || statusConfig.pending;
                  const StatusIcon = status.icon;
                  return (
                    <TableRow key={incident.id} className="group hover:bg-muted/30 transition-colors" data-testid={`row-incident-${incident.id}`}>
                      <TableCell className="font-medium text-xs text-muted-foreground">
                        {incident.occurredAt && format(new Date(incident.occurredAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        <Link href={`/students/${incident.studentId}`}>
                          <span className="hover:underline cursor-pointer" data-testid={`text-student-${incident.id}`}>
                            {incident.student.lastName}, {incident.student.firstName}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize font-normal border-primary/10 bg-primary/5 text-primary">
                          {incident.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          data-testid={`badge-level-${incident.id}`}
                          className={`font-normal text-xs ${
                            incident.referralLevel === 'minor'
                              ? 'border-amber-500/30 text-amber-700 dark:text-amber-400'
                              : 'border-red-500/30 text-red-700 dark:text-red-400'
                          }`}
                        >
                          {incident.referralLevel === 'minor' ? 'Minor' : 'Major'}
                        </Badge>
                      </TableCell>
                      {canManageConsequences && (
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`font-normal text-xs gap-1 ${status.className}`}
                            data-testid={`badge-status-${incident.id}`}
                          >
                            <StatusIcon className="h-3 w-3" />
                            {status.label}
                          </Badge>
                        </TableCell>
                      )}
                      <TableCell className="hidden md:table-cell text-muted-foreground text-sm capitalize">
                        {incident.location?.replace(/_/g, ' ') || "N/A"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell max-w-[200px] truncate text-muted-foreground text-sm">
                        {incident.description}
                      </TableCell>
                      <TableCell className="text-right">
                        {canManageConsequences ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8"
                            onClick={() => openConsequenceDialog(incident)}
                            data-testid={`button-manage-${incident.id}`}
                          >
                            Manage
                          </Button>
                        ) : (
                          <Link href={`/students/${incident.studentId}`}>
                            <Button variant="ghost" size="sm" className="h-8">
                              View
                            </Button>
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={!!selectedIncident} onOpenChange={(open) => !open && setSelectedIncident(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gavel className="h-5 w-5" />
              Consequence Tracking
            </DialogTitle>
          </DialogHeader>
          {selectedIncident && (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-3 space-y-1">
                <p className="text-sm font-medium" data-testid="text-dialog-student">
                  {selectedIncident.student.lastName}, {selectedIncident.student.firstName} - Grade {selectedIncident.student.grade}
                </p>
                <p className="text-xs text-muted-foreground">
                  {selectedIncident.type} ({selectedIncident.referralLevel}) - {selectedIncident.occurredAt && format(new Date(selectedIncident.occurredAt), "MMM d, yyyy")}
                </p>
                <p className="text-xs text-muted-foreground">{selectedIncident.description}</p>
                {selectedIncident.adminAction && (
                  <p className="text-xs text-muted-foreground">
                    Admin Action: <span className="capitalize">{selectedIncident.adminAction.replace(/_/g, ' ')}</span>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Consequence Status</Label>
                <Select value={consequenceStatus} onValueChange={setConsequenceStatus}>
                  <SelectTrigger data-testid="select-consequence-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Follow-Up Notes</Label>
                <Textarea
                  value={consequenceNotes}
                  onChange={(e) => setConsequenceNotes(e.target.value)}
                  placeholder="Document consequence details, follow-up actions, parent communication..."
                  className="resize-none"
                  rows={3}
                  data-testid="input-consequence-notes"
                />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  checked={teacherNotified}
                  onCheckedChange={(checked) => setTeacherNotified(!!checked)}
                  id="teacher-notified"
                  data-testid="checkbox-teacher-notified"
                />
                <Label htmlFor="teacher-notified" className="text-sm">
                  Teacher has been notified of outcome
                </Label>
              </div>

              {selectedIncident.resolvedAt && (
                <p className="text-xs text-muted-foreground">
                  Resolved: {format(new Date(selectedIncident.resolvedAt), "MMM d, yyyy h:mm a")}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setSelectedIncident(null)} data-testid="button-cancel-consequence">
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    updateConsequence.mutate({
                      id: selectedIncident.id,
                      data: {
                        consequenceStatus,
                        consequenceNotes: consequenceNotes || undefined,
                        teacherNotified,
                      },
                    });
                  }}
                  disabled={updateConsequence.isPending}
                  data-testid="button-save-consequence"
                >
                  {updateConsequence.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
