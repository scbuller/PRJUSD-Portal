import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, Calendar, CalendarDays } from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isSameDay,
  parseISO,
} from "date-fns";

type CalendarDay = {
  id?: number;
  calendarDate: string;
  dayType: string;
  description?: string;
};

type ItCalendarEvent = {
  id: number;
  title: string;
  description: string | null;
  calendarType: string | null;
  startTime: string;
  endTime: string | null;
  allDay: boolean | null;
  location: string | null;
};

const DAY_TYPE_COLORS: Record<string, string> = {
  school_day: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  pd_day: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  holiday: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  vacation: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
  minimum_day: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  other: "bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300",
};

const DAY_TYPE_DOTS: Record<string, string> = {
  school_day: "bg-emerald-500",
  pd_day: "bg-blue-500",
  holiday: "bg-rose-500",
  vacation: "bg-violet-500",
  minimum_day: "bg-amber-500",
  other: "bg-slate-400",
};

function formatDayType(type: string): string {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MyCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());

  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();

  const { data: schoolDays = [], isLoading: schoolLoading } = useQuery<CalendarDay[]>({
    queryKey: ["/api/calendar", month, year],
    queryFn: async () => {
      const res = await fetch(`/api/calendar?month=${month}&year=${year}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch calendar");
      return res.json();
    },
  });

  const { data: itEvents = [], isLoading: itLoading } = useQuery<ItCalendarEvent[]>({
    queryKey: ["/api/it/calendar-events"],
  });

  const isLoading = schoolLoading || itLoading;

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const schoolDayMap = new Map<string, CalendarDay>();
  schoolDays.forEach((day) => {
    schoolDayMap.set(day.calendarDate, day);
  });

  const itEventsForMonth = itEvents.filter((ev) => {
    const evDate = new Date(ev.startTime);
    return evDate.getMonth() + 1 === month && evDate.getFullYear() === year;
  });

  const itEventsByDate = new Map<string, ItCalendarEvent[]>();
  itEventsForMonth.forEach((ev) => {
    const dateKey = format(new Date(ev.startTime), "yyyy-MM-dd");
    if (!itEventsByDate.has(dateKey)) itEventsByDate.set(dateKey, []);
    itEventsByDate.get(dateKey)!.push(ev);
  });

  const goToPrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToNextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const goToToday = () => setCurrentDate(new Date());

  const allEventsForMonth = [
    ...schoolDays
      .filter((d) => d.dayType !== "school_day")
      .map((d) => ({
        date: d.calendarDate,
        title: d.description || formatDayType(d.dayType),
        type: "school" as const,
        dayType: d.dayType,
      })),
    ...itEventsForMonth.map((ev) => ({
      date: format(new Date(ev.startTime), "yyyy-MM-dd"),
      title: ev.title,
      type: "it" as const,
      dayType: null as string | null,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">My Calendar</h1>
          <p className="text-muted-foreground" data-testid="text-page-description">School and IT calendar events</p>
        </div>

        <Card data-testid="card-calendar">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <CardTitle className="text-lg" data-testid="text-month-title">
                {format(currentDate, "MMMM yyyy")}
              </CardTitle>
              <div className="flex items-center gap-1">
                <Button size="icon" variant="ghost" onClick={goToPrevMonth} data-testid="button-prev-month">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={goToToday} data-testid="button-today">
                  Today
                </Button>
                <Button size="icon" variant="ghost" onClick={goToNextMonth} data-testid="button-next-month">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <div className="grid grid-cols-7 gap-px">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="p-2 text-center text-xs font-medium text-muted-foreground">
                    {day}
                  </div>
                ))}
                {calendarDays.map((day) => {
                  const dateKey = format(day, "yyyy-MM-dd");
                  const schoolDay = schoolDayMap.get(dateKey);
                  const dayItEvents = itEventsByDate.get(dateKey) || [];
                  const inMonth = isSameMonth(day, currentDate);
                  const today = isToday(day);

                  return (
                    <div
                      key={dateKey}
                      className={`min-h-[72px] p-1 border rounded-md ${
                        !inMonth ? "opacity-40" : ""
                      } ${today ? "border-primary" : "border-border"}`}
                      data-testid={`cell-day-${dateKey}`}
                    >
                      <div className="text-xs font-medium mb-1">
                        {format(day, "d")}
                      </div>
                      <div className="space-y-0.5">
                        {schoolDay && schoolDay.dayType !== "school_day" && (
                          <div
                            className={`flex items-center gap-1 rounded px-1 py-0.5 ${DAY_TYPE_COLORS[schoolDay.dayType] || DAY_TYPE_COLORS.other}`}
                            data-testid={`event-school-${dateKey}`}
                          >
                            <div className={`h-1.5 w-1.5 rounded-full shrink-0 ${DAY_TYPE_DOTS[schoolDay.dayType] || DAY_TYPE_DOTS.other}`} />
                            <span className="text-[10px] truncate">{schoolDay.description || formatDayType(schoolDay.dayType)}</span>
                          </div>
                        )}
                        {dayItEvents.slice(0, 2).map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-center gap-1 rounded px-1 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                            data-testid={`event-it-${ev.id}`}
                          >
                            <div className="h-1.5 w-1.5 rounded-full shrink-0 bg-blue-500" />
                            <span className="text-[10px] truncate">{ev.title}</span>
                          </div>
                        ))}
                        {dayItEvents.length > 2 && (
                          <span className="text-[10px] text-muted-foreground px-1">+{dayItEvents.length - 2} more</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-events-list">
          <CardHeader>
            <CardTitle className="text-lg">Events This Month</CardTitle>
          </CardHeader>
          <CardContent>
            {allEventsForMonth.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CalendarDays className="h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-sm text-muted-foreground" data-testid="text-no-events">No special events this month</p>
              </div>
            ) : (
              <div className="space-y-2">
                {allEventsForMonth.map((ev, idx) => (
                  <div
                    key={`${ev.type}-${ev.date}-${idx}`}
                    className="flex items-center justify-between gap-4 p-2 rounded-md hover-elevate"
                    data-testid={`event-list-item-${idx}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-center shrink-0 w-10">
                        <p className="text-xs text-muted-foreground">{format(parseISO(ev.date), "MMM")}</p>
                        <p className="text-lg font-bold">{format(parseISO(ev.date), "d")}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate" data-testid={`text-event-title-${idx}`}>{ev.title}</p>
                        <Badge
                          className={
                            ev.type === "school" && ev.dayType
                              ? DAY_TYPE_COLORS[ev.dayType] || DAY_TYPE_COLORS.other
                              : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                          }
                          data-testid={`badge-event-type-${idx}`}
                        >
                          {ev.type === "school" && ev.dayType ? formatDayType(ev.dayType) : "IT Event"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          {Object.entries(DAY_TYPE_COLORS)
            .filter(([key]) => key !== "school_day")
            .map(([key, colorClass]) => (
              <div key={key} className="flex items-center gap-1.5">
                <div className={`h-2.5 w-2.5 rounded-full ${DAY_TYPE_DOTS[key]}`} />
                <span className="text-xs text-muted-foreground">{formatDayType(key)}</span>
              </div>
            ))}
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
            <span className="text-xs text-muted-foreground">IT Event</span>
          </div>
        </div>
      </div>
    </Layout>
  );
}
