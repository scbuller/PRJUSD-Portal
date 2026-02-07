import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import logoImg from "@assets/IT_LOGO_1770427546154.png";
import {
  LayoutDashboard,
  FileText,
  Users,
  PlusCircle,
  LogOut,
  Menu,
  ClipboardList,
  Database,
  BarChart3,
  Star,
  ClipboardCheck,
  ShieldAlert,
  DoorOpen,
  Gift,
  Heart,
  CalendarCheck,
  Megaphone,
  CalendarDays
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { data: profile } = useProfile();

  const isTeacher = profile?.role === 'teacher';
  const isOffice = profile?.role === 'office';
  const isDistrict = profile?.role === 'district_admin';

  const NavItem = ({ href, icon: Icon, label }: { href: string; icon: any; label: string }) => {
    const isActive = location === href;
    return (
      <Link href={href}>
        <div className={`
          flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 cursor-pointer
          ${isActive 
            ? 'bg-primary text-primary-foreground shadow-md' 
            : 'text-muted-foreground hover:bg-muted hover:text-foreground'}
        `}>
          <Icon className="h-5 w-5" />
          <span className="font-medium">{label}</span>
        </div>
      </Link>
    );
  };

  const Navigation = () => (
    <div className="flex flex-col gap-1">
      <NavItem href="/" icon={LayoutDashboard} label="Dashboard" />
      
      {isTeacher && (
        <>
          <NavItem href="/incidents/new" icon={PlusCircle} label="New Report" />
          <NavItem href="/incidents" icon={FileText} label="My Reports" />
          <NavItem href="/positive-behaviors" icon={Star} label="PBIS Points" />
        </>
      )}

      {(isOffice || isDistrict) && (
        <>
          <NavItem href="/incidents/new" icon={PlusCircle} label="New Referral" />
          <NavItem href="/incidents" icon={ClipboardList} label="All Incidents" />
          <NavItem href="/students" icon={Users} label="Students" />
          <NavItem href="/positive-behaviors" icon={Star} label="PBIS Points" />
          <NavItem href="/cico" icon={ClipboardCheck} label="CICO Tracking" />
          <NavItem href="/alerts" icon={ShieldAlert} label="At-Risk Alerts" />
          <NavItem href="/analytics" icon={BarChart3} label="SWIS Reports" />
          {isDistrict && <NavItem href="/aeries" icon={Database} label="Aeries SIS" />}
        </>
      )}

      <NavItem href="/no-contact" icon={ShieldAlert} label="No-Contact Safety" />
      <NavItem href="/hall-passes" icon={DoorOpen} label="Hall Passes" />
      <NavItem href="/rewards" icon={Gift} label="Rewards Store" />
      <NavItem href="/sel-checkins" icon={Heart} label="SEL Check-Ins" />
      <NavItem href="/attendance" icon={CalendarCheck} label="Attendance" />
      <NavItem href="/announcements" icon={Megaphone} label="Announcements" />
      <NavItem href="/events" icon={CalendarDays} label="Events" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card shadow-sm fixed h-full z-30">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <img src={logoImg} alt="PRJUSD Logo" className="h-10 w-10 object-contain" />
            <div>
              <h1 className="font-display font-bold text-lg leading-tight">PRJUSD Portal</h1>
              <p className="text-xs text-muted-foreground font-medium">Safe Schools Initiative</p>
            </div>
          </div>
          <Navigation />
        </div>

        <div className="mt-auto p-6 border-t border-border bg-muted/30">
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback>{user?.firstName?.[0]}{user?.lastName?.[0]}</AvatarFallback>
            </Avatar>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-muted-foreground capitalize">{profile?.role || "User"}</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 hover:border-destructive/20" 
            onClick={() => logout()}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Log Out
          </Button>
        </div>
      </aside>

      {/* Mobile Header & Content */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        <header className="md:hidden sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-md px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={logoImg} alt="PRJUSD Logo" className="h-8 w-8 object-contain" />
            <h1 className="font-display font-bold">PRJUSD Portal</h1>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-6">
              <div className="flex flex-col h-full">
                <div className="mb-8">
                  <h2 className="font-display font-bold text-xl mb-1">Menu</h2>
                  <Separator />
                </div>
                <Navigation />
                <div className="mt-auto pt-6">
                  <Button variant="ghost" className="w-full justify-start text-destructive" onClick={() => logout()}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Log Out
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
          {children}
        </main>
      </div>
    </div>
  );
}
