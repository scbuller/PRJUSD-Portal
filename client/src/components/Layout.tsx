import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useTheme } from "@/components/ThemeProvider";
import logoFull from "@assets/PRJUSD_Window_Color_Tagline_1770432785873.png";
import {
  LayoutDashboard,
  FileText,
  Users,
  PlusCircle,
  LogOut,
  Menu,
  ClipboardList,
  BarChart3,
  Star,
  ClipboardCheck,
  ShieldAlert,
  DoorOpen,
  Gift,
  Heart,
  CalendarCheck,
  Megaphone,
  CalendarDays,
  Settings,
  ListTodo,
  Sun,
  Moon,
  Calendar,
  User,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { data: profile } = useProfile();
  const { theme, toggleTheme } = useTheme();

  const role = profile?.role;
  const isTeacher = role === 'teacher';
  const isOffice = role === 'site_leader';
  const isDistrict = role === 'district_admin';
  const isStudent = role === 'student';
  const isClerical = role === 'site_clerical';
  const isSecurity = role === 'site_security';
  const isSel = role === 'site_sel';
  const isStaff = !isStudent;
  const isAdmin = isOffice || isDistrict;
  const isSettingsPath = location.startsWith('/settings');

  const NavItem = ({ href, icon: Icon, label }: { href: string; icon: any; label: string }) => {
    const isActive = location === href;
    return (
      <Link href={href}>
        <div className={`
          flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 cursor-pointer
          ${isActive 
            ? 'bg-white/20 text-white shadow-md' 
            : 'text-white/80 hover:bg-white/10 hover:text-white'}
        `} data-testid={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}>
          <Icon className="h-5 w-5" />
          <span className="font-medium">{label}</span>
        </div>
      </Link>
    );
  };

  const NavLabel = ({ label }: { label: string }) => (
    <p className="text-xs font-semibold text-white/70 uppercase tracking-wider px-3 pt-4 pb-1">{label}</p>
  );

  const Navigation = () => (
    <div className="flex flex-col gap-1">
      <NavItem href="/home" icon={LayoutDashboard} label="Dashboard" />

      {isStudent && (
        <>
          <NavLabel label="Student" />
          <NavItem href="/hall-passes" icon={DoorOpen} label="Hall Passes" />
          <NavItem href="/sel-checkins" icon={Heart} label="SEL Trends" />
          <NavItem href="/rewards" icon={Gift} label="Rewards Store" />
          <NavItem href="/announcements" icon={Megaphone} label="Announcements" />
        </>
      )}
      
      {isTeacher && (
        <>
          <NavItem href="/incidents/new" icon={PlusCircle} label="New Referral" />
          <NavItem href="/positive-behaviors/new" icon={Star} label="New PBIS Points" />
          <Separator className="my-2 bg-white/15" />
          <NavItem href="/incidents" icon={FileText} label="My Reports" />
          <NavItem href="/positive-behaviors" icon={Star} label="PBIS Points" />
        </>
      )}

      {isAdmin && (
        <>
          <NavItem href="/incidents/new" icon={PlusCircle} label="New Referral" />
          <NavItem href="/positive-behaviors/new" icon={Star} label="New PBIS Points" />
          <Separator className="my-2 bg-white/15" />
          <NavItem href="/incidents" icon={ClipboardList} label="All Incidents" />
          <NavItem href="/positive-behaviors" icon={Star} label="PBIS Points" />
          <NavItem href="/cico" icon={ClipboardCheck} label="CICO Tracking" />
          <NavItem href="/alerts" icon={ShieldAlert} label="At-Risk Alerts" />
          <NavItem href="/analytics" icon={BarChart3} label="Incident Reports" />
        </>
      )}

      {isClerical && (
        <>
          <Separator className="my-2 bg-white/15" />
          <NavItem href="/incidents" icon={ClipboardList} label="All Incidents" />
        </>
      )}

      {isSecurity && (
        <>
          <Separator className="my-2 bg-white/15" />
          <NavItem href="/no-contact" icon={ShieldAlert} label="No-Contact Safety" />
        </>
      )}

      {isSel && (
        <>
          <NavItem href="/positive-behaviors/new" icon={Star} label="New PBIS Points" />
          <Separator className="my-2 bg-white/15" />
          <NavItem href="/positive-behaviors" icon={Star} label="PBIS Points" />
          <NavItem href="/cico" icon={ClipboardCheck} label="CICO Tracking" />
          <NavItem href="/alerts" icon={ShieldAlert} label="At-Risk Alerts" />
        </>
      )}

      {isStaff && (
        <>
          <NavLabel label="Campus" />
          <NavItem href="/hall-passes" icon={DoorOpen} label="Hall Passes" />
          {!isSecurity && <NavItem href="/rewards" icon={Gift} label="Rewards Store" />}
          <NavItem href="/sel-checkins" icon={Heart} label="SEL Check-Ins" />
          {!isSecurity && <NavItem href="/attendance" icon={CalendarCheck} label="Attendance" />}
          {!isSecurity && <NavItem href="/announcements" icon={Megaphone} label="Announcements" />}
          {!isSecurity && <NavItem href="/events" icon={CalendarDays} label="Events" />}

          {!isSecurity && <NavItem href="/calendar" icon={CalendarDays} label="Academic Calendar" />}
          <NavItem href="/tasks" icon={ListTodo} label="Tasks" />
        </>
      )}

      {(isAdmin || isClerical) && (
        <>
          <NavLabel label="Administration" />
          <Link href="/settings">
            <div className={`
              flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 cursor-pointer
              ${isSettingsPath 
                ? 'bg-white/20 text-white shadow-md' 
                : 'text-white/80 hover:bg-white/10 hover:text-white'}
            `} data-testid="nav-settings">
              <Settings className="h-5 w-5" />
              <span className="font-medium">Settings</span>
            </div>
          </Link>
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-sidebar-border bg-sidebar shadow-sm fixed h-full z-30">
        <div className="p-6 pb-2 shrink-0">
          <div className="flex flex-col items-center gap-2">
            <img src={logoFull} alt="Paso Robles Joint Unified School District" className="h-16 object-contain brightness-0 invert" data-testid="img-sidebar-logo" />
            <p className="text-xs text-white/70 font-medium font-display">Campus Management Portal</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-2">
          <Navigation />
        </div>

        <div className="shrink-0 p-6 border-t border-white/20">
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="h-10 w-10 border-2 border-white/30 shadow-sm">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback className="bg-white/20 text-white">{user?.firstName?.[0]}{user?.lastName?.[0]}</AvatarFallback>
            </Avatar>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate text-white">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-white/70 capitalize">{profile?.role || "User"}</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            className="w-full justify-start text-white/80 border-white/25 hover:text-white hover:bg-white/10 hover:border-white/40 bg-transparent" 
            onClick={() => logout()}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Log Out
          </Button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        {/* Top header bar - always visible */}
        <header className="sticky top-0 z-40 w-full border-b border-sidebar-border bg-sidebar px-4 py-2 flex items-center justify-between gap-2">
          {/* Mobile: logo + menu trigger */}
          <div className="flex items-center gap-2 md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" data-testid="button-mobile-menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0 flex flex-col h-full bg-sidebar border-r-0">
                <div className="shrink-0 px-6 pt-6 pb-4">
                  <div className="flex flex-col items-center gap-2 mb-3">
                    <img src={logoFull} alt="Paso Robles Joint Unified School District" className="h-12 object-contain brightness-0 invert" />
                    <p className="text-xs text-white/70 font-medium font-display">Campus Management Portal</p>
                  </div>
                  <Separator className="bg-white/20" />
                </div>
                <div className="flex-1 overflow-y-auto px-6 pb-2 min-h-0">
                  <Navigation />
                </div>
                <div className="shrink-0 px-6 py-4 border-t border-white/20">
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="h-9 w-9 border-2 border-white/30 shadow-sm">
                      <AvatarImage src={user?.profileImageUrl || undefined} />
                      <AvatarFallback className="text-xs bg-white/20 text-white">{user?.firstName?.[0]}{user?.lastName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="overflow-hidden">
                      <p className="text-sm font-semibold truncate text-white">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-white/70 capitalize">{profile?.role || "User"}</p>
                    </div>
                  </div>
                  <Button variant="ghost" className="w-full justify-start text-white/80 hover:text-white hover:bg-white/10" onClick={() => logout()} data-testid="button-mobile-logout">
                    <LogOut className="h-4 w-4 mr-2" />
                    Log Out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <img src={logoFull} alt="PRJUSD Logo" className="h-8 object-contain brightness-0 invert" data-testid="img-mobile-logo" />
          </div>

          {/* Desktop: spacer on left */}
          <div className="hidden md:block" />

          {/* Right side: user dropdown + theme toggle */}
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleTheme}
                  className="text-white hover:bg-white/10"
                  data-testid="button-theme-toggle"
                >
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{theme === "dark" ? "Light mode" : "Dark mode"}</TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 text-white hover:bg-white/10" data-testid="button-user-dropdown">
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={user?.profileImageUrl || undefined} />
                    <AvatarFallback className="text-xs bg-white/20 text-white">{user?.firstName?.[0]}{user?.lastName?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm hidden sm:inline truncate max-w-[160px] text-white" data-testid="text-header-username">
                    {user?.firstName} {user?.lastName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-white/60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="flex items-center gap-2 cursor-pointer" data-testid="dropdown-my-profile">
                    <User className="h-4 w-4" />
                    My Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/my-calendar" className="flex items-center gap-2 cursor-pointer" data-testid="dropdown-my-calendar">
                    <Calendar className="h-4 w-4" />
                    Calendar
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center gap-2 cursor-pointer" data-testid="dropdown-settings">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive"
                  onClick={() => logout()}
                  data-testid="dropdown-logout"
                >
                  <LogOut className="h-4 w-4" />
                  Log Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
          {children}
        </main>
      </div>
    </div>
  );
}
