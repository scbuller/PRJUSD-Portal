import { useState } from "react";
import { useLocation, Redirect } from "wouter";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/use-profile";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Users, Database, Shield, Settings as SettingsIcon, UserCog,
  FileText, DoorOpen, Gift, Heart, CalendarCheck, Megaphone,
  CalendarDays, Star, ClipboardCheck, ShieldAlert, BarChart3,
  CheckCircle, XCircle, Info, Upload, Download, Monitor, FileCheck, Trash2, Plus,
} from "lucide-react";
import StudentsList from "@/pages/StudentsList";
import AeriesIntegration from "@/pages/AeriesIntegration";
import type { Profile, User, ModuleConfig, RolePermission, AupDocument, Device } from "@shared/schema";

type StaffProfile = Profile & { user: User };

const ROLE_LABELS: Record<string, string> = {
  teacher: "Teacher",
  site_leader: "Site Leader",
  district_admin: "District Admin",
  student: "Student",
  site_clerical: "Site Clerical",
  site_security: "Site Security",
  site_sel: "Site SEL",
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  teacher: "Can submit referrals, record positive behaviors, issue hall passes, and view their own data",
  site_leader: "Can manage all referrals, view analytics, manage campus features, and access student records",
  district_admin: "Full access to all features including settings, module deployment, equity reports, and Aeries SIS",
  student: "Can request hall passes and view their own SEL check-in trends",
  site_clerical: "Can view referrals, manage students, handle attendance and hall passes, and manage assigned tasks",
  site_security: "Can issue hall passes and manage no-contact safety enforcement",
  site_sel: "Can manage SEL check-ins, CICO plans, at-risk alerts, and award PBIS points",
};

const ALL_ROLES = ['teacher', 'site_leader', 'district_admin', 'student', 'site_clerical', 'site_security', 'site_sel'];

const PERMISSION_MATRIX = [
  { feature: "Submit ODR Referrals", teacher: true, site_leader: true, district_admin: true },
  { feature: "View Own Referrals", teacher: true, site_leader: true, district_admin: true },
  { feature: "View All Referrals", teacher: false, site_leader: true, district_admin: true },
  { feature: "Manage Consequences", teacher: false, site_leader: true, district_admin: true },
  { feature: "Award PBIS Points", teacher: true, site_leader: true, district_admin: true },
  { feature: "Issue Hall Passes", teacher: true, site_leader: true, district_admin: true },
  { feature: "Manage Rewards Store", teacher: false, site_leader: true, district_admin: true },
  { feature: "SEL Check-Ins", teacher: true, site_leader: true, district_admin: true },
  { feature: "Record Attendance", teacher: true, site_leader: true, district_admin: true },
  { feature: "Create Announcements", teacher: false, site_leader: true, district_admin: true },
  { feature: "Manage Events", teacher: false, site_leader: true, district_admin: true },
  { feature: "View ODR Analytics", teacher: false, site_leader: true, district_admin: true },
  { feature: "View Equity Reports", teacher: false, site_leader: false, district_admin: true },
  { feature: "CICO Plans", teacher: false, site_leader: true, district_admin: true },
  { feature: "At-Risk Alerts", teacher: false, site_leader: true, district_admin: true },
  { feature: "Manage Students", teacher: false, site_leader: true, district_admin: true },
  { feature: "Manage Staff Roles", teacher: false, site_leader: false, district_admin: true },
  { feature: "Module Deployment", teacher: false, site_leader: false, district_admin: true },
  { feature: "Aeries SIS Integration", teacher: false, site_leader: false, district_admin: true },
  { feature: "View Assigned Devices", teacher: true, site_leader: true, district_admin: true },
  { feature: "View AUP Status", teacher: true, site_leader: true, district_admin: true },
  { feature: "Manage AUP", teacher: false, site_leader: true, district_admin: true },
];

