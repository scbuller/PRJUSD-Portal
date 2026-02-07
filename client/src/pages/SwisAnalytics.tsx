import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/use-profile";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { incidentTypeEnum, incidentLocationEnum, incidentMotivationEnum } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  PieChart,
  Pie,
} from "recharts";
import {
  BarChart3,
  Filter,
  TrendingUp,
  Users,
  MapPin,
  Clock,
  Calendar,
  Shield,
  AlertTriangle,
  X,
  FileText,
  FileSpreadsheet,
  Grid3x3,
} from "lucide-react";

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--chart-2, 220 70% 50%))',
  'hsl(var(--chart-3, 150 60% 40%))',
  'hsl(var(--chart-4, 280 65% 55%))',
  'hsl(var(--chart-5, 340 75% 55%))',
  '#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6',
];

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--popover))",
  borderColor: "hsl(var(--border))",
  borderRadius: "0.5rem",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
  color: "hsl(var(--popover-foreground))",
};

function formatLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

interface Filters {
  dateFrom: string;
  dateTo: string;
  type: string;
  location: string;
  motivation: string;
  grade: string;
}

export default function SwisAnalytics() {
  const { data: profile, isLoading: loadingProfile } = useProfile();
  const [filters, setFilters] = useState<Filters>({
    dateFrom: "",
    dateTo: "",
    type: "",
    location: "",
    motivation: "",
    grade: "",
  });
  const [activeFilters, setActiveFilters] = useState<Filters>({ ...filters });

  const buildQueryString = (f: Filters) => {
    const params = new URLSearchParams();
    if (f.dateFrom) params.append("dateFrom", f.dateFrom);
    if (f.dateTo) params.append("dateTo", f.dateTo);
    if (f.type) params.append("type", f.type);
    if (f.location) params.append("location", f.location);
    if (f.motivation) params.append("motivation", f.motivation);
    if (f.grade) params.append("grade", f.grade);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  };

  const { data: swisData, isLoading: loadingSwis } = useQuery({
    queryKey: [api.swis.analytics.path, activeFilters],
    queryFn: async () => {
      const url = api.swis.analytics.path + buildQueryString(activeFilters);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: profile?.role === 'district_admin' || profile?.role === 'office',
  });

  const { data: equityData, isLoading: loadingEquity } = useQuery({
    queryKey: [api.swis.equity.path, activeFilters],
    queryFn: async () => {
      const url = api.swis.equity.path + buildQueryString(activeFilters);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: profile?.role === 'district_admin',
  });

  const { data: heatmapData, isLoading: loadingHeatmap } = useQuery({
    queryKey: [api.heatmap.data.path, activeFilters],
    queryFn: async () => {
      const url = api.heatmap.data.path + buildQueryString(activeFilters);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: profile?.role === 'district_admin' || profile?.role === 'office',
  });

  function applyFilters() {
    setActiveFilters({ ...filters });
  }

  function clearFilters() {
    const empty: Filters = { dateFrom: "", dateTo: "", type: "", location: "", motivation: "", grade: "" };
    setFilters(empty);
    setActiveFilters(empty);
  }

  const hasActiveFilters = Object.values(activeFilters).some(v => v !== "");

  const handleExport = (type: 'swis' | 'equity', format: 'csv' | 'pdf') => {
    const qs = buildQueryString(activeFilters);
    const url = `/api/export/${type}/${format}${qs}`;
    window.open(url, '_blank');
  };

  if (loadingProfile) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (profile?.role !== 'district_admin' && profile?.role !== 'office') {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="p-8 text-center max-w-md">
            <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-display font-bold mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">
              SWIS Analytics is available to office staff and district administrators.
            </p>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground" data-testid="text-page-title">
              Incident Reports
            </h1>
            <p className="text-muted-foreground mt-1">
              Analyze referral patterns using SWIS-style reports with drill-down filtering.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => handleExport('swis', 'csv')} data-testid="button-export-swis-csv">
              <FileSpreadsheet className="h-4 w-4 mr-1.5" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('swis', 'pdf')} data-testid="button-export-swis-pdf">
              <FileText className="h-4 w-4 mr-1.5" /> Export PDF
            </Button>
          </div>
        </div>

        {swisData && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-referrals">{swisData.totalReferrals}</p>
                  <p className="text-sm text-muted-foreground">Total Referrals</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-50 dark:bg-blue-950/30 p-2 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{swisData.avgPerSchoolDay}</p>
                  <p className="text-sm text-muted-foreground">Avg per School Day</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-50 dark:bg-green-950/30 p-2 rounded-lg">
                  <Users className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{swisData.topStudents?.length || 0}</p>
                  <p className="text-sm text-muted-foreground">Students with Referrals</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        <Card className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-display font-bold text-sm">Drill-Down Filters</h3>
            {hasActiveFilters && (
              <Badge variant="secondary" className="ml-2">
                Filtered
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">From</Label>
              <Input
                data-testid="input-date-from"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">To</Label>
              <Input
                data-testid="input-date-to"
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters(f => ({ ...f, dateTo: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Behavior</Label>
              <Select value={filters.type} onValueChange={(v) => setFilters(f => ({ ...f, type: v }))}>
                <SelectTrigger data-testid="filter-type">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_types">All Types</SelectItem>
                  {incidentTypeEnum.enumValues.map(t => (
                    <SelectItem key={t} value={t}>{formatLabel(t)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Location</Label>
              <Select value={filters.location} onValueChange={(v) => setFilters(f => ({ ...f, location: v }))}>
                <SelectTrigger data-testid="filter-location">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_locations">All Locations</SelectItem>
                  {incidentLocationEnum.enumValues.map(l => (
                    <SelectItem key={l} value={l}>{formatLabel(l)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Motivation</Label>
              <Select value={filters.motivation} onValueChange={(v) => setFilters(f => ({ ...f, motivation: v }))}>
                <SelectTrigger data-testid="filter-motivation">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_motivations">All Motivations</SelectItem>
                  {incidentMotivationEnum.enumValues.map(m => (
                    <SelectItem key={m} value={m}>{formatLabel(m)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Grade</Label>
              <Select value={filters.grade} onValueChange={(v) => setFilters(f => ({ ...f, grade: v }))}>
                <SelectTrigger data-testid="filter-grade">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_grades">All Grades</SelectItem>
                  {[6,7,8,9,10,11,12].map(g => (
                    <SelectItem key={g} value={g.toString()}>Grade {g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <Button size="sm" onClick={applyFilters} data-testid="button-apply-filters">
              Apply Filters
            </Button>
            {hasActiveFilters && (
              <Button size="sm" variant="ghost" onClick={clearFilters} data-testid="button-clear-filters">
                <X className="h-3 w-3 mr-1" /> Clear
              </Button>
            )}
          </div>
        </Card>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList data-testid="tabs-reports">
            <TabsTrigger value="overview" data-testid="tab-overview">
              <BarChart3 className="h-4 w-4 mr-1" /> Overview
            </TabsTrigger>
            <TabsTrigger value="location" data-testid="tab-location">
              <MapPin className="h-4 w-4 mr-1" /> By Location
            </TabsTrigger>
            <TabsTrigger value="time" data-testid="tab-time">
              <Clock className="h-4 w-4 mr-1" /> By Time
            </TabsTrigger>
            <TabsTrigger value="heatmap" data-testid="tab-heatmap">
              <Grid3x3 className="h-4 w-4 mr-1" /> Heatmap
            </TabsTrigger>
            <TabsTrigger value="students" data-testid="tab-students">
              <Users className="h-4 w-4 mr-1" /> Top Students
            </TabsTrigger>
            {profile?.role === 'district_admin' && (
              <TabsTrigger value="equity" data-testid="tab-equity">
                <Shield className="h-4 w-4 mr-1" /> Equity
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {loadingSwis ? <ChartSkeleton /> : swisData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Referrals by Problem Behavior" icon={<AlertTriangle className="h-4 w-4" />}>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={swisData.byBehavior} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="type" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={formatLabel} />
                      <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "hsl(var(--muted)/0.3)" }} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {swisData.byBehavior.map((_: any, i: number) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Referral Trend (Monthly)" icon={<TrendingUp className="h-4 w-4" />}>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={swisData.byMonth} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))", r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Referrals by Possible Motivation" icon={<BarChart3 className="h-4 w-4" />}>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={swisData.byMotivation} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="motivation" type="category" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={120} tickFormatter={formatLabel} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Referrals by Day of Week" icon={<Calendar className="h-4 w-4" />}>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={swisData.byDayOfWeek.sort((a: any, b: any) => a.dayOfWeek - b.dayOfWeek)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="dayName" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "hsl(var(--muted)/0.3)" }} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {swisData.byDayOfWeek.map((_: any, i: number) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>
            )}
          </TabsContent>

          <TabsContent value="location" className="space-y-6">
            {loadingSwis ? <ChartSkeleton /> : swisData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Referrals by Location" icon={<MapPin className="h-4 w-4" />}>
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={swisData.byLocation} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="location" type="category" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={100} tickFormatter={formatLabel} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={24}>
                        {swisData.byLocation.map((_: any, i: number) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <Card className="p-6">
                  <h3 className="font-display font-bold mb-4">Location Breakdown</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Location</TableHead>
                        <TableHead className="text-right">Count</TableHead>
                        <TableHead className="text-right">% of Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {swisData.byLocation.map((item: any) => (
                        <TableRow key={item.location}>
                          <TableCell className="font-medium">{formatLabel(item.location)}</TableCell>
                          <TableCell className="text-right">{item.count}</TableCell>
                          <TableCell className="text-right">
                            {swisData.totalReferrals > 0 ? Math.round((item.count / swisData.totalReferrals) * 100) : 0}%
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>
              </div>
            )}
          </TabsContent>

          <TabsContent value="time" className="space-y-6">
            {loadingSwis ? <ChartSkeleton /> : swisData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Referrals by Time of Day" icon={<Clock className="h-4 w-4" />}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={swisData.byTimeOfDay} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="timeOfDay" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={formatLabel} />
                      <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "hsl(var(--muted)/0.3)" }} />
                      <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Referrals by Day of Week" icon={<Calendar className="h-4 w-4" />}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={swisData.byDayOfWeek.sort((a: any, b: any) => a.dayOfWeek - b.dayOfWeek)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="dayName" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "hsl(var(--muted)/0.3)" }} />
                      <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>
            )}
          </TabsContent>

          <TabsContent value="heatmap" className="space-y-6">
            {loadingHeatmap ? <ChartSkeleton /> : (
              <BehavioralHeatmap data={heatmapData || []} />
            )}
          </TabsContent>

          <TabsContent value="students" className="space-y-6">
            {loadingSwis ? <ChartSkeleton /> : swisData && (
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <h3 className="font-display font-bold">Students with Most Referrals</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Students below may need additional Tier 2 or Tier 3 behavioral support.
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead className="text-right">Referrals</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {swisData.topStudents.map((student: any, i: number) => (
                      <TableRow key={student.studentId} data-testid={`row-student-${student.studentId}`}>
                        <TableCell>
                          <Badge variant={i < 3 ? "default" : "secondary"}>
                            {i + 1}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {student.lastName}, {student.firstName}
                        </TableCell>
                        <TableCell>{student.grade}</TableCell>
                        <TableCell className="text-right font-bold">{student.count}</TableCell>
                      </TableRow>
                    ))}
                    {swisData.topStudents.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          No referral data available for the selected filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>

          {profile?.role === 'district_admin' && (
            <TabsContent value="equity" className="space-y-6">
              <Card className="p-4 bg-muted/30">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Shield className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <h3 className="font-display font-bold text-sm">Equity Report</h3>
                      <p className="text-sm text-muted-foreground">
                        This report analyzes whether all student groups are referred and disciplined at equitable rates.
                        A "rate" greater than 1.0 means a group is referred more often than average per student.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button variant="outline" size="sm" onClick={() => handleExport('equity', 'csv')} data-testid="button-export-equity-csv">
                      <FileSpreadsheet className="h-4 w-4 mr-1.5" /> CSV
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleExport('equity', 'pdf')} data-testid="button-export-equity-pdf">
                      <FileText className="h-4 w-4 mr-1.5" /> PDF
                    </Button>
                  </div>
                </div>
              </Card>

              {loadingEquity ? <ChartSkeleton /> : equityData && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="p-6">
                    <h3 className="font-display font-bold mb-4">By Race/Ethnicity</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Group</TableHead>
                          <TableHead className="text-right">Students</TableHead>
                          <TableHead className="text-right">Referrals</TableHead>
                          <TableHead className="text-right">Rate</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {equityData.byEthnicity.map((row: any) => (
                          <TableRow key={row.ethnicity}>
                            <TableCell className="font-medium">{formatLabel(row.ethnicity || 'not_specified')}</TableCell>
                            <TableCell className="text-right">{row.studentCount}</TableCell>
                            <TableCell className="text-right">{row.referralCount}</TableCell>
                            <TableCell className="text-right">
                              <Badge variant={row.rate > 1.5 ? "destructive" : "secondary"}>
                                {row.rate.toFixed(2)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>

                  <Card className="p-6">
                    <h3 className="font-display font-bold mb-4">By Gender</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Group</TableHead>
                          <TableHead className="text-right">Students</TableHead>
                          <TableHead className="text-right">Referrals</TableHead>
                          <TableHead className="text-right">Rate</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {equityData.byGender.map((row: any) => (
                          <TableRow key={row.gender}>
                            <TableCell className="font-medium">{formatLabel(row.gender || 'not_specified')}</TableCell>
                            <TableCell className="text-right">{row.studentCount}</TableCell>
                            <TableCell className="text-right">{row.referralCount}</TableCell>
                            <TableCell className="text-right">
                              <Badge variant={row.rate > 1.5 ? "destructive" : "secondary"}>
                                {row.rate.toFixed(2)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>

                  <Card className="p-6">
                    <h3 className="font-display font-bold mb-4">By IEP Status</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Group</TableHead>
                          <TableHead className="text-right">Students</TableHead>
                          <TableHead className="text-right">Referrals</TableHead>
                          <TableHead className="text-right">Rate</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {equityData.byIep.map((row: any) => (
                          <TableRow key={String(row.iepStatus)}>
                            <TableCell className="font-medium">{row.iepStatus ? "IEP" : "No IEP"}</TableCell>
                            <TableCell className="text-right">{row.studentCount}</TableCell>
                            <TableCell className="text-right">{row.referralCount}</TableCell>
                            <TableCell className="text-right">
                              <Badge variant={row.rate > 1.5 ? "destructive" : "secondary"}>
                                {row.rate.toFixed(2)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>

                  <Card className="p-6">
                    <h3 className="font-display font-bold mb-4">By Grade Level</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={equityData.byGrade.sort((a: any, b: any) => a.grade - b.grade)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="grade" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `Gr ${v}`} />
                        <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Bar dataKey="rate" name="Rate per Student" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </Layout>
  );
}

function ChartCard({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        <h3 className="font-display font-bold text-sm">{title}</h3>
      </div>
      {children}
    </Card>
  );
}

function ChartSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {[1, 2, 3, 4].map(i => (
        <Skeleton key={i} className="h-80 w-full rounded-xl" />
      ))}
    </div>
  );
}

const TIME_SLOTS = [
  'before_school', 'morning', 'mid_morning', 'lunch', 'afternoon', 'after_school'
];

const LOCATIONS = [
  'classroom', 'hallway', 'cafeteria', 'playground', 'bus', 'restroom',
  'gym', 'parking_lot', 'office', 'library', 'auditorium', 'other'
];

function BehavioralHeatmap({ data }: { data: { location: string; timeOfDay: string; count: number }[] }) {
  const countMap: Record<string, number> = {};
  let maxCount = 0;
  data.forEach(d => {
    const key = `${d.location}__${d.timeOfDay}`;
    countMap[key] = d.count;
    if (d.count > maxCount) maxCount = d.count;
  });

  const getColor = (val: number) => {
    if (val === 0) return 'bg-muted/30';
    const intensity = val / maxCount;
    if (intensity <= 0.25) return 'bg-green-100 dark:bg-green-950/40 text-green-800 dark:text-green-300';
    if (intensity <= 0.5) return 'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300';
    if (intensity <= 0.75) return 'bg-orange-100 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300';
    return 'bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300';
  };

  const activeLocations = LOCATIONS.filter(loc =>
    TIME_SLOTS.some(t => countMap[`${loc}__${t}`] > 0)
  );
  const displayLocations = activeLocations.length > 0 ? activeLocations : LOCATIONS.slice(0, 6);

  return (
    <Card className="p-6" data-testid="card-heatmap">
      <div className="flex items-center gap-2 mb-2">
        <Grid3x3 className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-display font-bold">Behavioral Heatmap</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Shows incident concentration by location and time of day. Darker cells indicate higher incident counts.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse" data-testid="table-heatmap">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-muted-foreground p-2 w-[120px]">Location</th>
              {TIME_SLOTS.map(t => (
                <th key={t} className="text-center text-xs font-medium text-muted-foreground p-2 min-w-[80px]">
                  {formatLabel(t)}
                </th>
              ))}
              <th className="text-center text-xs font-medium text-muted-foreground p-2 min-w-[60px]">Total</th>
            </tr>
          </thead>
          <tbody>
            {displayLocations.map(loc => {
              const rowTotal = TIME_SLOTS.reduce((sum, t) => sum + (countMap[`${loc}__${t}`] || 0), 0);
              return (
                <tr key={loc} data-testid={`heatmap-row-${loc}`}>
                  <td className="text-xs font-medium p-2 text-foreground">{formatLabel(loc)}</td>
                  {TIME_SLOTS.map(t => {
                    const val = countMap[`${loc}__${t}`] || 0;
                    return (
                      <td key={t} className="p-1" data-testid={`heatmap-cell-${loc}-${t}`}>
                        <div className={`rounded-md text-center py-2 px-1 text-xs font-semibold transition-colors ${getColor(val)}`}>
                          {val > 0 ? val : ''}
                        </div>
                      </td>
                    );
                  })}
                  <td className="p-1">
                    <div className="rounded-md text-center py-2 px-1 text-xs font-bold bg-muted/50 text-foreground">
                      {rowTotal}
                    </div>
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="text-xs font-bold p-2 text-foreground">Total</td>
              {TIME_SLOTS.map(t => {
                const colTotal = displayLocations.reduce((sum, loc) => sum + (countMap[`${loc}__${t}`] || 0), 0);
                return (
                  <td key={t} className="p-1">
                    <div className="rounded-md text-center py-2 px-1 text-xs font-bold bg-muted/50 text-foreground">
                      {colTotal}
                    </div>
                  </td>
                );
              })}
              <td className="p-1">
                <div className="rounded-md text-center py-2 px-1 text-xs font-bold bg-primary/10 text-primary">
                  {displayLocations.reduce((sum, loc) =>
                    sum + TIME_SLOTS.reduce((s, t) => s + (countMap[`${loc}__${t}`] || 0), 0), 0
                  )}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
        <span>Intensity:</span>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-muted/30 border border-border" />
          <span>None</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-green-100 dark:bg-green-950/40 border border-border" />
          <span>Low</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-yellow-100 dark:bg-yellow-950/40 border border-border" />
          <span>Medium</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-orange-100 dark:bg-orange-950/40 border border-border" />
          <span>High</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-red-100 dark:bg-red-950/40 border border-border" />
          <span>Critical</span>
        </div>
      </div>
    </Card>
  );
}
