import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import {
  AlertTriangle,
  ShieldAlert,
  Eye,
  UserCheck,
  ClipboardCheck,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

type AtRiskStudent = {
  studentId: number;
  firstName: string;
  lastName: string;
  grade: number;
  totalReferrals: number;
  majorReferrals: number;
  last30Days: number;
  last7Days: number;
  riskLevel: 'high' | 'moderate' | 'watch';
  triggers: string[];
  hasCicoPlan: boolean;
  hasIntervention: boolean;
};

const riskConfig = {
  high: {
    label: "High Risk",
    icon: ShieldAlert,
    badgeClass: "bg-destructive text-destructive-foreground",
    borderClass: "border-l-4 border-l-destructive",
    bgClass: "bg-destructive/5",
  },
  moderate: {
    label: "Moderate",
    icon: AlertTriangle,
    badgeClass: "bg-orange-500 text-white dark:bg-orange-600",
    borderClass: "border-l-4 border-l-orange-500",
    bgClass: "bg-orange-500/5",
  },
  watch: {
    label: "Watch",
    icon: Eye,
    badgeClass: "bg-yellow-500 text-white dark:bg-yellow-600",
    borderClass: "border-l-4 border-l-yellow-500",
    bgClass: "bg-yellow-500/5",
  },
};

export default function AtRiskAlerts() {
  const { data: alerts = [], isLoading } = useQuery<AtRiskStudent[]>({
    queryKey: ['/api/alerts/at-risk'],
  });

  const highCount = alerts.filter(a => a.riskLevel === 'high').length;
  const moderateCount = alerts.filter(a => a.riskLevel === 'moderate').length;
  const watchCount = alerts.filter(a => a.riskLevel === 'watch').length;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">At-Risk Student Alerts</h1>
          <p className="text-muted-foreground mt-1">
            Automatic flagging based on referral frequency and severity thresholds
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-destructive/10">
                  <ShieldAlert className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-high-count">{highCount}</p>
                  <p className="text-sm text-muted-foreground">High Risk</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-500/10">
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-moderate-count">{moderateCount}</p>
                  <p className="text-sm text-muted-foreground">Moderate</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-yellow-500/10">
                  <Eye className="h-5 w-5 text-yellow-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-watch-count">{watchCount}</p>
                  <p className="text-sm text-muted-foreground">Watch List</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Threshold Criteria
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="flex items-start gap-2">
                <Badge className={riskConfig.high.badgeClass}>High</Badge>
                <span className="text-muted-foreground">5+ major referrals OR 5+ in 30 days</span>
              </div>
              <div className="flex items-start gap-2">
                <Badge className={riskConfig.moderate.badgeClass}>Moderate</Badge>
                <span className="text-muted-foreground">3+ major OR 3+ in 30 days OR 2+ in 7 days</span>
              </div>
              <div className="flex items-start gap-2">
                <Badge className={riskConfig.watch.badgeClass}>Watch</Badge>
                <span className="text-muted-foreground">2+ total referrals OR 1+ major referral</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="h-16 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <UserCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold text-lg mb-1">No At-Risk Students</h3>
              <p className="text-muted-foreground">All students are currently below alert thresholds.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {alerts.map(alert => {
              const config = riskConfig[alert.riskLevel];
              const Icon = config.icon;
              return (
                <Card key={alert.studentId} className={config.bgClass} data-testid={`card-alert-${alert.studentId}`}>
                  <CardContent className="pt-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="p-2 rounded-lg bg-background">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold" data-testid={`text-student-name-${alert.studentId}`}>
                              {alert.lastName}, {alert.firstName}
                            </h3>
                            <Badge className={config.badgeClass} data-testid={`badge-risk-${alert.studentId}`}>
                              {config.label}
                            </Badge>
                            <span className="text-sm text-muted-foreground">Grade {alert.grade}</span>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {alert.triggers.map((trigger, i) => (
                              <span key={i} className="text-xs text-muted-foreground">
                                {trigger}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                        <div className="text-center">
                          <p className="font-bold text-foreground" data-testid={`text-total-${alert.studentId}`}>{alert.totalReferrals}</p>
                          <p className="text-xs">Total</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-foreground">{alert.majorReferrals}</p>
                          <p className="text-xs">Major</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-foreground">{alert.last30Days}</p>
                          <p className="text-xs">30 Days</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-foreground">{alert.last7Days}</p>
                          <p className="text-xs">7 Days</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {alert.hasCicoPlan && (
                          <Badge variant="outline" className="gap-1">
                            <ClipboardCheck className="h-3 w-3" />
                            CICO Active
                          </Badge>
                        )}
                        {alert.hasIntervention && (
                          <Badge variant="outline" className="gap-1">
                            <UserCheck className="h-3 w-3" />
                            Has Intervention
                          </Badge>
                        )}
                        <Link href={`/students/${alert.studentId}`}>
                          <Button variant="outline" size="sm" data-testid={`button-view-${alert.studentId}`}>
                            View Profile
                            <ArrowRight className="h-3 w-3 ml-1" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
