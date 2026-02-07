import type { IStorage } from "./storage";
import { format } from "date-fns";

export interface EmailProvider {
  sendEmail(to: string, subject: string, body: string): Promise<boolean>;
}

export class ConsoleEmailProvider implements EmailProvider {
  async sendEmail(to: string, subject: string, body: string): Promise<boolean> {
    console.log(`[EMAIL] To: ${to}, Subject: ${subject}, Body: ${body}`);
    return true;
  }
}

export async function processEmailReminders(
  storage: IStorage,
  provider?: EmailProvider
): Promise<void> {
  const emailProvider = provider || new ConsoleEmailProvider();
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");

  console.log(`[EmailReminder] Processing email reminders for ${todayStr}...`);

  const tomorrowTasks = await storage.getTasksDueSoon(1);
  const openTomorrowTasks = tomorrowTasks.filter(
    (t) => t.status === "open" || t.status === "in_progress"
  );

  let dayBeforeCount = 0;
  for (const task of openTomorrowTasks) {
    if (!task.assignee) continue;
    const recipientEmail = task.assignee.email || `${task.assignedTo}@school.local`;
    const recipientName = [task.assignee.firstName, task.assignee.lastName].filter(Boolean).join(" ") || task.assignedTo;

    await emailProvider.sendEmail(
      recipientEmail,
      `Reminder: "${task.title}" is due tomorrow`,
      `Hello ${recipientName}, this is a reminder that your task "${task.title}" is due tomorrow. Please complete it before the deadline.`
    );
    dayBeforeCount++;
    console.log(`[EmailReminder] Day-before reminder sent for task #${task.id} to ${recipientEmail}`);
  }

  const todayTasks = await storage.getTasksDueSoon(0);
  const openTodayTasks = todayTasks.filter(
    (t) => t.status === "open" || t.status === "in_progress"
  );

  let dayOfCount = 0;
  for (const task of openTodayTasks) {
    if (!task.assignee) continue;
    const recipientEmail = task.assignee.email || `${task.assignedTo}@school.local`;
    const recipientName = [task.assignee.firstName, task.assignee.lastName].filter(Boolean).join(" ") || task.assignedTo;

    await emailProvider.sendEmail(
      recipientEmail,
      `Due Today: "${task.title}"`,
      `Hello ${recipientName}, your task "${task.title}" is due today. Please make sure to complete it.`
    );
    dayOfCount++;
    console.log(`[EmailReminder] Day-of reminder sent for task #${task.id} to ${recipientEmail}`);
  }

  const overdueTasks = await storage.getOverdueTasks();
  const allProfiles = await storage.getAllProfiles();
  const managers = allProfiles.filter(
    (p) => p.role === "site_leader" || p.role === "district_admin"
  );

  let digestCount = 0;
  for (const manager of managers) {
    const managerOverdue = manager.site
      ? overdueTasks.filter((t) => {
          const assigneeProfile = allProfiles.find((p) => p.userId === t.assignedTo);
          return assigneeProfile?.site === manager.site;
        })
      : overdueTasks;

    if (managerOverdue.length === 0) continue;

    const recipientEmail = manager.user?.email || `${manager.userId}@school.local`;
    const recipientName = [manager.user?.firstName, manager.user?.lastName].filter(Boolean).join(" ") || manager.userId;

    const taskSummary = managerOverdue
      .map((t) => `  - ${t.title} (assigned to: ${t.assignee?.firstName || "unknown"} ${t.assignee?.lastName || ""}, due: ${t.dueDate ? format(new Date(t.dueDate), "MM/dd/yyyy") : "N/A"})`)
      .join("\n");

    await emailProvider.sendEmail(
      recipientEmail,
      `Overdue Tasks Digest: ${managerOverdue.length} task(s) require attention`,
      `Hello ${recipientName},\n\nThe following ${managerOverdue.length} task(s) are overdue at your site:\n\n${taskSummary}\n\nPlease follow up with the assigned staff.`
    );
    digestCount++;
    console.log(`[EmailReminder] Overdue digest sent to ${recipientEmail} with ${managerOverdue.length} task(s)`);
  }

  console.log(
    `[EmailReminder] Reminder processing complete. Day-before: ${dayBeforeCount}, Day-of: ${dayOfCount}, Manager digests: ${digestCount}`
  );
}
