import type { IStorage } from "./storage";
import { format } from "date-fns";
import { generateDailyTasks } from "./taskGenerator";
import { processEmailReminders } from "./emailReminder";

interface LastRunTracker {
  taskGeneration: string | null;
  morningReminders: string | null;
  afternoonDigest: string | null;
}

export function startScheduler(storage: IStorage): void {
  const lastRun: LastRunTracker = {
    taskGeneration: null,
    morningReminders: null,
    afternoonDigest: null,
  };

  console.log("[Scheduler] Starting scheduler. Checking every 60 seconds.");

  const intervalId = setInterval(async () => {
    const now = new Date();
    const todayStr = format(now, "yyyy-MM-dd");
    const hour = now.getHours();
    const minute = now.getMinutes();

    try {
      if (hour === 6 && minute === 0 && lastRun.taskGeneration !== todayStr) {
        console.log(`[Scheduler] Running daily task generation at ${format(now, "HH:mm:ss")}...`);
        await generateDailyTasks(storage);
        lastRun.taskGeneration = todayStr;
        console.log("[Scheduler] Daily task generation completed.");
      }

      if (hour === 7 && minute === 0 && lastRun.morningReminders !== todayStr) {
        console.log(`[Scheduler] Running morning email reminders at ${format(now, "HH:mm:ss")}...`);
        await processEmailReminders(storage);
        lastRun.morningReminders = todayStr;
        console.log("[Scheduler] Morning email reminders completed.");
      }

      if (hour === 16 && minute === 0 && lastRun.afternoonDigest !== todayStr) {
        console.log(`[Scheduler] Running afternoon overdue digest at ${format(now, "HH:mm:ss")}...`);
        await processEmailReminders(storage);
        lastRun.afternoonDigest = todayStr;
        console.log("[Scheduler] Afternoon overdue digest completed.");
      }
    } catch (error) {
      console.error("[Scheduler] Error during scheduled job:", error);
    }
  }, 60_000);

  console.log("[Scheduler] Scheduler started successfully.");
}
