import type { IStorage } from "./storage";
import { format, setHours, setMinutes, setSeconds } from "date-fns";

export async function generateDailyTasks(storage: IStorage): Promise<void> {
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");

  const isSchool = await storage.isSchoolDay(todayStr);
  if (!isSchool) {
    console.log(`[TaskGenerator] ${todayStr} is not a school day. Skipping task generation.`);
    return;
  }

  console.log(`[TaskGenerator] Generating daily tasks for ${todayStr}...`);

  let cicoCount = 0;
  let selCount = 0;
  let pbisCount = 0;

  const cicoDeadline = setSeconds(setMinutes(setHours(today, 15), 30), 0);
  const selDeadline = setSeconds(setMinutes(setHours(today, 14), 0), 0);
  const pbisDeadline = setSeconds(setMinutes(setHours(today, 16), 0), 0);

  const activePlans = await storage.getCicoPlans({ status: "active" });
  for (const plan of activePlans) {
    const existingTasks = await storage.getTasks({
      assignedTo: plan.mentorId,
      taskType: "cico_checkin",
    });
    const alreadyExists = existingTasks.some((t) => {
      if (!t.dueDate) return false;
      return format(new Date(t.dueDate), "yyyy-MM-dd") === todayStr && t.studentId === plan.studentId;
    });
    if (alreadyExists) continue;

    await storage.createTask({
      taskType: "cico_checkin",
      title: `CICO Check-In: ${plan.student.firstName} ${plan.student.lastName}`,
      assignedTo: plan.mentorId,
      studentId: plan.studentId,
      sourceId: plan.id,
      dueDate: cicoDeadline,
      createdBy: "system",
    });
    cicoCount++;
  }

  const allProfiles = await storage.getAllProfiles();
  const teachers = allProfiles.filter((p) => p.role === "teacher");

  for (const profile of teachers) {
    const existingSelTasks = await storage.getTasks({
      assignedTo: profile.userId,
      taskType: "sel_link_share",
    });
    const selExists = existingSelTasks.some((t) => {
      if (!t.dueDate) return false;
      return format(new Date(t.dueDate), "yyyy-MM-dd") === todayStr;
    });
    if (selExists) continue;

    await storage.createTask({
      taskType: "sel_link_share",
      title: "Share SEL Check-In Link with Students",
      description: "Share the SEL check-in form link with your students for today's wellness check-in.",
      assignedTo: profile.userId,
      dueDate: selDeadline,
      createdBy: "system",
    });
    selCount++;
  }

  const isFriday = today.getDay() === 5;
  if (isFriday) {
    for (const profile of teachers) {
      const existingPbisTasks = await storage.getTasks({
        assignedTo: profile.userId,
        taskType: "pbis_points",
      });
      const pbisExists = existingPbisTasks.some((t) => {
        if (!t.dueDate) return false;
        return format(new Date(t.dueDate), "yyyy-MM-dd") === todayStr;
      });
      if (pbisExists) continue;

      await storage.createTask({
        taskType: "pbis_points",
        title: "Weekly PBIS Points Review",
        description: "Review and award positive behavior points for the week.",
        assignedTo: profile.userId,
        dueDate: pbisDeadline,
        createdBy: "system",
      });
      pbisCount++;
    }
  }

  console.log(
    `[TaskGenerator] Task generation complete. CICO: ${cicoCount}, SEL: ${selCount}, PBIS: ${pbisCount}`
  );
}