const DEFAULT_MODULES = [
  { moduleKey: "odr_referrals", moduleName: "ODR Referrals", description: "Office Discipline Referral tracking and management", icon: FileText },
  { moduleKey: "pbis_points", moduleName: "PBIS Points", description: "Positive Behavioral Interventions and Supports point system", icon: Star },
  { moduleKey: "hall_passes", moduleName: "Hall Passes", description: "Digital hall pass issuance and monitoring", icon: DoorOpen },
  { moduleKey: "rewards_store", moduleName: "Rewards Store", description: "PBIS rewards catalog and student redemptions", icon: Gift },
  { moduleKey: "sel_checkins", moduleName: "SEL Check-Ins", description: "Social-emotional learning wellness check-ins", icon: Heart },
  { moduleKey: "attendance", moduleName: "Attendance", description: "Period-by-period attendance tracking", icon: CalendarCheck },
  { moduleKey: "announcements", moduleName: "Announcements", description: "School-wide announcements and notifications", icon: Megaphone },
  { moduleKey: "events", moduleName: "Events", description: "Event management and student check-in tracking", icon: CalendarDays },
  { moduleKey: "cico", moduleName: "CICO Tracking", description: "Check-In/Check-Out Tier 2 intervention plans", icon: ClipboardCheck },
  { moduleKey: "at_risk_alerts", moduleName: "At-Risk Alerts", description: "Automated student risk identification alerts", icon: ShieldAlert },
  { moduleKey: "analytics", moduleName: "ODR Analytics", description: "Incident reports, heatmaps, and data visualization", icon: BarChart3 },
];

