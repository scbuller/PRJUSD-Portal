import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/use-profile";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
  parseISO,
  addDays,
} from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { motion } from "framer-motion";

type DayType = "school_day" | "pd_day" | "holiday" | "vacation" | "minimum_day" | "other";

interface CalendarDay {
  id?: number;
  calendarDate: string;
  dayType: DayType;
  description?: string;
}

const DAY_TYPE_CONFIG: Record<DayType, { label: string; dotClass: string }> = {
  school_day: { label: "School Day", dotClass: "bg-emerald-500 dark:bg-emerald-400" },
  pd_day: { label: "PD Day", dotClass: "bg-blue-500 dark:bg-blue-400" },
  holiday: { label: "Holiday", dotClass: "bg-rose-500 dark:bg-rose-400" },
  vacation: { label: "Vacation", dotClass: "bg-violet-500 dark:bg-violet-400" },
  minimum_day: { label: "Minimum Day", dotClass: "bg-amber-500 dark:bg-amber-400" },
  other: { label: "Other", dotClass: "bg-slate-400 dark:bg-slate-500" },
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function SchoolCalendar() {
  const { data: profile } = useProfile();
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<DayType>("school_day");
  const [selectedDescription, setSelectedDescription] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkFrom, setBulkFrom] = useState("");
  const [bulkTo, setBulkTo] = useState("");
  const [bulkType, setBulkType] = useState<DayType>("vacation");
  const [bulkDescription, setBulkDescription] = useState("");

  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();

  const isAdmin = profile?.role === "office" || profile?.role === "district_admin";

  const { data: calendarDays, isLoading } = useQuery<CalendarDay[]>({
    queryKey: ["/api/calendar", month, year],
    queryFn: async () => {
      const res = await fetch(`/api/calendar?month=${month}&year=${year}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch calendar");
      return res.json();
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async (data: { calendarDate: string; dayType: DayType; description?: string }) => {
      await apiRequest("POST", "/api/calendar", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar", month, year] });
      setSelectedDay(null);
      setSelectedDescription("");
      toast({ title: "Updated", description: "Calendar day has been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update calendar day.", variant: "destructive" });
    },
  });

  const bulkMutation = useMutation({
    mutationFn: async (data: { days: { calendarDate: string; dayType: DayType; description?: string }[] }) => {
      await apiRequest("POST", "/api/calendar/bulk", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/calendar"] });
      setBulkOpen(false);
      setBulkFrom("");
      setBulkTo("");
      setBulkDescription("");
      toast({ title: "Updated", description: "Calendar days have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to bulk update calendar.", variant: "destructive" });
    },
  });

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const handleDayTypeChange = (dateStr: string, dayType: DayType) => {
    setSelectedType(dayType);
  };

  const handleSaveDay = () => {
    if (!selectedDay) return;
    upsertMutation.mutate({
      calendarDate: selectedDay,
      dayType: selectedType,
      description: selectedDescription || undefined,
    });
  };

  const handleBulkSet = () => {
    if (!bulkFrom || !bulkTo) return;
    const start = parseISO(bulkFrom);
    const end = parseISO(bulkTo);
    if (start > end) {
      toast({ title: "Invalid range", description: "Start date must be before end date.", variant: "destructive" });
      return;
    }
    const interval = eachDayOfInterval({ start, end });
    const days = interval.map((d) => ({
      calendarDate: format(d, "yyyy-MM-dd"),
      dayType: bulkType,
      description: bulkDescription || undefined,
    }));
    bulkMutation.mutate({ days });
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const allDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const dayTypeMap = new Map<string, CalendarDay>();
  calendarDays?.forEach((d) => {
    dayTypeMap.set(d.calendarDate, d);
  });

  const getDayType = (date: Date): DayType => {
    const key = format(date, "yyyy-MM-dd");
    return dayTypeMap.get(key)?.dayType || "school_day";
  };

  const getDayDescription = (date: Date): string => {
    const key = format(date, "yyyy-MM-dd");
    return dayTypeMap.get(key)?.description || "";
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold" data-testid="text-page-title">
              School Calendar
            </h1>
            <p className="text-muted-foreground">
              {isAdmin ? "Manage school year calendar and day types." : "View school year calendar."}
            </p>
          </div>

          {isAdmin && (
            <Popover open={bulkOpen} onOpenChange={setBulkOpen}>
              <PopoverTrigger asChild>
                <Button data-testid="button-bulk-set">
                  <Plus className="mr-2 h-4 w-4" />
                  Bulk Set
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="end">
                <div className="space-y-4">
                  <h4 className="font-medium text-sm">Set Date Range</h4>
                  <div className="space-y-2">
                    <Label htmlFor="bulk-from">From</Label>
                    <Input
                      id="bulk-from"
                      type="date"
                      value={bulkFrom}
                      onChange={(e) => setBulkFrom(e.target.value)}
                      data-testid="input-date-from"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bulk-to">To</Label>
                    <Input
                      id="bulk-to"
                      type="date"
                      value={bulkTo}
                      onChange={(e) => setBulkTo(e.target.value)}
                      data-testid="input-date-to"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Day Type</Label>
                    <Select value={bulkType} onValueChange={(v) => setBulkType(v as DayType)}>
                      <SelectTrigger data-testid="select-bulk-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(DAY_TYPE_CONFIG).map(([value, config]) => (
                          <SelectItem key={value} value={value}>
                            <span className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${config.dotClass}`} />
                              {config.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bulk-desc">Description (optional)</Label>
                    <Input
                      id="bulk-desc"
                      value={bulkDescription}
                      onChange={(e) => setBulkDescription(e.target.value)}
                      placeholder="e.g. Winter Break"
                      data-testid="input-bulk-description"
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleBulkSet}
                    disabled={!bulkFrom || !bulkTo || bulkMutation.isPending}
                    data-testid="button-bulk-submit"
                  >
                    {bulkMutation.isPending ? "Saving..." : "Apply to Range"}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handlePrevMonth}
                  data-testid="button-prev-month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h2
                  className="text-lg font-display font-bold flex items-center gap-2"
                  data-testid="text-current-month"
                >
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  {format(currentDate, "MMMM yyyy")}
                </h2>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleNextMonth}
                  data-testid="button-next-month"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: 35 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-md" />
                  ))}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {WEEKDAYS.map((day) => (
                      <div
                        key={day}
                        className="text-center text-xs font-medium text-muted-foreground py-2"
                      >
                        {day}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {allDays.map((date) => {
                      const dateStr = format(date, "yyyy-MM-dd");
                      const inMonth = isSameMonth(date, currentDate);
                      const today = isToday(date);
                      const dayType = getDayType(date);
                      const config = DAY_TYPE_CONFIG[dayType];
                      const description = getDayDescription(date);

                      const dayCell = (
                        <div
                          key={dateStr}
                          data-testid={`calendar-day-${dateStr}`}
                          className={`
                            relative p-2 rounded-md min-h-[4rem] flex flex-col items-start transition-colors
                            ${inMonth ? "" : "opacity-30"}
                            ${today ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}
                            ${isAdmin && inMonth ? "cursor-pointer hover-elevate" : ""}
                            bg-muted/30
                          `}
                        >
                          <span className={`text-sm font-medium ${today ? "text-primary font-bold" : "text-foreground"}`}>
                            {format(date, "d")}
                          </span>
                          <span className={`w-2.5 h-2.5 rounded-full mt-1 ${config.dotClass}`} />
                          {description && (
                            <span className="text-[10px] text-muted-foreground mt-0.5 leading-tight line-clamp-1">
                              {description}
                            </span>
                          )}
                        </div>
                      );

                      if (isAdmin && inMonth) {
                        return (
                          <Popover
                            key={dateStr}
                            open={selectedDay === dateStr}
                            onOpenChange={(open) => {
                              if (open) {
                                setSelectedDay(dateStr);
                                setSelectedType(dayType);
                                setSelectedDescription(description);
                              } else {
                                setSelectedDay(null);
                              }
                            }}
                          >
                            <PopoverTrigger asChild>{dayCell}</PopoverTrigger>
                            <PopoverContent className="w-64" align="start">
                              <div className="space-y-3">
                                <h4 className="font-medium text-sm">
                                  {format(parseISO(dateStr), "EEEE, MMM d, yyyy")}
                                </h4>
                                <div className="space-y-2">
                                  <Label>Day Type</Label>
                                  <Select
                                    value={selectedType}
                                    onValueChange={(v) => handleDayTypeChange(dateStr, v as DayType)}
                                  >
                                    <SelectTrigger data-testid="select-day-type">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {Object.entries(DAY_TYPE_CONFIG).map(([value, cfg]) => (
                                        <SelectItem key={value} value={value}>
                                          <span className="flex items-center gap-2">
                                            <span className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
                                            {cfg.label}
                                          </span>
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="day-desc">Description (optional)</Label>
                                  <Input
                                    id="day-desc"
                                    value={selectedDescription}
                                    onChange={(e) => setSelectedDescription(e.target.value)}
                                    placeholder="e.g. Presidents Day"
                                    data-testid="input-day-description"
                                  />
                                </div>
                                <Button
                                  className="w-full"
                                  onClick={handleSaveDay}
                                  disabled={upsertMutation.isPending}
                                  data-testid="button-save-day"
                                >
                                  {upsertMutation.isPending ? "Saving..." : "Save"}
                                </Button>
                              </div>
                            </PopoverContent>
                          </Popover>
                        );
                      }

                      return dayCell;
                    })}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm font-medium text-muted-foreground">Legend:</span>
              {Object.entries(DAY_TYPE_CONFIG).map(([key, config]) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span className={`w-3 h-3 rounded-full ${config.dotClass}`} />
                  <span className="text-sm text-foreground">{config.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
