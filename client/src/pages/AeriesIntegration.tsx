import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  RefreshCw,
  Upload,
  Download,
  Settings,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Database,
  Link2,
  Shield,
} from "lucide-react";
import { format } from "date-fns";

export default function AeriesIntegration({ embedded }: { embedded?: boolean } = {}) {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [schoolCode, setSchoolCode] = useState("");

  const { data: config, isLoading: loadingConfig } = useQuery({
    queryKey: [api.aeries.getConfig.path],
    queryFn: async () => {
      const res = await fetch(api.aeries.getConfig.path, { credentials: "include" });
      if (res.status === 403) return null;
      if (!res.ok) return null;
      const data = await res.json();
      if (data) {
        setBaseUrl(data.baseUrl || "");
        setApiKey(data.apiKey || "");
        setSchoolCode(data.schoolCode || "");
      }
      return data;
    },
  });

  const saveConfig = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.aeries.updateConfig.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl, apiKey, schoolCode }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to save configuration");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.aeries.getConfig.path] });
      toast({ title: "Configuration Saved", description: "Aeries API settings have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save configuration.", variant: "destructive" });
    },
  });

  const syncStudents = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.aeries.syncStudents.path, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to sync students");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      toast({ title: "Students Synced", description: `${data.count} new student(s) imported from Aeries.` });
    },
    onError: () => {
      toast({ title: "Sync Failed", description: "Could not sync students from Aeries.", variant: "destructive" });
    },
  });

  const exportIncidents = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.aeries.exportIncidents.path, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to export incidents");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/incidents"] });
      toast({ title: "Incidents Exported", description: `${data.count} incident(s) exported to Aeries.` });
    },
    onError: () => {
      toast({ title: "Export Failed", description: "Could not export incidents to Aeries.", variant: "destructive" });
    },
  });

  const { isLoading: loadingProfile } = useProfile();

  const Wrapper = embedded ? ({ children }: { children: React.ReactNode }) => <>{children}</> : Layout;

  if (loadingProfile || loadingConfig) {
    return (
      <Wrapper>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </Wrapper>
    );
  }

  if (!embedded && profile?.role !== "district_admin") {
    return (
      <Wrapper>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="p-8 text-center max-w-md">
            <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-display font-bold mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">
              Aeries SIS integration is only available to district administrators.
            </p>
          </Card>
        </div>
      </Wrapper>
    );
  }

  const isConfigured = !!config;

  return (
    <Wrapper>
      <div className="space-y-8 max-w-4xl">
        {!embedded && (
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground" data-testid="text-page-title">
            Aeries SIS Integration
          </h1>
          <p className="text-muted-foreground mt-1">
            Connect to your Aeries Student Information System to import students and export discipline records.
          </p>
        </div>
        )}

        <div className="flex items-center gap-3">
          <Badge variant={isConfigured ? "default" : "secondary"} data-testid="badge-connection-status">
            {isConfigured ? (
              <><CheckCircle2 className="h-3 w-3 mr-1" /> Connected</>
            ) : (
              <><AlertCircle className="h-3 w-3 mr-1" /> Not Configured</>
            )}
          </Badge>
          {config?.lastSyncAt && (
            <span className="text-sm text-muted-foreground">
              Last synced: {format(new Date(config.lastSyncAt), "MMM d, yyyy h:mm a")}
            </span>
          )}
        </div>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-primary/10 p-2 rounded-lg">
              <Settings className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold">API Configuration</h2>
              <p className="text-sm text-muted-foreground">Enter your Aeries API credentials</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="baseUrl">Aeries Base URL</Label>
              <Input
                id="baseUrl"
                data-testid="input-base-url"
                placeholder="https://demo.aeries.net/aeries"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Your district's Aeries URL (e.g., https://yourdistrict.aeries.net/aeries)
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="apiKey">API Certificate (Key)</Label>
              <Input
                id="apiKey"
                data-testid="input-api-key"
                type="password"
                placeholder="32-character alphanumeric certificate"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Found in Aeries Admin under Security &gt; API Security
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="schoolCode">School Code</Label>
              <Input
                id="schoolCode"
                data-testid="input-school-code"
                placeholder="e.g., 990"
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value)}
              />
            </div>
            <Button
              data-testid="button-save-config"
              onClick={() => saveConfig.mutate()}
              disabled={saveConfig.isPending || !baseUrl || !apiKey || !schoolCode}
            >
              {saveConfig.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Link2 className="h-4 w-4 mr-2" />
              )}
              Save Configuration
            </Button>
          </div>
        </Card>

        <Separator />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-blue-50 dark:bg-blue-950/30 p-2 rounded-lg">
                <Download className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-display font-bold">Import Students</h3>
                <p className="text-sm text-muted-foreground">Pull student roster from Aeries</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Imports student names, IDs, and grade levels from your Aeries database.
              Existing students will not be duplicated.
            </p>
            <Button
              data-testid="button-sync-students"
              variant="outline"
              className="w-full"
              onClick={() => syncStudents.mutate()}
              disabled={!isConfigured || syncStudents.isPending}
            >
              {syncStudents.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Sync Students from Aeries
            </Button>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-green-50 dark:bg-green-950/30 p-2 rounded-lg">
                <Upload className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-display font-bold">Export Incidents</h3>
                <p className="text-sm text-muted-foreground">Send discipline records to Aeries</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Exports new discipline incidents to the Aeries Assertive Discipline (ADS) table.
              Previously exported records are skipped.
            </p>
            <Button
              data-testid="button-export-incidents"
              variant="outline"
              className="w-full"
              onClick={() => exportIncidents.mutate()}
              disabled={!isConfigured || exportIncidents.isPending}
            >
              {exportIncidents.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Database className="h-4 w-4 mr-2" />
              )}
              Export Incidents to Aeries
            </Button>
          </Card>
        </div>

        <Card className="p-6 bg-muted/30">
          <h3 className="font-display font-bold mb-3">About Aeries Integration</h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              This integration connects to the Aeries SIS API v5 to synchronize student and discipline data.
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Import Students:</strong> Pulls from /api/v5/schools/&#123;SchoolCode&#125;/students</li>
              <li><strong>Export Incidents:</strong> Pushes to /api/v5/schools/&#123;SchoolCode&#125;/AssertiveDiscipline</li>
              <li>Your API certificate must have "Students" and "Assertive Discipline" read/write permissions</li>
              <li>Configure API Security in Aeries Admin to generate your certificate</li>
            </ul>
          </div>
        </Card>
      </div>
    </Wrapper>
  );
}
