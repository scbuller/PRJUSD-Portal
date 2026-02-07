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
import { Loader2, Plus, ClipboardCheck, Scan, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

type AuditSession = {
  id: number;
  name: string;
  siteId: number | null;
  conductedByUserId: number | null;
  conductedByName: string | null;
  status: string;
  totalExpected: number;
  totalScanned: number;
  matchedCount: number;
  missingCount: number;
  unexpectedCount: number;
  notes: string | null;
  startedAt: string;
  completedAt: string | null;
};

type AuditScan = {
  id: number;
  sessionId: number;
  assetTag: string;
  assetId: number | null;
  scanResult: string;
  scannedAt: string;
  notes: string | null;
};

export default function ItAuditSessions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<AuditSession | null>(null);
  const [scanTag, setScanTag] = useState("");

  const [sessionName, setSessionName] = useState("");
  const [sessionNotes, setSessionNotes] = useState("");

  const { data: sessions = [], isLoading } = useQuery<AuditSession[]>({
    queryKey: ["/api/it/audit-sessions"],
  });

  const { data: scans = [] } = useQuery<AuditScan[]>({
    queryKey: [`/api/it/audit-sessions/${selectedSession?.id}/scans`],
    enabled: !!selectedSession,
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/it/audit-sessions", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/it/audit-sessions"] });
      setCreateOpen(false);
      setSessionName("");
      setSessionNotes("");
      toast({ title: "Audit session created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const scanMutation = useMutation({
    mutationFn: async ({ sessionId, assetTag }: { sessionId: number; assetTag: string }) => {
      const res = await apiRequest("POST", `/api/it/audit-sessions/${sessionId}/scans`, { assetTag });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/it/audit-sessions/${selectedSession?.id}/scans`] });
      queryClient.invalidateQueries({ queryKey: ["/api/it/audit-sessions"] });
      setScanTag("");
      toast({ title: "Scan recorded" });
    },
    onError: (err: Error) => toast({ title: "Scan error", description: err.message, variant: "destructive" }),
  });

  if (selectedSession) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="ghost" onClick={() => setSelectedSession(null)} data-testid="button-back-audits">Back to Audit Sessions</Button>
            <span className="text-muted-foreground">/</span>
            <span className="font-semibold">{selectedSession.name}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card><CardContent className="pt-6 text-center"><p className="text-2xl font-bold">{selectedSession.totalScanned}</p><p className="text-sm text-muted-foreground">Scanned</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-2xl font-bold text-green-600">{selectedSession.matchedCount}</p><p className="text-sm text-muted-foreground">Matched</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-2xl font-bold text-red-600">{selectedSession.missingCount}</p><p className="text-sm text-muted-foreground">Missing</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-2xl font-bold text-orange-600">{selectedSession.unexpectedCount}</p><p className="text-sm text-muted-foreground">Unexpected</p></CardContent></Card>
          </div>

          {selectedSession.status === "in_progress" && (
            <Card>
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Scan className="h-5 w-5" />Scan Asset</CardTitle></CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input
                    placeholder="Scan or enter asset tag..."
                    value={scanTag}
                    onChange={(e) => setScanTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && scanTag.trim()) {
                        scanMutation.mutate({ sessionId: selectedSession.id, assetTag: scanTag.trim() });
                      }
                    }}
                    data-testid="input-scan-tag"
                    autoFocus
                  />
                  <Button onClick={() => scanTag.trim() && scanMutation.mutate({ sessionId: selectedSession.id, assetTag: scanTag.trim() })} disabled={!scanTag.trim() || scanMutation.isPending} data-testid="button-scan">
                    {scanMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-4 w-4" />}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-lg">Scan Results ({scans.length})</CardTitle></CardHeader>
            <CardContent>
              {scans.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No scans recorded yet. Start scanning asset tags above.</p>
              ) : (
                <div className="space-y-2">
                  {scans.map((scan) => (
                    <div key={scan.id} className="flex items-center gap-3 p-2 rounded-md border" data-testid={`scan-row-${scan.id}`}>
                      {scan.scanResult === "matched" ? <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /> : scan.scanResult === "missing" ? <XCircle className="h-4 w-4 text-red-600 shrink-0" /> : <AlertTriangle className="h-4 w-4 text-orange-600 shrink-0" />}
                      <span className="font-mono text-sm">{scan.assetTag}</span>
                      <Badge variant="outline" className="text-xs capitalize">{scan.scanResult}</Badge>
                      <span className="text-xs text-muted-foreground ml-auto">{format(new Date(scan.scannedAt), "h:mm:ss a")}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Asset Audits</h1>
            <p className="text-muted-foreground mt-1">Conduct inventory audits with barcode scanning</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-audit"><Plus className="h-4 w-4 mr-2" />New Audit</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Start Audit Session</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm font-medium">Session Name</label>
                  <Input value={sessionName} onChange={(e) => setSessionName(e.target.value)} placeholder="e.g., Spring 2026 Chromebook Audit" data-testid="input-session-name" />
                </div>
                <div>
                  <label className="text-sm font-medium">Notes</label>
                  <Textarea value={sessionNotes} onChange={(e) => setSessionNotes(e.target.value)} rows={2} data-testid="input-session-notes" />
                </div>
                <Button className="w-full" onClick={() => createMutation.mutate({ name: sessionName, notes: sessionNotes || null })} disabled={!sessionName.trim() || createMutation.isPending} data-testid="button-submit-audit">
                  {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Start Audit
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8"><ClipboardCheck className="h-12 w-12 mx-auto text-muted-foreground mb-3" /><p className="text-muted-foreground">No audit sessions yet</p></div>
            ) : (
              <div className="space-y-2">
                {sessions.map((session) => (
                  <div key={session.id} className="flex items-center gap-4 p-3 rounded-md border hover-elevate cursor-pointer" onClick={() => setSelectedSession(session)} data-testid={`audit-row-${session.id}`}>
                    <ClipboardCheck className="h-5 w-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{session.name}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs text-muted-foreground">{format(new Date(session.startedAt), "MMM d, yyyy")}</span>
                        <span className="text-xs text-muted-foreground">Scanned: {session.totalScanned}</span>
                        {session.conductedByName && <span className="text-xs text-muted-foreground">by {session.conductedByName}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {session.matchedCount > 0 && <Badge variant="secondary" className="text-xs">{session.matchedCount} matched</Badge>}
                      {session.missingCount > 0 && <Badge variant="destructive" className="text-xs">{session.missingCount} missing</Badge>}
                      <Badge variant={session.status === "in_progress" ? "default" : "secondary"}>{session.status.replace(/_/g, " ")}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