export default function SettingsPage() {
  const [location, setLocation] = useLocation();
  const { data: profile, isLoading } = useProfile();
  const isDistrict = profile?.role === 'district_admin';
  const isOffice = profile?.role === 'site_leader';

  if (isLoading) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (!isOffice && !isDistrict) {
    return <Redirect to="/home" />;
  }

  const section = location.replace('/settings/', '').replace('/settings', '');
  const activeTab = section || 'students';

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold font-display" data-testid="text-settings-title">Settings</h1>
          <p className="text-muted-foreground">Manage students, staff, permissions, and integrations</p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setLocation(`/settings/${v}`)}>
          <TabsList className="flex-wrap gap-1" data-testid="settings-tabs">
            <TabsTrigger value="students" data-testid="tab-students">
              <Users className="h-4 w-4 mr-2" />
              Students
            </TabsTrigger>
            <TabsTrigger value="staff" data-testid="tab-staff">
              <UserCog className="h-4 w-4 mr-2" />
              Staff
            </TabsTrigger>
            <TabsTrigger value="roles" data-testid="tab-roles">
              <Shield className="h-4 w-4 mr-2" />
              Permissions & Roles
            </TabsTrigger>
            <TabsTrigger value="documents" data-testid="tab-documents">
              <FileCheck className="h-4 w-4 mr-2" />
              Documents & Devices
            </TabsTrigger>
            {isDistrict && (
              <TabsTrigger value="modules" data-testid="tab-modules">
                <SettingsIcon className="h-4 w-4 mr-2" />
                Modules
              </TabsTrigger>
            )}
            {isDistrict && (
              <TabsTrigger value="aeries" data-testid="tab-aeries">
                <Database className="h-4 w-4 mr-2" />
                Aeries SIS
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="students" className="mt-6">
            <p className="text-sm text-muted-foreground mb-4">Manage student records, demographics, and enrollment data.</p>
            <StudentsList embedded />
          </TabsContent>

          <TabsContent value="staff" className="mt-6">
            <StaffSettingsContent />
          </TabsContent>

          <TabsContent value="roles" className="mt-6">
            <RolesSettingsContent />
          </TabsContent>

          <TabsContent value="documents" className="mt-6">
            <DocumentsDevicesContent />
          </TabsContent>

          {isDistrict && (
            <TabsContent value="modules" className="mt-6">
              <ModulesSettingsContent />
            </TabsContent>
          )}

          {isDistrict && (
            <TabsContent value="aeries" className="mt-6">
              <p className="text-sm text-muted-foreground mb-4">Configure the connection to Aeries Student Information System.</p>
              <AeriesIntegration embedded />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </Layout>
  );
}

function StaffSettingsContent() {
  const { data: profile } = useProfile();
  const isDistrict = profile?.role === 'district_admin';
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: staffList, isLoading } = useQuery<StaffProfile[]>({
    queryKey: ['/api/staff'],
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await apiRequest("PATCH", `/api/staff/${userId}/role`, { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff'] });
      toast({ title: "Role updated", description: "Staff member's role has been changed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update role.", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-muted-foreground mb-4">
          View staff members and manage their roles. Staff are automatically added when they log in.
        </p>
      </div>

      {(!staffList || staffList.length === 0) ? (
        <Card>
          <CardContent className="p-8 text-center">
            <UserCog className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No staff profiles found. Staff accounts are created when users log in for the first time.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {staffList.map((staff) => (
            <Card key={staff.userId} data-testid={`card-staff-${staff.userId}`}>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={staff.user.profileImageUrl || undefined} />
                      <AvatarFallback>
                        {staff.user.firstName?.[0]}{staff.user.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{staff.user.firstName} {staff.user.lastName}</p>
                      <p className="text-sm text-muted-foreground">{staff.user.email || 'No email'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {staff.title && (
                      <Badge variant="outline" data-testid={`badge-title-${staff.userId}`}>{staff.title}</Badge>
                    )}
                    {isDistrict ? (
                      <Select
                        value={staff.role}
                        onValueChange={(role) => updateRoleMutation.mutate({ userId: staff.userId, role })}
                        data-testid={`select-role-${staff.userId}`}
                      >
                        <SelectTrigger className="w-[160px]" data-testid={`select-trigger-role-${staff.userId}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ALL_ROLES.map(role => (
                            <SelectItem key={role} value={role}>{ROLE_LABELS[role]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge data-testid={`badge-role-${staff.userId}`}>
                        {ROLE_LABELS[staff.role] || staff.role}
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function RolesSettingsContent() {
  const { data: profile } = useProfile();
  const isDistrict = profile?.role === 'district_admin';
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: permissions, isLoading } = useQuery<RolePermission[]>({
    queryKey: ['/api/role-permissions'],
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ feature, role, allowed }: { feature: string; role: string; allowed: boolean }) => {
      const res = await apiRequest("PUT", "/api/role-permissions", { feature, role, allowed });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/role-permissions'] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update permission.", variant: "destructive" });
    },
  });

  const getPermission = (feature: string, role: string): boolean => {
    if (!permissions) return false;
    const perm = permissions.find(p => p.feature === feature && p.role === role);
    return perm?.allowed ?? false;
  };

  const features = permissions
    ? [...new Set(permissions.map(p => p.feature))]
    : PERMISSION_MATRIX.map(r => r.feature);

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        PRJUSD Portal uses role-based access control with seven role tiers.
        {isDistrict && " As a District Admin, you can toggle permissions using the switches below."}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Object.entries(ROLE_LABELS).map(([key, label]) => (
          <Card key={key} data-testid={`card-role-${key}`}>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">{label}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{ROLE_DESCRIPTIONS[key]}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Permission Matrix</CardTitle>
          <CardDescription>
            {isDistrict ? "Toggle switches to change feature access by role. Changes take effect immediately." : "Feature access by role"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-8 w-full" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="table-permissions">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-medium min-w-[180px]">Feature</th>
                    {ALL_ROLES.map(role => (
                      <th key={role} className="text-center py-2 px-2 font-medium min-w-[80px]">
                        {ROLE_LABELS[role] || role}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {features.map((feature) => (
                    <tr key={feature} className="border-b last:border-0" data-testid={`row-permission-${feature}`}>
                      <td className="py-2 pr-4">{feature}</td>
                      {ALL_ROLES.map(role => {
                        const allowed = getPermission(feature, role);
                        return (
                          <td key={role} className="text-center py-2 px-2">
                            {isDistrict ? (
                              <Switch
                                checked={allowed}
                                onCheckedChange={(checked) => toggleMutation.mutate({ feature, role, allowed: checked })}
                                disabled={toggleMutation.isPending}
                                data-testid={`switch-perm-${feature}-${role}`}
                              />
                            ) : (
                              allowed ? (
                                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400 mx-auto" />
                              ) : (
                                <XCircle className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                              )
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DocumentsDevicesContent() {
  const { data: profile } = useProfile();
  const isManageAup = profile && ['site_leader', 'district_admin', 'site_clerical'].includes(profile.role);
  const { toast } = useToast();
  const now = new Date();
  const currentAcademicYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const [selectedYear, setSelectedYear] = useState(currentAcademicYear);
  const [aupTypeFilter, setAupTypeFilter] = useState<string>("all");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showDeviceDialog, setShowDeviceDialog] = useState(false);
  const [showSignaturesDialog, setShowSignaturesDialog] = useState<number | null>(null);

  const { data: aupDocs = [], isLoading: docsLoading } = useQuery({
    queryKey: ['/api/aup-documents', selectedYear, aupTypeFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('academicYear', selectedYear.toString());
      if (aupTypeFilter !== 'all') params.set('aupType', aupTypeFilter);
      const res = await fetch(`/api/aup-documents?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
  });

  const { data: devices = [], isLoading: devicesLoading } = useQuery({
    queryKey: ['/api/devices'],
  });

  const { data: signatures = [] } = useQuery({
    queryKey: ['/api/aup-signatures/document', showSignaturesDialog],
    queryFn: async () => {
      if (!showSignaturesDialog) return [];
      const res = await fetch(`/api/aup-signatures/document/${showSignaturesDialog}`);
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    enabled: !!showSignaturesDialog,
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch('/api/aup-documents', { method: 'POST', body: formData, credentials: 'include' });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/aup-documents'] });
      setShowUploadDialog(false);
      toast({ title: "AUP document uploaded successfully" });
    },
    onError: () => toast({ title: "Failed to upload document", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/aup-documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/aup-documents'] });
      toast({ title: "Document deleted" });
    },
  });

  const createDeviceMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest('POST', '/api/devices', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      setShowDeviceDialog(false);
      toast({ title: "Device added successfully" });
    },
    onError: () => toast({ title: "Failed to add device", variant: "destructive" }),
  });

  const handleUpload = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    uploadMutation.mutate(formData);
  };

  const handleAddDevice = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    createDeviceMutation.mutate(data);
  };

  const yearOptions = Array.from({ length: 5 }, (_, i) => currentAcademicYear - 2 + i);

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle data-testid="text-aup-title">AUP Documents</CardTitle>
            <CardDescription>Manage Acceptable Use Policy documents for students and staff</CardDescription>
          </div>
          {isManageAup && (
            <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
              <DialogTrigger asChild>
                <Button data-testid="button-upload-aup">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload AUP
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload AUP Document</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <Label>Academic Year</Label>
                    <Select name="academicYear" defaultValue={currentAcademicYear.toString()}>
                      <SelectTrigger data-testid="select-aup-year">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {yearOptions.map(y => (
                          <SelectItem key={y} value={y.toString()}>{y}-{y+1}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>AUP Type</Label>
                    <Select name="aupType" defaultValue="student">
                      <SelectTrigger data-testid="select-aup-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="student">Student AUP</SelectItem>
                        <SelectItem value="staff">Staff AUP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Title</Label>
                    <Input name="title" placeholder="e.g., Student Technology AUP 2025-2026" required data-testid="input-aup-title" />
                  </div>
                  <div>
                    <Label>PDF File</Label>
                    <Input type="file" name="file" accept=".pdf" required data-testid="input-aup-file" />
                  </div>
                  <Button type="submit" disabled={uploadMutation.isPending} data-testid="button-submit-aup">
                    {uploadMutation.isPending ? "Uploading..." : "Upload Document"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-4">
            <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
              <SelectTrigger className="w-40" data-testid="select-filter-year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map(y => (
                  <SelectItem key={y} value={y.toString()}>{y}-{y+1}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-1">
              {["all", "student", "staff"].map(t => (
                <Button
                  key={t}
                  variant={aupTypeFilter === t ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAupTypeFilter(t)}
                  data-testid={`button-filter-${t}`}
                >
                  {t === "all" ? "All" : t === "student" ? "Student" : "Staff"}
                </Button>
              ))}
            </div>
          </div>

          {docsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : aupDocs.length === 0 ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No AUP documents uploaded for {selectedYear}-{selectedYear + 1}</p>
          ) : (
            <div className="space-y-3">
              {aupDocs.map((doc: any) => (
                <div key={doc.id} className="flex items-center justify-between p-3 border rounded-md" data-testid={`aup-doc-${doc.id}`}>
                  <div className="flex items-center gap-3">
                    <FileCheck className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{doc.title}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Badge variant={doc.aupType === 'student' ? 'default' : 'secondary'}>
                          {doc.aupType === 'student' ? 'Student' : 'Staff'}
                        </Badge>
                        <span>{doc.fileName}</span>
                        <span>{doc.signatureCount || 0} signatures</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" asChild data-testid={`button-download-aup-${doc.id}`}>
                      <a href={`/api/aup-documents/${doc.id}/download`} download>
                        <Download className="h-4 w-4" />
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSignaturesDialog(doc.id)}
                      data-testid={`button-signatures-${doc.id}`}
                    >
                      Signatures
                    </Button>
                    {isManageAup && profile?.role !== 'site_clerical' && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => deleteMutation.mutate(doc.id)}
                        data-testid={`button-delete-aup-${doc.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!showSignaturesDialog} onOpenChange={() => setShowSignaturesDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>AUP Signatures</DialogTitle>
          </DialogHeader>
          {signatures.length === 0 ? (
            <p className="text-muted-foreground text-sm py-4 text-center">No signatures recorded yet</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {signatures.map((sig: any) => (
                <div key={sig.id} className="flex items-center justify-between p-2 border rounded-md" data-testid={`signature-${sig.id}`}>
                  <div>
                    <p className="font-medium text-sm">
                      {sig.signer ? `${sig.signer.firstName || ''} ${sig.signer.lastName || ''}`.trim() : sig.signedByName || 'Unknown'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Signed {sig.signedAt ? new Date(sig.signedAt).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <Badge variant="outline">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Signed
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle data-testid="text-devices-title">Device Inventory</CardTitle>
            <CardDescription>Track assigned devices (Chromebooks, iPads, etc.)</CardDescription>
          </div>
          {isManageAup && (
            <Dialog open={showDeviceDialog} onOpenChange={setShowDeviceDialog}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-device">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Device
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Device</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddDevice} className="space-y-4">
                  <div>
                    <Label>Device Name</Label>
                    <Input name="deviceName" placeholder="e.g., Chromebook #142" required data-testid="input-device-name" />
                  </div>
                  <div>
                    <Label>Device Type</Label>
                    <Select name="deviceType" defaultValue="chromebook">
                      <SelectTrigger data-testid="select-device-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="chromebook">Chromebook</SelectItem>
                        <SelectItem value="ipad">iPad</SelectItem>
                        <SelectItem value="laptop">Laptop</SelectItem>
                        <SelectItem value="hotspot">Hotspot</SelectItem>
                        <SelectItem value="calculator">Calculator</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Serial Number</Label>
                    <Input name="serialNumber" placeholder="Serial number" data-testid="input-serial" />
                  </div>
                  <div>
                    <Label>Asset Tag</Label>
                    <Input name="assetTag" placeholder="Asset tag" data-testid="input-asset-tag" />
                  </div>
                  <div>
                    <Label>Site</Label>
                    <Input name="site" placeholder="School site" data-testid="input-device-site" />
                  </div>
                  <div>
                    <Label>Notes</Label>
                    <Input name="notes" placeholder="Optional notes" data-testid="input-device-notes" />
                  </div>
                  <Button type="submit" disabled={createDeviceMutation.isPending} data-testid="button-submit-device">
                    {createDeviceMutation.isPending ? "Adding..." : "Add Device"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {devicesLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : devices.length === 0 ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No devices in inventory</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2 font-medium">Device</th>
                    <th className="text-left p-2 font-medium">Type</th>
                    <th className="text-left p-2 font-medium">Serial</th>
                    <th className="text-left p-2 font-medium">Asset Tag</th>
                    <th className="text-left p-2 font-medium">Status</th>
                    <th className="text-left p-2 font-medium">Assigned To</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map((device: any) => (
                    <tr key={device.id} className="border-b" data-testid={`device-row-${device.id}`}>
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          <Monitor className="h-4 w-4 text-muted-foreground" />
                          {device.deviceName}
                        </div>
                      </td>
                      <td className="p-2">
                        <Badge variant="outline">{device.deviceType}</Badge>
                      </td>
                      <td className="p-2 text-muted-foreground">{device.serialNumber || '\u2014'}</td>
                      <td className="p-2 text-muted-foreground">{device.assetTag || '\u2014'}</td>
                      <td className="p-2">
                        <Badge variant={device.status === 'available' ? 'default' : device.status === 'assigned' ? 'secondary' : 'destructive'}>
                          {device.status}
                        </Badge>
                      </td>
                      <td className="p-2">
                        {device.assignedUser ? `${device.assignedUser.firstName || ''} ${device.assignedUser.lastName || ''}`.trim()
                          : device.assignedStudent ? `${device.assignedStudent.firstName} ${device.assignedStudent.lastName}`
                          : '\u2014'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ModulesSettingsContent() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: moduleConfigs, isLoading } = useQuery<ModuleConfig[]>({
    queryKey: ['/api/modules'],
  });

  const toggleModuleMutation = useMutation({
    mutationFn: async (mod: { moduleKey: string; moduleName: string; description: string; enabled: boolean; visibleToRoles: string[] }) => {
      const res = await apiRequest("PUT", `/api/modules/${mod.moduleKey}`, mod);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/modules'] });
      toast({ title: "Module updated", description: "Module visibility has been changed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update module.", variant: "destructive" });
    },
  });

  const getModuleEnabled = (key: string): boolean => {
    const config = moduleConfigs?.find(c => c.moduleKey === key);
    return config ? config.enabled : true;
  };

  const handleToggle = (mod: typeof DEFAULT_MODULES[0], enabled: boolean) => {
    toggleModuleMutation.mutate({
      moduleKey: mod.moduleKey,
      moduleName: mod.moduleName,
      description: mod.description,
      enabled,
      visibleToRoles: ['teacher', 'site_leader', 'district_admin'],
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50">
        <Info className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
        <p className="text-sm text-muted-foreground">
          Control which modules are active across the portal. Disabled modules will be hidden from the navigation for all users. Core modules like ODR Referrals cannot be disabled.
        </p>
      </div>

      <div className="space-y-3">
        {DEFAULT_MODULES.map((mod) => {
          const isEnabled = getModuleEnabled(mod.moduleKey);
          const isCore = mod.moduleKey === 'odr_referrals';
          const Icon = mod.icon;

          return (
            <Card key={mod.moduleKey} data-testid={`card-module-${mod.moduleKey}`}>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-md ${isEnabled ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium">{mod.moduleName}</p>
                        {isCore && <Badge variant="secondary">Core</Badge>}
                        <Badge variant={isEnabled ? "default" : "outline"} data-testid={`badge-status-${mod.moduleKey}`}>
                          {isEnabled ? "Active" : "Disabled"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{mod.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`toggle-${mod.moduleKey}`} className="text-sm text-muted-foreground sr-only">
                      {isEnabled ? 'Enabled' : 'Disabled'}
                    </Label>
                    <Switch
                      id={`toggle-${mod.moduleKey}`}
                      checked={isEnabled}
                      disabled={isCore || toggleModuleMutation.isPending}
                      onCheckedChange={(checked) => handleToggle(mod, checked)}
                      data-testid={`switch-module-${mod.moduleKey}`}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
