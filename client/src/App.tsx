import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

// Pages
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import NewIncident from "@/pages/NewIncident";
import IncidentsList from "@/pages/IncidentsList";
import StudentsList from "@/pages/StudentsList";
import AeriesIntegration from "@/pages/AeriesIntegration";
import OdrAnalytics from "@/pages/OdrAnalytics";
import StudentProfile from "@/pages/StudentProfile";
import PositiveBehaviors from "@/pages/PositiveBehaviors";
import CicoTracking from "@/pages/CicoTracking";
import AtRiskAlerts from "@/pages/AtRiskAlerts";
import Attendance from "@/pages/Attendance";
import HallPasses from "@/pages/HallPasses";
import RewardsStore from "@/pages/RewardsStore";
import SelCheckins from "@/pages/SelCheckins";
import SelCheckinPublic from "@/pages/SelCheckinPublic";
import Announcements from "@/pages/Announcements";
import EventCheckin from "@/pages/EventCheckin";
import NoContact from "@/pages/NoContact";
import SchoolCalendar from "@/pages/SchoolCalendar";
import Tasks from "@/pages/Tasks";
import SettingsPage from "@/pages/Settings";
import ItTickets from "@/pages/ItTickets";
import ItAssets from "@/pages/ItAssets";
import ItSitesRooms from "@/pages/ItSitesRooms";
import ItFines from "@/pages/ItFines";
import ItDeviceAssignments from "@/pages/ItDeviceAssignments";
import ItTimeMileage from "@/pages/ItTimeMileage";
import ItAuditSessions from "@/pages/ItAuditSessions";
import ItCompliance from "@/pages/ItCompliance";
import ItClassroomLoaners from "@/pages/ItClassroomLoaners";
import ItCalendarReservations from "@/pages/ItCalendarReservations";
import MyProfile from "@/pages/MyProfile";
import MyAssets from "@/pages/MyAssets";
import MyTickets from "@/pages/MyTickets";
import MyCalendar from "@/pages/MyCalendar";
import NotFound from "@/pages/NotFound";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/sel-checkin" component={SelCheckinPublic} />
      
      {/* Protected Routes */}
      <Route path="/home">
         <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/dashboard">
         <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/incidents/new">
        <ProtectedRoute component={NewIncident} />
      </Route>
      <Route path="/incidents">
        <ProtectedRoute component={IncidentsList} />
      </Route>
      <Route path="/students/:id">
        <ProtectedRoute component={StudentProfile} />
      </Route>
      <Route path="/students">
        <ProtectedRoute component={StudentsList} />
      </Route>
      <Route path="/positive-behaviors/new">
        <ProtectedRoute component={PositiveBehaviors} />
      </Route>
      <Route path="/positive-behaviors">
        <ProtectedRoute component={PositiveBehaviors} />
      </Route>
      <Route path="/cico">
        <ProtectedRoute component={CicoTracking} />
      </Route>
      <Route path="/alerts">
        <ProtectedRoute component={AtRiskAlerts} />
      </Route>
      <Route path="/analytics">
        <ProtectedRoute component={OdrAnalytics} />
      </Route>
      <Route path="/attendance">
        <ProtectedRoute component={Attendance} />
      </Route>
      <Route path="/no-contact">
        <ProtectedRoute component={NoContact} />
      </Route>
      <Route path="/hall-passes">
        <ProtectedRoute component={HallPasses} />
      </Route>
      <Route path="/rewards">
        <ProtectedRoute component={RewardsStore} />
      </Route>
      <Route path="/sel-checkins">
        <ProtectedRoute component={SelCheckins} />
      </Route>
      <Route path="/announcements">
        <ProtectedRoute component={Announcements} />
      </Route>
      <Route path="/events">
        <ProtectedRoute component={EventCheckin} />
      </Route>
      <Route path="/aeries">
        <ProtectedRoute component={AeriesIntegration} />
      </Route>
      <Route path="/calendar">
        <ProtectedRoute component={SchoolCalendar} />
      </Route>
      <Route path="/tasks">
        <ProtectedRoute component={Tasks} />
      </Route>
      <Route path="/settings/:tab?">
        <ProtectedRoute component={SettingsPage} />
      </Route>

      {/* IT Operations Routes */}
      <Route path="/it/tickets">
        <ProtectedRoute component={ItTickets} />
      </Route>
      <Route path="/it/assets">
        <ProtectedRoute component={ItAssets} />
      </Route>
      <Route path="/it/sites-rooms">
        <ProtectedRoute component={ItSitesRooms} />
      </Route>
      <Route path="/it/fines">
        <ProtectedRoute component={ItFines} />
      </Route>
      <Route path="/it/devices">
        <ProtectedRoute component={ItDeviceAssignments} />
      </Route>
      <Route path="/it/time-mileage">
        <ProtectedRoute component={ItTimeMileage} />
      </Route>
      <Route path="/it/audits">
        <ProtectedRoute component={ItAuditSessions} />
      </Route>
      <Route path="/it/compliance">
        <ProtectedRoute component={ItCompliance} />
      </Route>
      <Route path="/it/loaners">
        <ProtectedRoute component={ItClassroomLoaners} />
      </Route>
      <Route path="/it/calendar">
        <ProtectedRoute component={ItCalendarReservations} />
      </Route>

      {/* User Profile Routes */}
      <Route path="/profile">
        <ProtectedRoute component={MyProfile} />
      </Route>
      <Route path="/my-assets">
        <ProtectedRoute component={MyAssets} />
      </Route>
      <Route path="/my-tickets">
        <ProtectedRoute component={MyTickets} />
      </Route>
      <Route path="/my-calendar">
        <ProtectedRoute component={MyCalendar} />
      </Route>

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
