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
  XCircle,
  DoorOpen,
  Gift,
  Megaphone,
  CalendarDays,
  Shield,
  Ticket,
  HardDrive,
  Building2,
  DollarSign,
  Laptop,
  Timer,
  Search,
  ShieldCheck,
  BookOpen,
  Settings,
  PlusCircle,
  BarChart3,
  UserCheck,
  Smile,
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

type QuickAction = {
  href: string;
  icon: any;
  label: string;
  description: string;
  color: string;
};

function QuickActionCard({ action }: { action: QuickAction }) {
  const Icon = action.icon;
  return (
    <Link href={action.href}>
      <Card className="hover-elevate cursor-pointer h-full" data-testid={`quick-action-${action.label.toLowerCase().replace(/\s+/g, '-')}`}>
        <CardContent className="p-4 flex items-start gap-3">
          <div className={`p-2 rounded-md shrink-0 ${action.color}`}>
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium">{action.label}</p>
            <p className="text-xs text-muted-foreground line-clamp-1">{action.description}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function ModuleSummaryCard({ title, icon: Icon, value, label, href, color }: {
  title: string; icon: any; value: number | string; label: string; href: string; color: string;
}) {
  return (
    <Link href={href}>
      <Card className="hover-elevate cursor-pointer" data-testid={`summary-${title.toLowerCase().replace(/\s+/g, '-')}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-md ${color}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-medium">{title}</span>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold">{value}</span>
            <span className="text-xs text-muted-foreground ml-2">{label}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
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
  const isStudent = role === 'student';
  const isTeacher = role === 'teacher';
  const isOffice = role === 'site_leader';
  const isDistrict = role === 'district_admin';
  const isClerical = role === 'site_clerical';
  const isSecurity = role === 'site_security';
  const isSel = role === 'site_sel';
  const isManager = isOffice || isDistrict;
  const isAdmin = isManager;
  const isStaff = !isStudent;

  const { data: siteTasks, isLoading: loadingSiteTasks } = useQuery<any[]>({
    queryKey: ['/api/tasks/site-tasks'],
    enabled: isManager,
  });

  const { data: hallPasses } = useQuery<any[]>({
    queryKey: ['/api/hall-passes'],
    enabled: isStaff,
  });

  const { data: selCheckins } = useQuery<any[]>({
    queryKey: ['/api/sel-checkins'],
    enabled: isStaff && (isManager || isSel),
  });

  const { data: positiveBehaviors } = useQuery<any[]>({
    queryKey: ['/api/positive-behaviors'],
    enabled: isStaff,
  });

  const { data: announcements } = useQuery<any[]>({
    queryKey: ['/api/announcements'],
  });

  const { data: events } = useQuery<any[]>({
    queryKey: ['/api/events'],
    enabled: isStaff,
  });

  const { data: itTickets } = useQuery<any[]>({
    queryKey: ['/api/it/tickets'],
    enabled: isAdmin,
  });

  const { data: itAssets } = useQuery<any[]>({
    queryKey: ['/api/it/assets'],
    enabled: isAdmin,
  });

  if (loadingProfile) return <DashboardSkeleton />;

  const openTasks = myTasks?.filter((t: any) => t.status === 'open' || t.status === 'in_progress') || [];
  const overdueTasks = openTasks.filter((t: any) => t.isOverdue);
  const upcomingTasks = openTasks.filter((t: any) => !t.isOverdue);

  const siteOpenTasks = siteTasks?.filter((t: any) => t.status === 'open' || t.status === 'in_progress') || [];
  const siteOverdueTasks = siteOpenTasks.filter((t: any) => t.isOverdue);

  const activeHallPasses = hallPasses?.filter((p: any) => p.status === 'active')?.length || 0;
  const totalPbisPoints = positiveBehaviors?.reduce((sum: number, b: any) => sum + (b.points || 0), 0) || 0;
  const recentSelCount = selCheckins?.length || 0;
  const activeAnnouncements = announcements?.filter((a: any) => !a.expiresAt || new Date(a.expiresAt) > new Date())?.length || 0;
  const upcomingEvents = events?.filter((e: any) => new Date(e.eventDate) >= new Date())?.length || 0;
  const openItTickets = itTickets?.filter((t: any) => t.status !== 'resolved' && t.status !== 'closed' && t.status !== 'cancelled')?.length || 0;
  const totalAssets = itAssets?.length || 0;

  const quickActions: QuickAction[] = [];

  if (isTeacher || isManager || isSel) {
    quickActions.push(
      { href: "/incidents/new", icon: AlertTriangle, label: "New Referral", description: "Report an incident", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400" },
      { href: "/positive-behaviors/new", icon: Star, label: "Award PBIS Points", description: "Recognize positive behavior", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400" },
    );
  }

  if (isStaff) {
    quickActions.push(
      { href: "/hall-passes", icon: DoorOpen, label: "Hall Passes", description: "Issue & monitor passes", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" },
      { href: "/attendance", icon: UserCheck, label: "Attendance", description: "Record attendance", color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400" },
    );
  }

  if (isManager || isSel) {
    quickActions.push(
      { href: "/sel-checkins", icon: Smile, label: "SEL Check-Ins", description: "Wellness monitoring", color: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400" },
      { href: "/cico", icon: ClipboardCheck, label: "CICO Tracking", description: "Tier 2 interventions", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400" },
    );
  }

  if (isStaff) {
    quickActions.push(
      { href: "/rewards", icon: Gift, label: "Rewards Store", description: "PBIS rewards catalog", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400" },
      { href: "/announcements", icon: Megaphone, label: "Announcements", description: "School-wide updates", color: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400" },
      { href: "/events", icon: CalendarDays, label: "Events", description: "Event check-ins", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400" },
      { href: "/tasks", icon: ListTodo, label: "Tasks", description: "Task management", color: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-400" },
      { href: "/calendar", icon: Calendar, label: "Calendar", description: "Academic calendar", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-400" },
    );
  }

  if (isManager || isClerical) {
    quickActions.push(
      { href: "/incidents", icon: AlertTriangle, label: "All Incidents", description: "View all referrals", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400" },
    );
  }

  if (isManager) {
    quickActions.push(
      { href: "/positive-behaviors", icon: Star, label: "PBIS Points", description: "Leaderboard & history", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400" },
      { href: "/alerts", icon: AlertCircle, label: "At-Risk Alerts", description: "Student risk monitoring", color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" },
      { href: "/analytics", icon: BarChart3, label: "Analytics", description: "ODR reports & equity", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400" },
      { href: "/no-contact", icon: Shield, label: "No-Contact", description: "Safety pair management", color: "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-400" },
    );
  }

  if (isSecurity) {
    quickActions.push(
      { href: "/no-contact", icon: Shield, label: "No-Contact", description: "Safety pair management", color: "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-400" },
    );
  }

  if (isStudent) {
    quickActions.push(
      { href: "/hall-passes", icon: DoorOpen, label: "Hall Passes", description: "View your passes", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" },
      { href: "/rewards", icon: Gift, label: "Rewards Store", description: "Redeem your points", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400" },
      { href: "/announcements", icon: Megaphone, label: "Announcements", description: "School updates", color: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400" },
      { href: "/sel-checkins", icon: Heart, label: "SEL Trends", description: "Your wellness", color: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400" },
    );
  }

  const itQuickActions: QuickAction[] = isAdmin ? [
    { href: "/it/tickets", icon: Ticket, label: "Help Desk", description: "IT support tickets", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" },
    { href: "/it/assets", icon: HardDrive, label: "Assets", description: "Asset inventory", color: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-400" },
    { href: "/it/sites-rooms", icon: Building2, label: "Sites & Rooms", description: "Facility management", color: "bg-stone-100 text-stone-700 dark:bg-stone-900/40 dark:text-stone-400" },
    { href: "/it/fines", icon: DollarSign, label: "Fines", description: "Fine management", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400" },
    { href: "/it/devices", icon: Laptop, label: "Device Assignments", description: "Device checkout", color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400" },
    { href: "/it/time-mileage", icon: Timer, label: "Time & Mileage", description: "Staff time tracking", color: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" },
    { href: "/it/audits", icon: Search, label: "Audits", description: "Asset audit sessions", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400" },
    { href: "/it/compliance", icon: ShieldCheck, label: "Compliance", description: "Compliance reviews", color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" },
    { href: "/it/loaners", icon: BookOpen, label: "Loaners", description: "Classroom loaners", color: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400" },
    { href: "/it/calendar", icon: Calendar, label: "IT Calendar", description: "Events & reservations", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-400" },
  ] : [];

  if (isAdmin || isClerical) {
    quickActions.push(
      { href: "/settings", icon: Settings, label: "Settings", description: "Permissions & config", color: "bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-400" },
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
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
              <Button className="shadow-lg shadow-primary/20" data-testid="button-report-incident">
                <AlertTriangle className="mr-2 h-4 w-4" />
                Report Incident
              </Button>
            </Link>
          )}
        </div>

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

        {isStaff && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="space-y-3">
              <h2 className="text-xl font-bold font-display" data-testid="text-module-overview-title">Module Overview</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <ModuleSummaryCard title="Hall Passes" icon={DoorOpen} value={activeHallPasses} label="active now" href="/hall-passes" color="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" />
                <ModuleSummaryCard title="PBIS Points" icon={Star} value={totalPbisPoints} label="total awarded" href="/positive-behaviors" color="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400" />
                <ModuleSummaryCard title="Announcements" icon={Megaphone} value={activeAnnouncements} label="active" href="/announcements" color="bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400" />
                <ModuleSummaryCard title="Events" icon={CalendarDays} value={upcomingEvents} label="upcoming" href="/events" color="bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400" />
                {(isManager || isSel) && (
                  <ModuleSummaryCard title="SEL Check-Ins" icon={Smile} value={recentSelCount} label="total" href="/sel-checkins" color="bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400" />
                )}
              </div>
              {isAdmin && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-4">
                  <ModuleSummaryCard title="IT Tickets" icon={Ticket} value={openItTickets} label="open" href="/it/tickets" color="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" />
                  <ModuleSummaryCard title="IT Assets" icon={HardDrive} value={totalAssets} label="tracked" href="/it/assets" color="bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-400" />
                </div>
              )}
            </div>
          </motion.div>
        )}

        {openTasks.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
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
                <Link href="/tasks">
                  <Button variant="ghost" size="sm" className="text-primary" data-testid="link-view-all-tasks">
                    View All <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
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
                <Link href="/tasks">
                  <Button variant="ghost" size="sm" className="text-primary" data-testid="link-view-all-site-tasks">
                    View All <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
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

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <div className="space-y-3">
            <h2 className="text-xl font-bold font-display" data-testid="text-quick-actions-title">Quick Actions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {quickActions.map((action) => (
                <QuickActionCard key={action.href + action.label} action={action} />
              ))}
            </div>
          </div>
        </motion.div>

        {isAdmin && itQuickActions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="space-y-3">
              <h2 className="text-xl font-bold font-display" data-testid="text-it-ops-title">IT Operations</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {itQuickActions.map((action) => (
                  <QuickActionCard key={action.href} action={action} />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {isDistrict && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="space-y-6"
          >
            <h2 className="text-xl font-bold font-display">District Analytics</h2>
            <DashboardCharts />
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card rounded-xl border border-border shadow-sm p-6">
            <div className="flex justify-between items-center mb-6 gap-2">
              <h3 className="font-display font-bold text-lg">Recent Reports</h3>
              <Link href="/incidents">
                <Button variant="ghost" size="sm" className="text-primary" data-testid="link-view-all-incidents">
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            <div className="space-y-4">
              {recentIncidents?.slice(0, 5).map((incident) => (
                <div key={incident.id} className="flex items-start gap-4 p-4 rounded-lg hover-elevate border border-transparent" data-testid={`incident-row-${incident.id}`}>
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

          <div className="bg-card rounded-xl border border-border shadow-sm p-6">
             <h3 className="font-display font-bold text-lg mb-6">Notifications</h3>
             <div className="space-y-4">
                {overdueTasks.length > 0 && (
                  <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4" data-testid="notification-overdue-tasks">
                    <p className="text-sm font-medium text-destructive mb-1">Overdue Tasks</p>
                    <p className="text-xs text-muted-foreground">You have {overdueTasks.length} overdue task{overdueTasks.length !== 1 ? 's' : ''} that need attention.</p>
                  </div>
                )}
                {isAdmin && openItTickets > 0 && (
                  <Link href="/it/tickets">
                    <div className="bg-blue-50 border border-blue-100 dark:bg-blue-900/20 dark:border-blue-800/30 rounded-lg p-4 cursor-pointer hover-elevate" data-testid="notification-it-tickets">
                      <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1">Open IT Tickets</p>
                      <p className="text-xs text-muted-foreground">{openItTickets} ticket{openItTickets !== 1 ? 's' : ''} awaiting resolution.</p>
                    </div>
                  </Link>
                )}
                {isStaff && activeHallPasses > 0 && (
                  <Link href="/hall-passes">
                    <div className="bg-primary/5 border border-primary/10 rounded-lg p-4 cursor-pointer hover-elevate" data-testid="notification-hall-passes">
                      <p className="text-sm font-medium text-primary mb-1">Active Hall Passes</p>
                      <p className="text-xs text-muted-foreground">{activeHallPasses} pass{activeHallPasses !== 1 ? 'es' : ''} currently active.</p>
                    </div>
                  </Link>
                )}
                {isManager && siteOverdueTasks.length > 0 && (
                  <div className="bg-orange-50 border border-orange-100 dark:bg-orange-900/20 dark:border-orange-800/30 rounded-lg p-4" data-testid="notification-site-overdue">
                    <p className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-1">Site Attention Needed</p>
                    <p className="text-xs text-muted-foreground">{siteOverdueTasks.length} overdue task{siteOverdueTasks.length !== 1 ? 's' : ''} at your site.</p>
                  </div>
                )}
                {activeAnnouncements > 0 && (
                  <Link href="/announcements">
                    <div className="bg-sky-50 border border-sky-100 dark:bg-sky-900/20 dark:border-sky-800/30 rounded-lg p-4 cursor-pointer hover-elevate" data-testid="notification-announcements">
                      <p className="text-sm font-medium text-sky-700 dark:text-sky-400 mb-1">Announcements</p>
                      <p className="text-xs text-muted-foreground">{activeAnnouncements} active announcement{activeAnnouncements !== 1 ? 's' : ''}.</p>
                    </div>
                  </Link>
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    </Layout>
  );
}
