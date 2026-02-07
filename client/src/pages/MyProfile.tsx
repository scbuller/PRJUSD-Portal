import { Layout } from "@/components/Layout";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { User, Mail, Briefcase, MapPin, Calendar, Shield } from "lucide-react";
import { format } from "date-fns";

const ROLE_LABELS: Record<string, string> = {
  teacher: "Teacher",
  site_leader: "Site Leader",
  district_admin: "District Admin",
  student: "Student",
  site_clerical: "Site Clerical",
  site_security: "Site Security",
  site_sel: "SEL Coordinator",
};

export default function MyProfile() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();

  const isLoading = authLoading || profileLoading;

  const initials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U"
    : "U";

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">My Profile</h1>
          <p className="text-muted-foreground" data-testid="text-page-description">Your personal information and account details</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <Card data-testid="card-personal-info">
              <CardHeader>
                <CardTitle className="text-lg">Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16" data-testid="img-avatar">
                    <AvatarImage src={user?.profileImageUrl || undefined} alt={`${user?.firstName} ${user?.lastName}`} />
                    <AvatarFallback className="text-lg">{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-xl font-semibold" data-testid="text-full-name">
                      {user?.firstName} {user?.lastName}
                    </p>
                    {profile?.role && (
                      <Badge className="mt-1" data-testid="badge-role">
                        {ROLE_LABELS[profile.role] || profile.role}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {user?.email && (
                    <div className="flex items-center gap-3" data-testid="text-email">
                      <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-sm">{user.email}</span>
                    </div>
                  )}
                  {profile?.title && (
                    <div className="flex items-center gap-3" data-testid="text-title">
                      <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-sm">{profile.title}</span>
                    </div>
                  )}
                  {profile?.site && (
                    <div className="flex items-center gap-3" data-testid="text-site">
                      <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-sm">{profile.site}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-account-info">
              <CardHeader>
                <CardTitle className="text-lg">Account Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between gap-4" data-testid="text-joined-date">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-muted-foreground">Joined</span>
                  </div>
                  <span className="text-sm font-medium">
                    {user?.createdAt ? format(new Date(user.createdAt), "MMMM d, yyyy") : "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4" data-testid="text-auth-provider">
                  <div className="flex items-center gap-3">
                    <Shield className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-muted-foreground">Auth Provider</span>
                  </div>
                  <Badge variant="secondary" data-testid="badge-auth-provider">Replit</Badge>
                </div>
                <div className="flex items-center justify-between gap-4" data-testid="text-user-id">
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-muted-foreground">User ID</span>
                  </div>
                  <span className="text-sm font-mono text-muted-foreground truncate max-w-[180px]">
                    {user?.id || "N/A"}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
