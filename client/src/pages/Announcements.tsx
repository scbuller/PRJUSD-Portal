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
import { Megaphone, Bell, Plus, Loader2 } from "lucide-react";

type Announcement = {
  id: number;
  title: string;
  content: string;
  priority: string;
  targetGrades: string | null;
  expiresAt: string | null;
  createdAt: string;
  authorId: string;
  authorName?: string;
};

const priorityConfig: Record<string, { label: string; className: string }> = {
  low: { label: "Low", className: "border-muted-foreground/30 text-muted-foreground" },
  normal: { label: "Normal", className: "" },
  high: { label: "High", className: "border-orange-500/30 text-orange-700 dark:text-orange-400" },
  urgent: { label: "Urgent", className: "border-red-500/30 text-red-700 dark:text-red-400" },
};

export default function Announcements() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState("normal");
  const [targetGrades, setTargetGrades] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const { toast } = useToast();
  const { data: profile } = useProfile();

  const canCreate = profile?.role === "site_leader" || profile?.role === "district_admin";

  const { data: announcements, isLoading } = useQuery<Announcement[]>({
    queryKey: ["/api/announcements"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      content: string;
      priority: string;
      targetGrades?: string;
      expiresAt?: string;
    }) => {
      const res = await apiRequest("POST", "/api/announcements", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/announcements"] });
      setDialogOpen(false);
      setTitle("");
      setContent("");
      setPriority("normal");
      setTargetGrades("");
      setExpiresAt("");
      toast({ title: "Announcement Created", description: "Your announcement has been published." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create announcement.", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) return;
    createMutation.mutate({
      title: title.trim(),
      content: content.trim(),
      priority,
      targetGrades: targetGrades.trim() || undefined,
      expiresAt: expiresAt || undefined,
    });
  };

  const sorted = announcements?.slice().sort((a, b) => {
    const priorityOrder: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
    const pa = priorityOrder[a.priority] ?? 2;
    const pb = priorityOrder[b.priority] ?? 2;
    if (pa !== pb) return pa - pb;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold flex items-center gap-2" data-testid="text-page-title">
              <Megaphone className="h-6 w-6" />
              Announcements
            </h1>
            <p className="text-muted-foreground">School-wide announcements and updates.</p>
          </div>
          {canCreate && (
            <Button onClick={() => setDialogOpen(true)} data-testid="button-new-announcement">
              <Plus className="h-4 w-4 mr-2" />
              New Announcement
            </Button>
          )}
        </div>

        {isLoading ? (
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
        ) : sorted?.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Bell className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground text-center">No announcements yet.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {sorted?.map((a) => {
              const pConfig = priorityConfig[a.priority] || priorityConfig.normal;
              return (
                <Card key={a.id} data-testid={`card-announcement-${a.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                    <div className="space-y-1 min-w-0">
                      <CardTitle className="text-lg leading-tight">{a.title}</CardTitle>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={pConfig.className}>
                          {pConfig.label}
                        </Badge>
                        {a.targetGrades && (
                          <Badge variant="secondary" className="text-xs">
                            Grades: {a.targetGrades}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Megaphone className="h-5 w-5 text-muted-foreground shrink-0 mt-1" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-foreground whitespace-pre-wrap mb-3">{a.content}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {a.authorName && <span>By {a.authorName}</span>}
                      <span>{format(new Date(a.createdAt), "MMM d, yyyy 'at' h:mm a")}</span>
                      {a.expiresAt && (
                        <span>Expires {format(new Date(a.expiresAt), "MMM d, yyyy")}</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>New Announcement</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  placeholder="Announcement title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  data-testid="input-announcement-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <Textarea
                  placeholder="Write your announcement..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                  data-testid="input-announcement-content"
                />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger data-testid="select-announcement-priority">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Target Grades (optional)</Label>
                <Input
                  placeholder="e.g. 9, 10, 11"
                  value={targetGrades}
                  onChange={(e) => setTargetGrades(e.target.value)}
                  data-testid="input-announcement-grades"
                />
              </div>
              <div className="space-y-2">
                <Label>Expires At (optional)</Label>
                <Input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  data-testid="input-announcement-expires"
                />
              </div>
              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={!title.trim() || !content.trim() || createMutation.isPending}
                data-testid="button-submit-announcement"
              >
                {createMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Megaphone className="h-4 w-4 mr-2" />
                )}
                Publish Announcement
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
