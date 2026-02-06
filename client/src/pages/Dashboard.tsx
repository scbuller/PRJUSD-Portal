import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/Layout";
import { StatCard } from "@/components/StatCard";
import { DashboardCharts } from "@/components/DashboardCharts";
import { useIncidents } from "@/hooks/use-incidents";
import { useInterventions } from "@/hooks/use-interventions";
import { 
  Users, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp,
  Clock,
  ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: profile, isLoading: loadingProfile } = useProfile();
  
  // Fetch data for quick stats (simplified for MVP - typically would be dedicated stats endpoint)
  const { data: recentIncidents } = useIncidents();
  const { data: interventions } = useInterventions();

  if (loadingProfile) return <DashboardSkeleton />;

  const isTeacher = profile?.role === 'teacher';
  const isOffice = profile?.role === 'office';
  const isDistrict = profile?.role === 'district_admin';

  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">
              Welcome back, {user?.firstName}
            </h1>
            <p className="text-muted-foreground mt-1">
              Here's what's happening in your school today.
            </p>
          </div>
          
          {(isTeacher || isOffice) && (
            <Link href="/incidents/new">
              <Button className="shadow-lg shadow-primary/20 hover:shadow-xl hover:translate-y-[-2px] transition-all">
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
            title="Pending Review" 
            value="4" 
            icon={<Clock className="h-5 w-5" />}
            description="Requires attention"
          />
           <StatCard 
            title="Safety Score" 
            value="94%" 
            icon={<TrendingUp className="h-5 w-5" />}
            trend="+2.1%"
            trendUp={true}
            description="District benchmark"
          />
        </div>

        {/* District Admin View - Analytics */}
        {isDistrict && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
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
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-display font-bold text-lg">Recent Reports</h3>
              <Link href="/incidents">
                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            <div className="space-y-4">
              {recentIncidents?.slice(0, 5).map((incident) => (
                <div key={incident.id} className="flex items-start gap-4 p-4 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border">
                  <div className={`
                    p-2 rounded-full mt-1
                    ${incident.type === 'behavioral' ? 'bg-orange-100 text-orange-600' : 
                      incident.type === 'academic' ? 'bg-blue-100 text-blue-600' : 
                      'bg-slate-100 text-slate-600'}
                  `}>
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <h4 className="font-medium text-sm">
                        {incident.student.firstName} {incident.student.lastName}
                        <span className="text-muted-foreground font-normal ml-2">
                          - {incident.type}
                        </span>
                      </h4>
                      <span className="text-xs text-muted-foreground">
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
                <div className="bg-primary/5 border border-primary/10 rounded-lg p-4">
                  <p className="text-sm font-medium text-primary mb-1">System Update</p>
                  <p className="text-xs text-muted-foreground">New intervention categories have been added for the 2025 school year.</p>
                </div>
                <div className="bg-orange-50 border border-orange-100 rounded-lg p-4">
                  <p className="text-sm font-medium text-orange-700 mb-1">Action Required</p>
                  <p className="text-xs text-muted-foreground">3 incidents from last week are pending review.</p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </Layout>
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
