import { useState } from "react";
import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/Layout";
import { StatCard } from "@/components/StatCard";
import { DashboardCharts } from "@/components/DashboardCharts";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { useIncidents } from "@/hooks/use-incidents";
import { useInterventions } from "@/hooks/use-interventions";
import { useQuery } from "@tanstack/react-query";
import { 
  Users, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp,
  Clock,
  ArrowRight,
  ListTodo,
  AlertCircle,
  Calendar,
  ClipboardCheck,
  Star,
  Heart,
  MessageSquare,
  ChevronRight,
  CircleDot,
  FileCheck,
  Monitor,
  CheckCircle,
  XCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const TASK_TYPE_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  sel_followup: { label: "SEL Follow-Up", icon: Heart, color: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300" },
  cico_checkin: { label: "CICO Check-In", icon: ClipboardCheck, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  pbis_points: { label: "PBIS Points", icon: Star, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  sel_link_share: { label: "SEL Link Share", icon: MessageSquare, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  custom: { label: "Task", icon: ListTodo, color: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300" },
};

function TaskCard({ task, showAssignee = false, onSelect }: { task: any; showAssignee?: boolean; onSelect: (task: any) => void }) {
  const config = TASK_TYPE_CONFIG[task.taskType] || TASK_TYPE_CONFIG.custom;
  const Icon = config.icon;
  const isOverdue = task.isOverdue;

  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
        isOverdue
          ? "border-destructive/50 bg-destructive/5"
          : "border-border hover:bg-muted/50"
      }`}
      data-testid={`task-card-${task.id}`}
      onClick={() => onSelect(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onSelect(task); }}
    >
      <div className={`p-2 rounded-md mt-0.5 ${config.color}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{task.title}</p>
            {task.student && (
              <p className="text-xs text-muted-foreground">
                {task.student.firstName} {task.student.lastName} (Grade {task.student.grade})
              </p>
            )}
            {showAssignee && task.assignee && (
              <p className="text-xs text-muted-foreground">
                Assigned to: {task.assignee.firstName} {task.assignee.lastName}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {isOverdue && (
              <Badge variant="destructive" className="text-xs no-default-hover-elevate no-default-active-elevate">
                <AlertCircle className="h-3 w-3 mr-1" />
                Overdue
              </Badge>
            )}
            <Badge className={`text-xs no-default-hover-elevate no-default-active-elevate ${config.color}`}>
              {config.label}
            </Badge>
          </div>
        </div>
        <div className="flex items-center justify-between mt-2 gap-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {task.dueDate && (
              <span className={isOverdue ? "text-destructive font-medium" : ""}>
                <Clock className="h-3 w-3 inline mr-1" />
                {isPast(new Date(task.dueDate))
                  ? `Overdue by ${formatDistanceToNow(new Date(task.dueDate))}`
                  : `Due ${formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}`}
              </span>
            )}
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: profile, isLoading: loadingProfile } = useProfile();
  const [selectedTask, setSelectedTask] = useState<any>(null);
  
  const { data: recentIncidents } = useIncidents();
  const { data: interventions } = useInterventions();

  const { data: myTasks, isLoading: loadingTasks } = useQuery<any[]>({
    queryKey: ['/api/tasks/my-tasks'],
  });

  const role = profile?.role;
  const isTeacher = role === 'teacher';
  const isOffice = role === 'site_leader';
  const isDistrict = role === 'district_admin';
  const isClerical = role === 'site_clerical';
  const isSel = role === 'site_sel';
  const isManager = isOffice || isDistrict;

  const { data: siteTasks, isLoading: loadingSiteTasks } = useQuery<any[]>({
    queryKey: ['/api/tasks/site-tasks'],
    enabled: isManager,
  });

  if (loadingProfile) return <DashboardSkeleton />;

  const openTasks = myTasks?.filter((t: any) => t.status === 'open' || t.status === 'in_progress') || [];
  const overdueTasks = openTasks.filter((t: any) => t.isOverdue);
  const upcomingTasks = openTasks.filter((t: any) => !t.isOverdue);

  const siteOpenTasks = siteTasks?.filter((t: any) => t.status === 'open' || t.status === 'in_progress') || [];
  const siteOverdueTasks = siteOpenTasks.filter((t: any) => t.isOverdue);

  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground" data-testid="text-welcome">
              Welcome back, {user?.firstName}
            </h1>
            <p className="text-muted-foreground mt-1">
              Here's what's happening in your school today.
            </p>
          </div>
          
          {(isTeacher || isOffice || isDistrict || isSel) && (
            <Link href="/incidents/new">
              <Button className="shadow-lg shadow-primary/20">
                <AlertTriangle className="mr-2 h-4 w-4" />
                Report Incident
              </Button>
            </Link>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            title="Total Incidents" 
            value={recentIncidents?.length || 0} 
            icon={<AlertTriangle className="h-5 w-5" />}
            trend="+12%"
            trendUp={false}
            description="Since last month"
          />
          <StatCard 
            title="Active Interventions" 
            value={interventions?.length || 0} 
            icon={<CheckCircle2 className="h-5 w-5" />}
            trend="+5%"
            trendUp={true}
            description="Currently in progress"
          />
          <StatCard 
            title="My Open Tasks" 
            value={openTasks.length} 
            icon={<ListTodo className="h-5 w-5" />}
            description={overdueTasks.length > 0 ? `${overdueTasks.length} overdue` : "All on track"}
          />
          <StatCard 
            title={isManager ? "Site Overdue Tasks" : "Safety Score"}
            value={isManager ? siteOverdueTasks.length : "94%"} 
            icon={isManager ? <AlertCircle className="h-5 w-5" /> : <TrendingUp className="h-5 w-5" />}
            description={isManager ? "Requires attention" : "District benchmark"}
          />
        </div>

        {/* My Tasks Section */}
        {openTasks.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4 gap-2">
                <div className="flex items-center gap-2">
                  <ListTodo className="h-5 w-5 text-primary" />
                  <h3 className="font-display font-bold text-lg" data-testid="text-my-tasks-title">My Tasks</h3>
                  {overdueTasks.length > 0 && (
                    <Badge variant="destructive" className="text-xs no-default-hover-elevate no-default-active-elevate">
                      {overdueTasks.length} overdue
                    </Badge>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">{openTasks.length} task{openTasks.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="space-y-2" data-testid="my-tasks-list">
                {overdueTasks.map((task: any) => (
                  <TaskCard key={task.id} task={task} onSelect={setSelectedTask} />
                ))}
                {upcomingTasks.slice(0, 5).map((task: any) => (
                  <TaskCard key={task.id} task={task} onSelect={setSelectedTask} />
                ))}
                {upcomingTasks.length > 5 && (
                  <p className="text-sm text-muted-foreground text-center pt-2">
                    + {upcomingTasks.length - 5} more tasks
                  </p>
                )}
              </div>
            </Card>
          </motion.div>
        )}

        {loadingTasks && (
          <Skeleton className="h-48 w-full rounded-xl" />
        )}

        {/* Site Tasks for Managers */}
        {isManager && siteOpenTasks.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="p-6">
              <div className="flex justify-between items-center mb-4 gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <h3 className="font-display font-bold text-lg" data-testid="text-site-tasks-title">Site Tasks</h3>
                  {siteOverdueTasks.length > 0 && (
                    <Badge variant="destructive" className="text-xs no-default-hover-elevate no-default-active-elevate">
                      {siteOverdueTasks.length} overdue
                    </Badge>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">{siteOpenTasks.length} task{siteOpenTasks.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="space-y-2" data-testid="site-tasks-list">
                {siteOverdueTasks.map((task: any) => (
                  <TaskCard key={task.id} task={task} showAssignee onSelect={setSelectedTask} />
                ))}
                {siteOpenTasks.filter((t: any) => !t.isOverdue).slice(0, 5).map((task: any) => (
                  <TaskCard key={task.id} task={task} showAssignee onSelect={setSelectedTask} />
                ))}
                {siteOpenTasks.filter((t: any) => !t.isOverdue).length > 5 && (
                  <p className="text-sm text-muted-foreground text-center pt-2">
                    + {siteOpenTasks.filter((t: any) => !t.isOverdue).length - 5} more tasks
                  </p>
                )}
              </div>
            </Card>
          </motion.div>
        )}

        {isManager && loadingSiteTasks && (
          <Skeleton className="h-48 w-full rounded-xl" />
        )}

        {role && role !== 'student' && (
          <MyDocumentsDevicesCard />
        )}

        {/* District Admin View - Analytics */}
        {isDistrict && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            <h2 className="text-xl font-bold font-display">District Analytics</h2>
            <DashboardCharts />
          </motion.div>
        )}

        {/* Recent Activity Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Feed */}
          <div className="lg:col-span-2 bg-card rounded-xl border border-border shadow-sm p-6">
            <div className="flex justify-between items-center mb-6 gap-2">
              <h3 className="font-display font-bold text-lg">Recent Reports</h3>
              <Link href="/incidents">
                <Button variant="ghost" size="sm" className="text-primary">
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            <div className="space-y-4">
              {recentIncidents?.slice(0, 5).map((incident) => (
                <div key={incident.id} className="flex items-start gap-4 p-4 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border">
                  <div className={`
                    p-2 rounded-full mt-1
                    ${incident.type === 'behavioral' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400' : 
                      incident.type === 'academic' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400' : 
                      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}
                  `}>
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-medium text-sm">
                        {incident.student.firstName} {incident.student.lastName}
                        <span className="text-muted-foreground font-normal ml-2">
                          - {incident.type}
                        </span>
                      </h4>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {incident.occurredAt && format(new Date(incident.occurredAt), "MMM d, h:mm a")}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{incident.description}</p>
                  </div>
                </div>
              ))}
              {recentIncidents?.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  No recent incidents reported.
                </div>
              )}
            </div>
          </div>

          {/* Quick Tasks / Notifications */}
          <div className="bg-card rounded-xl border border-border shadow-sm p-6">
             <h3 className="font-display font-bold text-lg mb-6">Notifications</h3>
             <div className="space-y-4">
                {overdueTasks.length > 0 && (
                  <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4">
                    <p className="text-sm font-medium text-destructive mb-1">Overdue Tasks</p>
                    <p className="text-xs text-muted-foreground">You have {overdueTasks.length} overdue task{overdueTasks.length !== 1 ? 's' : ''} that need attention.</p>
                  </div>
                )}
                <div className="bg-primary/5 border border-primary/10 rounded-lg p-4">
                  <p className="text-sm font-medium text-primary mb-1">System Update</p>
                  <p className="text-xs text-muted-foreground">Universal task system is now active across all modules.</p>
                </div>
                {isManager && siteOverdueTasks.length > 0 && (
                  <div className="bg-orange-50 border border-orange-100 dark:bg-orange-900/20 dark:border-orange-800/30 rounded-lg p-4">
                    <p className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-1">Site Attention Needed</p>
                    <p className="text-xs text-muted-foreground">{siteOverdueTasks.length} overdue task{siteOverdueTasks.length !== 1 ? 's' : ''} at your site.</p>
                  </div>
                )}
             </div>
          </div>
        </div>
      </div>
      <TaskDetailDialog
        task={selectedTask}
        open={!!selectedTask}
        onOpenChange={(open) => { if (!open) setSelectedTask(null); }}
      />
    </Layout>
  );
}

function MyDocumentsDevicesCard() {
  const now = new Date();
  const currentAcademicYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  const { data: mySignatures = [], isLoading: loadingSigs } = useQuery<any[]>({
    queryKey: ['/api/aup-signatures/my'],
  });

  const { data: myDevices = [], isLoading: loadingDevices } = useQuery<any[]>({
    queryKey: ['/api/devices/my'],
  });

  const currentYearSig = mySignatures.find((s: any) => s.document?.academicYear === currentAcademicYear && s.signedAt);
  const hasSigned = !!currentYearSig;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <FileCheck className="h-5 w-5 text-primary" />
          <h3 className="font-display font-bold text-lg" data-testid="text-my-docs-title">My Documents & Devices</h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 border rounded-md" data-testid="my-aup-status">
            <div className="flex items-center gap-2">
              {hasSigned ? (
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              )}
              <div>
                <p className="text-sm font-medium">AUP Status ({currentAcademicYear}-{currentAcademicYear + 1})</p>
                <p className="text-xs text-muted-foreground">
                  {hasSigned
                    ? `Signed on ${new Date(currentYearSig.signedAt).toLocaleDateString()}`
                    : 'Not yet signed for this academic year'}
                </p>
              </div>
            </div>
            <Badge variant={hasSigned ? 'default' : 'destructive'} data-testid="badge-my-aup">
              {hasSigned ? 'Signed' : 'Not Signed'}
            </Badge>
          </div>

          {loadingDevices ? (
            <Skeleton className="h-12 w-full" />
          ) : myDevices.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-2">No devices assigned to you</p>
          ) : (
            <div className="space-y-2">
              {myDevices.map((device: any) => (
                <div key={device.id} className="flex items-center justify-between p-2 border rounded-md" data-testid={`my-device-${device.id}`}>
                  <div className="flex items-center gap-2">
                    <Monitor className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{device.deviceName}</p>
                      <p className="text-xs text-muted-foreground">{device.serialNumber || 'No serial'}</p>
                    </div>
                  </div>
                  <Badge variant="outline">{device.deviceType}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

function DashboardSkeleton() {
  return (
    <Layout>
      <div className="space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    </Layout>
  );
}
