import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CalendarX, ChevronLeft, ChevronRight, CalendarCheck, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface DueDateCheckResult {
  isWorkDay: boolean;
  date: string;
  dayType: string;
  previousWorkDay?: { date: string; dayType: string } | null;
  nextWorkDay?: { date: string; dayType: string } | null;
}

interface DueDateWarningDialogProps {
  onDateConfirmed: (date: string) => void;
  onCancel?: () => void;
}

const DAY_TYPE_LABELS: Record<string, string> = {
  school_day: "School Day",
  pd_day: "PD Day",
  minimum_day: "Minimum Day",
  holiday: "Holiday",
  vacation: "Vacation",
  weekend: "Weekend",
  other: "Other",
  unknown: "Non-School Day",
};

function formatDisplayDate(dateStr: string): string {
  return format(new Date(dateStr + "T12:00:00"), "EEEE, MMMM d, yyyy");
}

export function useDueDateCheck({ onDateConfirmed, onCancel }: DueDateWarningDialogProps) {
  const [checking, setChecking] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [checkResult, setCheckResult] = useState<DueDateCheckResult | null>(null);
  const [originalDate, setOriginalDate] = useState("");

  const checkDate = useCallback(async (date: string) => {
    if (!date) {
      onDateConfirmed(date);
      return;
    }

    setChecking(true);
    setOriginalDate(date);
    setCheckResult(null);

    try {
      const res = await fetch(`/api/calendar/check-due-date/${date}`, { credentials: "include" });
      if (!res.ok) {
        onDateConfirmed(date);
        return;
      }
      const result: DueDateCheckResult = await res.json();

      if (result.isWorkDay) {
        onDateConfirmed(date);
      } else {
        setCheckResult(result);
        setDialogOpen(true);
      }
    } catch {
      onDateConfirmed(date);
    } finally {
      setChecking(false);
    }
  }, [onDateConfirmed]);

  const handleKeep = useCallback(() => {
    setDialogOpen(false);
    onDateConfirmed(originalDate);
  }, [originalDate, onDateConfirmed]);

  const handlePrevious = useCallback(() => {
    if (checkResult?.previousWorkDay) {
      setDialogOpen(false);
      onDateConfirmed(checkResult.previousWorkDay.date);
    }
  }, [checkResult, onDateConfirmed]);

  const handleNext = useCallback(() => {
    if (checkResult?.nextWorkDay) {
      setDialogOpen(false);
      onDateConfirmed(checkResult.nextWorkDay.date);
    }
  }, [checkResult, onDateConfirmed]);

  const handleCancel = useCallback(() => {
    setDialogOpen(false);
    setCheckResult(null);
    onCancel?.();
  }, [onCancel]);

  const dialog = (
    <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) handleCancel(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2" data-testid="text-due-date-warning-title">
            <CalendarX className="h-5 w-5 text-destructive" />
            Non-School Day Selected
          </DialogTitle>
          <DialogDescription>
            The selected date falls on a {DAY_TYPE_LABELS[checkResult?.dayType || "unknown"]?.toLowerCase() || "non-school day"}. Would you like to keep this date or move it?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pt-2">
          <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
            <p className="text-sm font-medium" data-testid="text-selected-date">
              {originalDate && formatDisplayDate(originalDate)}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {DAY_TYPE_LABELS[checkResult?.dayType || "unknown"] || "Non-School Day"}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {checkResult?.previousWorkDay && (
              <Button
                variant="outline"
                className="justify-start gap-2"
                onClick={handlePrevious}
                data-testid="button-move-previous"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="flex-1 text-left">
                  Move to {formatDisplayDate(checkResult.previousWorkDay.date)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {DAY_TYPE_LABELS[checkResult.previousWorkDay.dayType] || "School Day"}
                </span>
              </Button>
            )}

            {checkResult?.nextWorkDay && (
              <Button
                variant="outline"
                className="justify-start gap-2"
                onClick={handleNext}
                data-testid="button-move-next"
              >
                <ChevronRight className="h-4 w-4" />
                <span className="flex-1 text-left">
                  Move to {formatDisplayDate(checkResult.nextWorkDay.date)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {DAY_TYPE_LABELS[checkResult.nextWorkDay.dayType] || "School Day"}
                </span>
              </Button>
            )}

            <div className="flex gap-2 pt-1">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={handleKeep}
                data-testid="button-keep-date"
              >
                <CalendarCheck className="h-4 w-4 mr-1.5" />
                Keep Original Date
              </Button>
              <Button
                variant="ghost"
                onClick={handleCancel}
                data-testid="button-cancel-date"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  return { checkDate, checking, dialog };
}
