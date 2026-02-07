import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { format } from "date-fns";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { Student, IncidentWithStudent, InterventionWithDetails } from "@shared/schema";
import { CALPADS_RACE_CODES, getCalpadsFederalRaceCategory } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Loader2, User, PlusCircle, ChevronDown, ArrowLeft, MapPin, AlertTriangle, Shield, Calendar, Monitor, FileCheck, CheckCircle, XCircle, Download, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

function formatLabel(value: string | null | undefined): string {
  if (!value) return "N/A";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function StudentProfile() {
  const [, params] = useRoute("/students/:id");
  const id = params?.id;

  const { data: student, isLoading: studentLoading } = useQuery<Student>({
    queryKey: ["/api/students", id],
    queryFn: () => fetch(`/api/students/${id}`, { credentials: "include" }).then((r) => r.json()),
    enabled: !!id,
  });

  const { data: incidents, isLoading: incidentsLoading } = useQuery<IncidentWithStudent[]>({
    queryKey: ["/api/incidents", { studentId: id }],
    queryFn: () => fetch(`/api/incidents?studentId=${id}`, { credentials: "include" }).then((r) => r.json()),
    enabled: !!id,
  });

  const { data: interventions, isLoading: interventionsLoading } = useQuery<InterventionWithDetails[]>({
    queryKey: ["/api/interventions", { studentId: id }],
    queryFn: () => fetch(`/api/interventions?studentId=${id}`, { credentials: "include" }).then((r) => r.json()),
    enabled: !!id,
  });

  const isLoading = studentLoading || incidentsLoading || interventionsLoading;

  const minorCount = incidents?.filter((i) => i.referralLevel === "minor").length ?? 0;
  const majorCount = incidents?.filter((i) => i.referralLevel === "major").length ?? 0;

  const lastIncidentDate = incidents?.length
    ? incidents.reduce((latest, inc) => {
        const d = inc.occurredAt ? new Date(inc.occurredAt) : new Date(0);
        return d > latest ? d : latest;
      }, new Date(0))
    : null;

  const behaviorCounts: Record<string, number> = {};
  const locationCounts: Record<string, number> = {};
  const monthCounts: Record<string, number> = {};

  incidents?.forEach((inc) => {
    if (inc.type) {
      behaviorCounts[inc.type] = (behaviorCounts[inc.type] || 0) + 1;
    }
    if (inc.location) {
      locationCounts[inc.location] = (locationCounts[inc.location] || 0) + 1;
    }
    if (inc.occurredAt) {
      const monthKey = format(new Date(inc.occurredAt), "yyyy-MM");
      monthCounts[monthKey] = (monthCounts[monthKey] || 0) + 1;
    }
  });

  const topBehaviors = Object.entries(behaviorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topLocations = Object.entries(locationCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const trendData = Object.entries(monthCounts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, count]) => ({
      month: format(new Date(month + "-01"), "MMM yyyy"),
      incidents: count,
    }));

  const sortedIncidents = incidents
    ? [...incidents].sort((a, b) => {
        const da = a.occurredAt ? new Date(a.occurredAt).getTime() : 0;
        const db = b.occurredAt ? new Date(b.occurredAt).getTime() : 0;
        return db - da;
      })
    : [];

  const sortedInterventions = interventions
    ? [...interventions].sort((a, b) => {
        const da = a.occurredAt ? new Date(a.occurredAt).getTime() : 0;
        const db = b.occurredAt ? new Date(b.occurredAt).getTime() : 0;
        return db - da;
      })
    : [];

  if (isLoading) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </Layout>
    );
  }

  if (!student) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <User className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Student Not Found</h2>
          <p className="text-muted-foreground mb-4">The requested student profile could not be found.</p>
          <Link href="/students">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Students
            </Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-2">
          <Link href="/students">
            <Button variant="ghost" size="sm" data-testid="button-back-students">
              <ArrowLeft className="mr-1 h-4 w-4" />
              Students
            </Button>
          </Link>
        </div>

        <Card data-testid="card-student-header">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row md:items-start gap-6">
              <div className="bg-secondary p-4 rounded-full shrink-0 self-start">
                <User className="h-10 w-10 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-3">
                <div>
                  <h1 className="text-2xl font-display font-bold" data-testid="text-student-name">
                    {student.lastName}, {student.firstName}
                  </h1>
                  <p className="text-muted-foreground text-sm" data-testid="text-student-id">
                    ID: {student.studentId}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" data-testid="badge-grade">Grade {student.grade}</Badge>
                  <Badge variant="secondary" data-testid="badge-gender">{formatLabel(student.gender)}</Badge>
                  <Badge variant="secondary" data-testid="badge-ethnicity">
                    {getCalpadsFederalRaceCategory(
                      student.hispanicLatino ?? false,
                      student.raceCodes ?? null,
                      student.raceMissing ?? false,
                      student.hispanicMissing ?? false
                    )}
                  </Badge>
                  {student.raceCodes && student.raceCodes.length > 0 && (
                    <Badge variant="outline" data-testid="badge-race-detail">
                      {student.raceCodes.map(c => CALPADS_RACE_CODES[c] || c).join(', ')}
                    </Badge>
                  )}
                  {student.iepStatus && (
                    <Badge variant="outline" className="border-blue-500/30 text-blue-700 dark:text-blue-400" data-testid="badge-iep">
                      IEP
                    </Badge>
                  )}
                  {student.elStatus && (
                    <Badge variant="outline" className="border-green-500/30 text-green-700 dark:text-green-400" data-testid="badge-el">
                      EL
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-4 md:gap-6 text-sm">
                <div className="text-center" data-testid="stat-total-incidents">
                  <p className="text-2xl font-bold">{incidents?.length ?? 0}</p>
                  <p className="text-muted-foreground">Incidents</p>
                </div>
                <div className="text-center" data-testid="stat-total-interventions">
                  <p className="text-2xl font-bold">{interventions?.length ?? 0}</p>
                  <p className="text-muted-foreground">Interventions</p>
                </div>
                <div className="text-center" data-testid="stat-last-incident">
                  <p className="text-sm font-semibold">
                    {lastIncidentDate && lastIncidentDate.getTime() > 0
                      ? format(lastIncidentDate, "MMM d, yyyy")
                      : "None"}
                  </p>
                  <p className="text-muted-foreground">Last Incident</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Link href={`/incidents/new?studentId=${student.id}`}>
            <Button data-testid="button-new-incident">
              <PlusCircle className="mr-2 h-4 w-4" />
              New Incident
            </Button>
          </Link>
          <Link href={`/incidents/new?studentId=${student.id}`}>
            <Button variant="outline" data-testid="button-new-intervention">
              <Shield className="mr-2 h-4 w-4" />
              New Intervention
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card data-testid="card-referral-breakdown">
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Referral Breakdown</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <div>
                  <span className="text-2xl font-bold" data-testid="text-minor-count">{minorCount}</span>
                  <Badge
                    variant="outline"
                    className="ml-2 border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs"
                  >
                    Minor
                  </Badge>
                </div>
                <div>
                  <span className="text-2xl font-bold" data-testid="text-major-count">{majorCount}</span>
                  <Badge
                    variant="outline"
                    className="ml-2 border-red-500/30 text-red-700 dark:text-red-400 text-xs"
                  >
                    Major
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-top-behaviors">
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Behaviors</CardTitle>
            </CardHeader>
            <CardContent>
              {topBehaviors.length === 0 ? (
                <p className="text-sm text-muted-foreground">No data</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {topBehaviors.map(([type, count]) => (
                    <Badge key={type} variant="secondary" className="capitalize">
                      {formatLabel(type)} ({count})
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-top-locations">
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Locations</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {topLocations.length === 0 ? (
                <p className="text-sm text-muted-foreground">No data</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {topLocations.map(([loc, count]) => (
                    <Badge key={loc} variant="secondary" className="capitalize">
                      {formatLabel(loc)} ({count})
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {trendData.length > 1 && (
          <Card data-testid="card-trend-chart">
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Incident Trend</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="incidents"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary) / 0.2)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        <StudentDevicesSection studentId={student.id} />
        <StudentAupSection studentId={student.id} />
        <StudentInsuranceSection studentId={student.id} />

        <Tabs defaultValue="incidents" data-testid="tabs-history">
          <TabsList>
            <TabsTrigger value="incidents" data-testid="tab-incidents">
              Incidents ({incidents?.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="interventions" data-testid="tab-interventions">
              Interventions ({interventions?.length ?? 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="incidents">
            <Card>
              <CardContent className="p-0">
                {sortedIncidents.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    No incidents recorded for this student.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {sortedIncidents.map((incident) => (
                      <IncidentRow key={incident.id} incident={incident} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="interventions">
            <Card>
              <CardContent className="p-0">
                {sortedInterventions.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    No interventions recorded for this student.
                  </div>
                ) : (
                  <Table>
                    <TableHeader className="bg-muted/30">
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedInterventions.map((intervention) => (
                        <TableRow key={intervention.id} data-testid={`row-intervention-${intervention.id}`}>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {intervention.occurredAt
                              ? format(new Date(intervention.occurredAt), "MMM d, yyyy")
                              : "N/A"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="capitalize">
                              {formatLabel(intervention.type)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {intervention.description}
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

function StudentDevicesSection({ studentId }: { studentId: number }) {
  const { data: devices = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/devices/student', studentId],
    queryFn: () => fetch(`/api/devices/student/${studentId}`, { credentials: "include" }).then(r => r.json()),
    enabled: !!studentId,
  });

  return (
    <Card data-testid="card-student-devices">
      <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">Assigned Devices</CardTitle>
        <Monitor className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : devices.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No devices assigned</p>
        ) : (
          <div className="space-y-2">
            {devices.map((device: any) => (
              <div key={device.id} className="flex items-center justify-between p-2 border rounded-md" data-testid={`student-device-${device.id}`}>
                <div className="flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{device.deviceName}</p>
                    <p className="text-xs text-muted-foreground">{device.serialNumber || 'No serial'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{device.deviceType}</Badge>
                  <Badge variant={device.status === 'available' ? 'default' : device.status === 'assigned' ? 'secondary' : 'destructive'}>
                    {device.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StudentAupSection({ studentId }: { studentId: number }) {
  const { data: signatures = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/aup-signatures/student', studentId],
    queryFn: () => fetch(`/api/aup-signatures/student/${studentId}`, { credentials: "include" }).then(r => r.json()),
    enabled: !!studentId,
  });

  return (
    <Card data-testid="card-student-aup">
      <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">AUP Status</CardTitle>
        <FileCheck className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : signatures.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No AUP records found</p>
        ) : (
          <div className="space-y-2">
            {signatures.map((sig: any) => (
              <div key={sig.id} className="flex items-center justify-between p-2 border rounded-md" data-testid={`student-aup-${sig.id}`}>
                <div className="flex items-center gap-2">
                  {sig.signedAt ? (
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                  )}
                  <div>
                    <p className="text-sm font-medium">{sig.document?.title || 'AUP Document'}</p>
                    <p className="text-xs text-muted-foreground">
                      {sig.signedAt ? `Signed ${new Date(sig.signedAt).toLocaleDateString()}` : 'Not signed'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={sig.signedAt ? 'default' : 'destructive'}>
                    {sig.signedAt ? 'Signed' : 'Pending'}
                  </Badge>
                  {sig.document?.id && (
                    <Button variant="outline" size="icon" asChild data-testid={`button-download-student-aup-${sig.id}`}>
                      <a href={`/api/aup-documents/${sig.document.id}/download`} download>
                        <Download className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StudentInsuranceSection({ studentId }: { studentId: number }) {
  const { data: plans = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/insurance-plans/student', studentId],
    queryFn: () => fetch(`/api/insurance-plans/student/${studentId}`, { credentials: "include" }).then(r => r.json()),
    enabled: !!studentId,
  });

  return (
    <Card data-testid="card-student-insurance">
      <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">Insurance Plans</CardTitle>
        <ShieldCheck className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : plans.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No insurance plans on record</p>
        ) : (
          <div className="space-y-2">
            {plans.map((plan: any) => (
              <div key={plan.id} className="flex items-center justify-between p-2 border rounded-md" data-testid={`student-insurance-${plan.id}`}>
                <div>
                  <p className="text-sm font-medium">{plan.planType || 'Insurance Plan'}</p>
                  <p className="text-xs text-muted-foreground">
                    {plan.provider || 'Unknown provider'}
                    {plan.coverageStart && plan.coverageEnd && ` \u2022 ${new Date(plan.coverageStart).toLocaleDateString()} - ${new Date(plan.coverageEnd).toLocaleDateString()}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {plan.academicYear && (
                    <Badge variant="outline">{plan.academicYear}-{plan.academicYear + 1}</Badge>
                  )}
                  <Badge variant={plan.status === 'active' ? 'default' : plan.status === 'expired' ? 'destructive' : 'secondary'}>
                    {plan.status || 'Unknown'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function IncidentRow({ incident }: { incident: IncidentWithStudent }) {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button
          className="w-full flex items-center gap-3 px-4 py-3 text-left hover-elevate transition-colors"
          data-testid={`row-incident-${incident.id}`}
        >
          <div className="flex-1 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {incident.occurredAt
                ? format(new Date(incident.occurredAt), "MMM d, yyyy h:mm a")
                : "N/A"}
            </span>
            <Badge variant="secondary" className="capitalize text-xs">
              {formatLabel(incident.type)}
            </Badge>
            <Badge
              variant="outline"
              className={`text-xs ${
                incident.referralLevel === "minor"
                  ? "border-amber-500/30 text-amber-700 dark:text-amber-400"
                  : "border-red-500/30 text-red-700 dark:text-red-400"
              }`}
              data-testid={`badge-level-${incident.id}`}
            >
              {incident.referralLevel === "minor" ? "Minor" : "Major"}
            </Badge>
            {incident.location && (
              <span className="text-xs text-muted-foreground capitalize">
                {formatLabel(incident.location)}
              </span>
            )}
          </div>
          <ChevronDown
            className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-t border-border pt-3 bg-muted/20">
          <div>
            <p className="text-muted-foreground text-xs mb-0.5">Description</p>
            <p>{incident.description || "N/A"}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs mb-0.5">Motivation</p>
            <p className="capitalize">{formatLabel(incident.motivation)}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs mb-0.5">Admin Action</p>
            <p className="capitalize">{formatLabel(incident.adminAction)}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs mb-0.5">Time of Day</p>
            <p>{incident.timeOfDay || "N/A"}</p>
          </div>
          {incident.preReferralActions && (
            <div className="sm:col-span-2">
              <p className="text-muted-foreground text-xs mb-0.5">Pre-Referral Actions</p>
              <p>{incident.preReferralActions}</p>
            </div>
          )}
          {incident.othersInvolved && (
            <div className="sm:col-span-2">
              <p className="text-muted-foreground text-xs mb-0.5">Others Involved</p>
              <p>{incident.othersInvolved}</p>
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
