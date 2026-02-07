
import { db } from "./db";
import { 
  users, profiles, students, incidents, interventions, aeriesConfig, positiveBehaviors,
  cicoPlans, cicoDailyReports,
  hallPasses, noContactPairs, noContactAlerts, rewardsCatalog, rewardsRedemptions,
  selCheckins, selFollowUpTasks, attendanceRecords, announcements, events, eventCheckins, moduleConfig,
  schoolCalendar, tasks, taskNotes, emailReminderLog,
  rolePermissions, taskDueDateChanges, calendarUploads,
  getCalpadsFederalRaceCategory,
  type User, type UpsertUser, type Profile, type InsertProfile,
  type Student, type InsertStudent, type Incident, type InsertIncident,
  type Intervention, type InsertIntervention,
  type AeriesConfig, type InsertAeriesConfig,
  type PositiveBehavior, type InsertPositiveBehavior,
  type CicoPlan, type InsertCicoPlan,
  type CicoDailyReport, type InsertCicoDailyReport,
  type HallPass, type InsertHallPass,
  type NoContactPair, type InsertNoContactPair, type NoContactAlert,
  type RewardItem, type InsertRewardItem,
  type RewardsRedemption, type InsertRewardsRedemption,
  type SelCheckin, type InsertSelCheckin,
  type SelFollowUpTask, type InsertSelFollowUpTask,
  type SchoolCalendarDay, type InsertSchoolCalendarDay,
  type Task, type InsertTask, type TaskWithDetails, type TaskNote, type InsertTaskNote, type TaskNoteWithAuthor,
  type AttendanceRecord, type InsertAttendanceRecord,
  type Announcement, type InsertAnnouncement,
  type Event, type InsertEvent,
  type EventCheckin, type InsertEventCheckin,
  type ModuleConfig, type InsertModuleConfig,
  type RolePermission, type InsertRolePermission,
  type TaskDueDateChange, type InsertTaskDueDateChange, type TaskDueDateChangeWithUser,
  type CalendarUpload, type InsertCalendarUpload,
  devices, aupDocuments, aupSignatures, insurancePlans,
  type Device, type InsertDevice, type DeviceWithAssignee,
  type AupDocument, type InsertAupDocument, type AupDocumentWithSignatureCount,
  type AupSignature, type InsertAupSignature, type AupSignatureWithDetails,
  type InsurancePlan, type InsertInsurancePlan, type InsurancePlanWithStudent
} from "@shared/schema";
import { inArray } from "drizzle-orm";
import { eq, desc, and, or, count, sql, gte, lte, lt, gt, sum } from "drizzle-orm";
import { IAuthStorage } from "./replit_integrations/auth/storage";

export interface OdrFilters {
  dateFrom?: string;
  dateTo?: string;
  grade?: number;
  location?: string;
  type?: string;
  motivation?: string;
  timeOfDay?: string;
}

export interface OdrAnalyticsResult {
  byBehavior: { type: string; count: number }[];
  byLocation: { location: string; count: number }[];
  byTimeOfDay: { timeOfDay: string; count: number }[];
  byDayOfWeek: { dayOfWeek: number; dayName: string; count: number }[];
  byMotivation: { motivation: string; count: number }[];
  byMonth: { month: string; count: number }[];
  topStudents: { studentId: number; firstName: string; lastName: string; grade: number; count: number }[];
  totalReferrals: number;
  avgPerSchoolDay: number;
}

export interface EquityReportResult {
  byEthnicity: { ethnicity: string; referralCount: number; studentCount: number; rate: number }[];
  byGender: { gender: string; referralCount: number; studentCount: number; rate: number }[];
  byIep: { iepStatus: boolean; referralCount: number; studentCount: number; rate: number }[];
  byGrade: { grade: number; referralCount: number; studentCount: number; rate: number }[];
}

export interface IStorage extends IAuthStorage {
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  upsertProfile(profile: InsertProfile): Promise<Profile>;
  
  // Students
  getStudents(): Promise<Student[]>;
  getStudent(id: number): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  
  // Incidents
  getIncidents(filters?: { studentId?: number; reporterId?: string }): Promise<(Incident & { student: Student })[]>;
  getIncident(id: number): Promise<Incident | undefined>;
  createIncident(incident: InsertIncident & { reporterId: string }): Promise<Incident>;
  
  // Incident Consequence Updates
  updateIncidentConsequence(id: number, updates: Partial<{
    consequenceStatus: string;
    consequenceNotes: string;
    adminAction: string;
    followUpDate: Date;
    resolvedAt: Date;
    resolvedBy: string;
    teacherNotified: boolean;
  }>): Promise<any>;

  // Interventions
  getInterventions(filters?: { studentId?: number; incidentId?: number }): Promise<(Intervention & { student: Student })[]>;
  createIntervention(intervention: InsertIntervention & { staffId: string }): Promise<Intervention>;

  // Analytics
  getAnalytics(): Promise<any>;
  getOdrAnalytics(filters?: OdrFilters): Promise<OdrAnalyticsResult>;
  getEquityReport(filters?: OdrFilters): Promise<EquityReportResult>;
  getHeatmapData(filters?: OdrFilters): Promise<{ location: string; timeOfDay: string; count: number }[]>;

  // Positive Behaviors
  getPositiveBehaviors(filters?: { studentId?: number }): Promise<(PositiveBehavior & { student: Student })[]>;
  createPositiveBehavior(pb: InsertPositiveBehavior & { awardedBy: string }): Promise<PositiveBehavior>;
  getPositiveBehaviorLeaderboard(): Promise<{ studentId: number; firstName: string; lastName: string; grade: number; totalPoints: number }[]>;

  // CICO (Check-In/Check-Out)
  getCicoPlans(filters?: { studentId?: number; status?: string }): Promise<(CicoPlan & { student: Student })[]>;
  getCicoPlan(id: number): Promise<(CicoPlan & { student: Student }) | undefined>;
  createCicoPlan(plan: InsertCicoPlan & { mentorId: string }): Promise<CicoPlan>;
  updateCicoPlan(id: number, updates: Partial<CicoPlan>): Promise<CicoPlan>;
  getCicoDailyReports(planId: number): Promise<CicoDailyReport[]>;
  createCicoDailyReport(report: InsertCicoDailyReport): Promise<CicoDailyReport>;
  updateCicoDailyReport(id: number, updates: Partial<CicoDailyReport>): Promise<CicoDailyReport>;

  // At-Risk Alerts
  getAtRiskStudents(): Promise<{
    studentId: number;
    firstName: string;
    lastName: string;
    grade: number;
    totalReferrals: number;
    majorReferrals: number;
    last30Days: number;
    last7Days: number;
    riskLevel: 'high' | 'moderate' | 'watch';
    triggers: string[];
    hasCicoPlan: boolean;
    hasIntervention: boolean;
  }[]>;

  // Aeries Config
  getAeriesConfig(): Promise<AeriesConfig | undefined>;
  upsertAeriesConfig(config: InsertAeriesConfig): Promise<AeriesConfig>;
  updateStudentAeriesId(id: number, aeriesId: string): Promise<void>;
  updateIncidentAeriesId(id: number, aeriesIncidentId: number): Promise<void>;

  // Hall Passes
  getHallPasses(filters?: { studentId?: number; status?: string; issuedBy?: string }): Promise<(HallPass & { student: Student })[]>;
  getActiveHallPasses(): Promise<(HallPass & { student: Student })[]>;
  createHallPass(pass: InsertHallPass & { issuedBy: string }): Promise<HallPass>;
  returnHallPass(id: number): Promise<HallPass>;
  denyHallPass(pass: InsertHallPass & { issuedBy: string; denialReason: string }): Promise<HallPass>;

  // No-Contact Pairs
  getNoContactPairs(): Promise<(NoContactPair & { student1: Student; student2: Student })[]>;
  createNoContactPair(pair: InsertNoContactPair & { createdBy: string }): Promise<NoContactPair>;
  deactivateNoContactPair(id: number): Promise<NoContactPair>;
  checkNoContactConflict(studentId: number): Promise<{ hasConflict: boolean; conflictStudentId?: number; conflictStudentName?: string; pairId?: number }>;

  // No-Contact Alerts
  getNoContactAlerts(filters?: { acknowledged?: boolean }): Promise<NoContactAlert[]>;
  createNoContactAlert(alert: { noContactPairId: number; hallPassId?: number; triggerStudentId: number; conflictStudentId: number }): Promise<NoContactAlert>;
  acknowledgeNoContactAlert(id: number, userId: string): Promise<NoContactAlert>;

  // Rewards Catalog
  getRewardsCatalog(): Promise<RewardItem[]>;
  createRewardItem(item: InsertRewardItem & { createdBy: string }): Promise<RewardItem>;
  updateRewardItem(id: number, updates: Partial<RewardItem>): Promise<RewardItem>;

  // Rewards Redemptions
  getRewardsRedemptions(filters?: { studentId?: number }): Promise<(RewardsRedemption & { student: Student; reward: RewardItem })[]>;
  createRewardsRedemption(redemption: InsertRewardsRedemption & { redeemedBy: string }): Promise<RewardsRedemption>;
  getStudentPointBalance(studentId: number): Promise<number>;

  // SEL Check-Ins
  getSelCheckins(filters?: { studentId?: number; needsFollowUp?: boolean }): Promise<(SelCheckin & { student: Student })[]>;
  getStudentByStudentId(studentId: string): Promise<Student | undefined>;
  createSelCheckin(checkin: InsertSelCheckin): Promise<SelCheckin>;
  updateSelCheckin(id: number, updates: Partial<SelCheckin>): Promise<SelCheckin>;

  // SEL Follow-Up Tasks
  getSelFollowUpTasks(filters?: { assignedTo?: string; status?: string }): Promise<(SelFollowUpTask & { student: Student })[]>;
  createSelFollowUpTask(task: InsertSelFollowUpTask): Promise<SelFollowUpTask>;
  updateSelFollowUpTask(id: number, updates: Partial<SelFollowUpTask>): Promise<SelFollowUpTask>;

  // Attendance
  getAttendanceRecords(filters?: { studentId?: number; date?: string; status?: string }): Promise<(AttendanceRecord & { student: Student })[]>;
  createAttendanceRecord(record: InsertAttendanceRecord & { recordedBy: string }): Promise<AttendanceRecord>;
  getAttendanceSummary(): Promise<{ date: string; present: number; absent: number; tardy: number }[]>;

  // Announcements
  getAnnouncements(filters?: { isActive?: boolean }): Promise<Announcement[]>;
  createAnnouncement(announcement: InsertAnnouncement & { authorId: string }): Promise<Announcement>;
  updateAnnouncement(id: number, updates: Partial<Announcement>): Promise<Announcement>;

  // Events
  getEvents(): Promise<Event[]>;
  createEvent(event: InsertEvent & { createdBy: string }): Promise<Event>;

  // Event Check-Ins
  getEventCheckins(eventId: number): Promise<(EventCheckin & { student: Student })[]>;
  createEventCheckin(checkin: InsertEventCheckin & { checkedInBy: string }): Promise<EventCheckin>;

  // Staff / Profiles Management
  getAllProfiles(): Promise<(Profile & { user: User })[]>;
  updateProfileRole(userId: string, role: string): Promise<Profile>;

  // Module Config
  getModuleConfigs(): Promise<ModuleConfig[]>;
  upsertModuleConfig(config: InsertModuleConfig): Promise<ModuleConfig>;

  // Academic Calendar
  getSchoolCalendar(filters?: { month?: string; year?: string; site?: string; fromDate?: string; toDate?: string }): Promise<SchoolCalendarDay[]>;
  getSchoolCalendarDay(date: string): Promise<SchoolCalendarDay | undefined>;
  upsertSchoolCalendarDay(day: InsertSchoolCalendarDay): Promise<SchoolCalendarDay>;
  bulkUpsertSchoolCalendarDays(days: InsertSchoolCalendarDay[]): Promise<SchoolCalendarDay[]>;
  isSchoolDay(date: string): Promise<boolean>;
  findNearestWorkDay(date: string, direction: 'before' | 'after'): Promise<{ date: string; dayType: string } | null>;

  // Universal Tasks
  getTasks(filters?: { assignedTo?: string; status?: string; taskType?: string; studentId?: number }): Promise<TaskWithDetails[]>;
  getTasksBySite(site: string, filters?: { status?: string }): Promise<TaskWithDetails[]>;
  getTask(id: number): Promise<TaskWithDetails | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, updates: Partial<Task>): Promise<Task>;
  getOverdueTasks(): Promise<TaskWithDetails[]>;
  getTasksDueSoon(daysBefore: number): Promise<TaskWithDetails[]>;
  getProfilesBySite(site: string): Promise<(Profile & { user: User })[]>;

  // Task Notes
  getTaskNotes(taskId: number): Promise<TaskNoteWithAuthor[]>;
  createTaskNote(note: InsertTaskNote): Promise<TaskNote>;

  // Staff directory for reassignment
  getAllStaff(): Promise<{ userId: string; firstName: string | null; lastName: string | null; role: string; site: string | null }[]>;

  // Email Reminder Log
  hasReminderBeenSent(taskId: number, reminderType: string): Promise<boolean>;
  logReminderSent(taskId: number, reminderType: string, sentTo: string): Promise<void>;

  // Role Permissions
  getRolePermissions(): Promise<RolePermission[]>;
  upsertRolePermission(perm: { feature: string; role: string; allowed: boolean; updatedBy?: string }): Promise<RolePermission>;
  seedDefaultPermissions(): Promise<void>;

  // Task Due Date Changes (audit log)
  getTaskDueDateChanges(taskId: number): Promise<TaskDueDateChangeWithUser[]>;
  createTaskDueDateChange(change: InsertTaskDueDateChange): Promise<TaskDueDateChange>;

  // Calendar Uploads
  getCalendarUploads(academicYear?: number): Promise<CalendarUpload[]>;
  createCalendarUpload(upload: InsertCalendarUpload): Promise<CalendarUpload>;
  getCalendarUpload(id: number): Promise<CalendarUpload | undefined>;

  // Devices
  getDevices(site?: string): Promise<DeviceWithAssignee[]>;
  getDevice(id: number): Promise<Device | undefined>;
  getDevicesByUser(userId: string): Promise<Device[]>;
  getDevicesByStudent(studentId: number): Promise<Device[]>;
  createDevice(device: InsertDevice): Promise<Device>;
  updateDevice(id: number, updates: Partial<Device>): Promise<Device>;

  // AUP Documents
  getAupDocuments(academicYear?: number, aupType?: string): Promise<AupDocumentWithSignatureCount[]>;
  getAupDocument(id: number): Promise<AupDocument | undefined>;
  createAupDocument(doc: InsertAupDocument): Promise<AupDocument>;
  deleteAupDocument(id: number): Promise<void>;

  // AUP Signatures
  getAupSignaturesByUser(userId: string): Promise<AupSignatureWithDetails[]>;
  getAupSignaturesByStudent(studentId: number): Promise<AupSignatureWithDetails[]>;
  getAupSignaturesByDocument(documentId: number): Promise<AupSignatureWithDetails[]>;
  createAupSignature(sig: InsertAupSignature): Promise<AupSignature>;
  getAupSignatureStatus(userId?: string, studentId?: number, academicYear?: number): Promise<AupSignature | undefined>;

  // Insurance Plans
  getInsurancePlans(academicYear?: number): Promise<InsurancePlanWithStudent[]>;
  getInsurancePlansByStudent(studentId: number): Promise<InsurancePlan[]>;
  createInsurancePlan(plan: InsertInsurancePlan): Promise<InsurancePlan>;
  updateInsurancePlan(id: number, updates: Partial<InsurancePlan>): Promise<InsurancePlan>;
}

export class DatabaseStorage implements IStorage {
  // Auth methods (re-implementing or delegating if needed, but here we implement IAuthStorage interface)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: { ...userData, updatedAt: new Date() },
      })
      .returning();
    return user;
  }

  // Profiles
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async upsertProfile(profileData: InsertProfile): Promise<Profile> {
    const [profile] = await db
      .insert(profiles)
      .values(profileData)
      .onConflictDoUpdate({
        target: profiles.userId,
        set: profileData,
      })
      .returning();
    return profile;
  }

  // Students
  async getStudents(): Promise<Student[]> {
    return await db.select().from(students).orderBy(students.lastName);
  }

  async getStudent(id: number): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
  }

  async createStudent(student: InsertStudent): Promise<Student> {
    const [newStudent] = await db.insert(students).values(student).returning();
    return newStudent;
  }

  // Incidents
  async getIncidents(filters?: { studentId?: number; reporterId?: string }): Promise<(Incident & { student: Student })[]> {
    const conditions = [];
    if (filters?.studentId) conditions.push(eq(incidents.studentId, filters.studentId));
    if (filters?.reporterId) conditions.push(eq(incidents.reporterId, filters.reporterId));

    const query = db.select({
      id: incidents.id,
      studentId: incidents.studentId,
      reporterId: incidents.reporterId,
      type: incidents.type,
      referralLevel: incidents.referralLevel,
      description: incidents.description,
      location: incidents.location,
      motivation: incidents.motivation,
      adminAction: incidents.adminAction,
      othersInvolved: incidents.othersInvolved,
      timeOfDay: incidents.timeOfDay,
      preReferralActions: incidents.preReferralActions,
      consequenceStatus: incidents.consequenceStatus,
      consequenceNotes: incidents.consequenceNotes,
      followUpDate: incidents.followUpDate,
      resolvedAt: incidents.resolvedAt,
      resolvedBy: incidents.resolvedBy,
      teacherNotified: incidents.teacherNotified,
      aeriesIncidentId: incidents.aeriesIncidentId,
      occurredAt: incidents.occurredAt,
      createdAt: incidents.createdAt,
      student: students
    })
    .from(incidents)
    .innerJoin(students, eq(incidents.studentId, students.id))
    .orderBy(desc(incidents.occurredAt));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async getIncident(id: number): Promise<Incident | undefined> {
    const [incident] = await db.select().from(incidents).where(eq(incidents.id, id));
    return incident;
  }

  async createIncident(incident: InsertIncident & { reporterId: string }): Promise<Incident> {
    const [newIncident] = await db.insert(incidents).values(incident).returning();
    return newIncident;
  }

  async updateIncidentConsequence(id: number, updates: any) {
    const [updated] = await db.update(incidents).set(updates).where(eq(incidents.id, id)).returning();
    return updated;
  }

  // Interventions
  async getInterventions(filters?: { studentId?: number; incidentId?: number }): Promise<(Intervention & { student: Student })[]> {
    const query = db.select({
      id: interventions.id,
      incidentId: interventions.incidentId,
      studentId: interventions.studentId,
      staffId: interventions.staffId,
      type: interventions.type,
      description: interventions.description,
      aeriesDispositionCode: interventions.aeriesDispositionCode,
      occurredAt: interventions.occurredAt,
      createdAt: interventions.createdAt,
      student: students
    })
    .from(interventions)
    .innerJoin(students, eq(interventions.studentId, students.id))
    .orderBy(desc(interventions.occurredAt));

    const conditions = [];
    if (filters?.studentId) conditions.push(eq(interventions.studentId, filters.studentId));
    if (filters?.incidentId) conditions.push(eq(interventions.incidentId, filters.incidentId));
    
    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async createIntervention(intervention: InsertIntervention & { staffId: string }): Promise<Intervention> {
    const [newIntervention] = await db.insert(interventions).values(intervention).returning();
    return newIntervention;
  }

  // Analytics
  async getAnalytics(): Promise<any> {
    const incidentsByType = await db
      .select({ type: incidents.type, count: count() })
      .from(incidents)
      .groupBy(incidents.type);

    const incidentsByGrade = await db
      .select({ grade: students.grade, count: count() })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .groupBy(students.grade);

    return {
      incidentsByType: incidentsByType.map(i => ({ type: i.type, count: Number(i.count) })),
      incidentsByGrade: incidentsByGrade.map(i => ({ grade: i.grade, count: Number(i.count) })),
      recentActivity: [] // Placeholder
    };
  }

  // ODR Analytics
  async getOdrAnalytics(filters?: OdrFilters): Promise<OdrAnalyticsResult> {
    const conditions = [];
    if (filters?.dateFrom) conditions.push(gte(incidents.occurredAt, new Date(filters.dateFrom)));
    if (filters?.dateTo) conditions.push(lte(incidents.occurredAt, new Date(filters.dateTo)));
    if (filters?.type) conditions.push(eq(incidents.type, filters.type as any));
    if (filters?.location) conditions.push(eq(incidents.location, filters.location as any));
    if (filters?.motivation) conditions.push(eq(incidents.motivation, filters.motivation as any));
    if (filters?.grade) conditions.push(eq(students.grade, filters.grade));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const byBehavior = await db
      .select({ type: incidents.type, count: count() })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(incidents.type);

    const byLocation = await db
      .select({ location: incidents.location, count: count() })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(incidents.location);

    const byTimeOfDay = await db
      .select({ timeOfDay: incidents.timeOfDay, count: count() })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(incidents.timeOfDay);

    const byDayOfWeek = await db
      .select({
        dayOfWeek: sql<number>`extract(dow from ${incidents.occurredAt})`.as('day_of_week'),
        count: count()
      })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(sql`extract(dow from ${incidents.occurredAt})`);

    const byMotivation = await db
      .select({ motivation: incidents.motivation, count: count() })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(incidents.motivation);

    const byMonth = await db
      .select({
        month: sql<string>`to_char(${incidents.occurredAt}, 'YYYY-MM')`.as('month'),
        count: count()
      })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(sql`to_char(${incidents.occurredAt}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${incidents.occurredAt}, 'YYYY-MM')`);

    const topStudents = await db
      .select({
        studentId: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        grade: students.grade,
        count: count()
      })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(students.id, students.firstName, students.lastName, students.grade)
      .orderBy(desc(count()))
      .limit(10);

    const totalResult = await db
      .select({ count: count() })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause);

    const totalReferrals = Number(totalResult[0]?.count || 0);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    return {
      byBehavior: byBehavior.map(r => ({ type: r.type, count: Number(r.count) })),
      byLocation: byLocation.filter(r => r.location).map(r => ({ location: r.location!, count: Number(r.count) })),
      byTimeOfDay: byTimeOfDay.filter(r => r.timeOfDay).map(r => ({ timeOfDay: r.timeOfDay!, count: Number(r.count) })),
      byDayOfWeek: byDayOfWeek.map(r => ({
        dayOfWeek: Number(r.dayOfWeek),
        dayName: dayNames[Number(r.dayOfWeek)] || 'Unknown',
        count: Number(r.count)
      })),
      byMotivation: byMotivation.filter(r => r.motivation).map(r => ({ motivation: r.motivation!, count: Number(r.count) })),
      byMonth: byMonth.filter(r => r.month).map(r => ({ month: r.month!, count: Number(r.count) })),
      topStudents: topStudents.map(r => ({
        studentId: r.studentId,
        firstName: r.firstName,
        lastName: r.lastName,
        grade: r.grade,
        count: Number(r.count)
      })),
      totalReferrals,
      avgPerSchoolDay: totalReferrals > 0 ? Math.round((totalReferrals / Math.max(1, byDayOfWeek.filter(d => Number(d.dayOfWeek) >= 1 && Number(d.dayOfWeek) <= 5).length || 1)) * 10) / 10 : 0,
    };
  }

  async getEquityReport(filters?: OdrFilters): Promise<EquityReportResult> {
    const conditions = [];
    if (filters?.dateFrom) conditions.push(gte(incidents.occurredAt, new Date(filters.dateFrom)));
    if (filters?.dateTo) conditions.push(lte(incidents.occurredAt, new Date(filters.dateTo)));
    if (filters?.type) conditions.push(eq(incidents.type, filters.type as any));
    if (filters?.location) conditions.push(eq(incidents.location, filters.location as any));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const allStudents = await db.select({
      id: students.id,
      gender: students.gender,
      grade: students.grade,
      iepStatus: students.iepStatus,
      hispanicLatino: students.hispanicLatino,
      hispanicMissing: students.hispanicMissing,
      raceCodes: students.raceCodes,
      raceMissing: students.raceMissing,
    }).from(students);

    const incidentRows = await db.select({
      studentId: incidents.studentId,
    }).from(incidents).where(whereClause);

    const studentRaceCategory = new Map<number, string>();
    for (const s of allStudents) {
      studentRaceCategory.set(s.id, getCalpadsFederalRaceCategory(
        s.hispanicLatino ?? false,
        s.raceCodes ?? null,
        s.raceMissing ?? false,
        s.hispanicMissing ?? false
      ));
    }

    const ethnicityCategories = new Map<string, { referralCount: number; studentCount: number }>();
    for (const s of allStudents) {
      const cat = studentRaceCategory.get(s.id) || 'Decline to State';
      const prev = ethnicityCategories.get(cat) || { referralCount: 0, studentCount: 0 };
      prev.studentCount++;
      ethnicityCategories.set(cat, prev);
    }
    for (const inc of incidentRows) {
      const cat = studentRaceCategory.get(inc.studentId) || 'Decline to State';
      const prev = ethnicityCategories.get(cat) || { referralCount: 0, studentCount: 0 };
      prev.referralCount++;
      ethnicityCategories.set(cat, prev);
    }
    const byEthnicity = Array.from(ethnicityCategories.entries()).map(([ethnicity, data]) => ({
      ethnicity,
      referralCount: data.referralCount,
      studentCount: data.studentCount,
      rate: data.studentCount > 0 ? Math.round((data.referralCount / data.studentCount) * 100) / 100 : 0,
    }));

    const genderCategories = new Map<string, { referralCount: number; studentCount: number }>();
    for (const s of allStudents) {
      const g = s.gender || 'not_specified';
      const prev = genderCategories.get(g) || { referralCount: 0, studentCount: 0 };
      prev.studentCount++;
      genderCategories.set(g, prev);
    }
    for (const inc of incidentRows) {
      const s = allStudents.find(st => st.id === inc.studentId);
      const g = s?.gender || 'not_specified';
      const prev = genderCategories.get(g) || { referralCount: 0, studentCount: 0 };
      prev.referralCount++;
      genderCategories.set(g, prev);
    }
    const byGender = Array.from(genderCategories.entries()).map(([gender, data]) => ({
      gender,
      referralCount: data.referralCount,
      studentCount: data.studentCount,
      rate: data.studentCount > 0 ? Math.round((data.referralCount / data.studentCount) * 100) / 100 : 0,
    }));

    const iepCategories = new Map<string, { referralCount: number; studentCount: number }>();
    for (const s of allStudents) {
      const iep = String(s.iepStatus ?? false);
      const prev = iepCategories.get(iep) || { referralCount: 0, studentCount: 0 };
      prev.studentCount++;
      iepCategories.set(iep, prev);
    }
    for (const inc of incidentRows) {
      const s = allStudents.find(st => st.id === inc.studentId);
      const iep = String(s?.iepStatus ?? false);
      const prev = iepCategories.get(iep) || { referralCount: 0, studentCount: 0 };
      prev.referralCount++;
      iepCategories.set(iep, prev);
    }
    const byIep = Array.from(iepCategories.entries()).map(([iepStatus, data]) => ({
      iepStatus: iepStatus === 'true',
      referralCount: data.referralCount,
      studentCount: data.studentCount,
      rate: data.studentCount > 0 ? Math.round((data.referralCount / data.studentCount) * 100) / 100 : 0,
    }));

    const gradeCategories = new Map<number, { referralCount: number; studentCount: number }>();
    for (const s of allStudents) {
      const prev = gradeCategories.get(s.grade) || { referralCount: 0, studentCount: 0 };
      prev.studentCount++;
      gradeCategories.set(s.grade, prev);
    }
    for (const inc of incidentRows) {
      const s = allStudents.find(st => st.id === inc.studentId);
      if (!s) continue;
      const prev = gradeCategories.get(s.grade) || { referralCount: 0, studentCount: 0 };
      prev.referralCount++;
      gradeCategories.set(s.grade, prev);
    }
    const byGrade = Array.from(gradeCategories.entries()).map(([grade, data]) => ({
      grade,
      referralCount: data.referralCount,
      studentCount: data.studentCount,
      rate: data.studentCount > 0 ? Math.round((data.referralCount / data.studentCount) * 100) / 100 : 0,
    }));

    return {
      byEthnicity,
      byGender,
      byIep,
      byGrade,
    };
  }

  async getHeatmapData(filters?: OdrFilters): Promise<{ location: string; timeOfDay: string; count: number }[]> {
    const conditions = [];
    if (filters?.dateFrom) conditions.push(gte(incidents.occurredAt, new Date(filters.dateFrom)));
    if (filters?.dateTo) conditions.push(lte(incidents.occurredAt, new Date(filters.dateTo)));
    if (filters?.type) conditions.push(eq(incidents.type, filters.type as any));
    if (filters?.grade) conditions.push(eq(students.grade, filters.grade));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const result = await db
      .select({
        location: incidents.location,
        timeOfDay: incidents.timeOfDay,
        count: count()
      })
      .from(incidents)
      .innerJoin(students, eq(incidents.studentId, students.id))
      .where(whereClause)
      .groupBy(incidents.location, incidents.timeOfDay);

    return result.map(r => ({
      location: r.location || 'unknown',
      timeOfDay: r.timeOfDay || 'unknown',
      count: Number(r.count),
    }));
  }

  // Positive Behaviors
  async getPositiveBehaviors(filters?: { studentId?: number }): Promise<(PositiveBehavior & { student: Student })[]> {
    const query = db.select({
      id: positiveBehaviors.id,
      studentId: positiveBehaviors.studentId,
      awardedBy: positiveBehaviors.awardedBy,
      expectation: positiveBehaviors.expectation,
      points: positiveBehaviors.points,
      description: positiveBehaviors.description,
      location: positiveBehaviors.location,
      occurredAt: positiveBehaviors.occurredAt,
      createdAt: positiveBehaviors.createdAt,
      student: students
    })
    .from(positiveBehaviors)
    .innerJoin(students, eq(positiveBehaviors.studentId, students.id))
    .orderBy(desc(positiveBehaviors.occurredAt));

    if (filters?.studentId) {
      // @ts-ignore
      query.where(eq(positiveBehaviors.studentId, filters.studentId));
    }

    return await query;
  }

  async createPositiveBehavior(pb: InsertPositiveBehavior & { awardedBy: string }): Promise<PositiveBehavior> {
    const [newPb] = await db.insert(positiveBehaviors).values(pb).returning();
    return newPb;
  }

  async getPositiveBehaviorLeaderboard(): Promise<{ studentId: number; firstName: string; lastName: string; grade: number; totalPoints: number }[]> {
    const result = await db
      .select({
        studentId: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        grade: students.grade,
        totalPoints: sql<number>`coalesce(sum(${positiveBehaviors.points}), 0)`.as('total_points'),
      })
      .from(positiveBehaviors)
      .innerJoin(students, eq(positiveBehaviors.studentId, students.id))
      .groupBy(students.id, students.firstName, students.lastName, students.grade)
      .orderBy(desc(sql`total_points`))
      .limit(20);

    return result.map(r => ({ ...r, totalPoints: Number(r.totalPoints) }));
  }

  // CICO Plans
  async getCicoPlans(filters?: { studentId?: number; status?: string }): Promise<(CicoPlan & { student: Student })[]> {
    const conditions = [];
    if (filters?.studentId) conditions.push(eq(cicoPlans.studentId, filters.studentId));
    if (filters?.status) conditions.push(eq(cicoPlans.status, filters.status as any));

    const query = db.select({
      id: cicoPlans.id,
      studentId: cicoPlans.studentId,
      mentorId: cicoPlans.mentorId,
      goalPercent: cicoPlans.goalPercent,
      status: cicoPlans.status,
      startDate: cicoPlans.startDate,
      endDate: cicoPlans.endDate,
      notes: cicoPlans.notes,
      createdAt: cicoPlans.createdAt,
      student: students,
    })
    .from(cicoPlans)
    .innerJoin(students, eq(cicoPlans.studentId, students.id))
    .orderBy(desc(cicoPlans.createdAt));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async getCicoPlan(id: number): Promise<(CicoPlan & { student: Student }) | undefined> {
    const [plan] = await db.select({
      id: cicoPlans.id,
      studentId: cicoPlans.studentId,
      mentorId: cicoPlans.mentorId,
      goalPercent: cicoPlans.goalPercent,
      status: cicoPlans.status,
      startDate: cicoPlans.startDate,
      endDate: cicoPlans.endDate,
      notes: cicoPlans.notes,
      createdAt: cicoPlans.createdAt,
      student: students,
    })
    .from(cicoPlans)
    .innerJoin(students, eq(cicoPlans.studentId, students.id))
    .where(eq(cicoPlans.id, id));
    return plan;
  }

  async createCicoPlan(plan: InsertCicoPlan & { mentorId: string }): Promise<CicoPlan> {
    const [newPlan] = await db.insert(cicoPlans).values(plan).returning();
    return newPlan;
  }

  async updateCicoPlan(id: number, updates: Partial<CicoPlan>): Promise<CicoPlan> {
    const [updated] = await db.update(cicoPlans).set(updates).where(eq(cicoPlans.id, id)).returning();
    return updated;
  }

  async getCicoDailyReports(planId: number): Promise<CicoDailyReport[]> {
    return await db.select()
      .from(cicoDailyReports)
      .where(eq(cicoDailyReports.planId, planId))
      .orderBy(desc(cicoDailyReports.reportDate));
  }

  async createCicoDailyReport(report: InsertCicoDailyReport): Promise<CicoDailyReport> {
    const scores = [report.period1Score, report.period2Score, report.period3Score, report.period4Score, report.period5Score, report.period6Score].filter(s => s !== null && s !== undefined) as number[];
    const totalPoints = scores.reduce((a, b) => a + b, 0);
    const maxPoints = scores.length * 3;
    const percentScore = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;

    const plan = await db.select().from(cicoPlans).where(eq(cicoPlans.id, report.planId)).limit(1);
    const goalPercent = plan[0]?.goalPercent || 80;
    const metGoal = percentScore >= goalPercent;

    const [newReport] = await db.insert(cicoDailyReports).values({
      ...report,
      totalPoints,
      maxPoints,
      percentScore,
      metGoal,
    }).returning();
    return newReport;
  }

  async updateCicoDailyReport(id: number, updates: Partial<CicoDailyReport>): Promise<CicoDailyReport> {
    const [updated] = await db.update(cicoDailyReports).set(updates).where(eq(cicoDailyReports.id, id)).returning();
    return updated;
  }

  // At-Risk Alerts
  async getAtRiskStudents() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const allStudentsList = await db.select().from(students);

    const results: {
      studentId: number;
      firstName: string;
      lastName: string;
      grade: number;
      totalReferrals: number;
      majorReferrals: number;
      last30Days: number;
      last7Days: number;
      riskLevel: 'high' | 'moderate' | 'watch';
      triggers: string[];
      hasCicoPlan: boolean;
      hasIntervention: boolean;
    }[] = [];

    for (const student of allStudentsList) {
      const studentIncidents = await db.select().from(incidents).where(eq(incidents.studentId, student.id));

      const totalReferrals = studentIncidents.length;
      if (totalReferrals === 0) continue;

      const majorReferrals = studentIncidents.filter(i => i.referralLevel === 'major').length;
      const last30Days = studentIncidents.filter(i => i.occurredAt && i.occurredAt >= thirtyDaysAgo).length;
      const last7Days = studentIncidents.filter(i => i.occurredAt && i.occurredAt >= sevenDaysAgo).length;

      const triggers: string[] = [];
      let riskLevel: 'high' | 'moderate' | 'watch' | null = null;

      if (majorReferrals >= 5 || last30Days >= 5) {
        riskLevel = 'high';
        if (majorReferrals >= 5) triggers.push(`${majorReferrals} major referrals total`);
        if (last30Days >= 5) triggers.push(`${last30Days} referrals in last 30 days`);
      } else if (majorReferrals >= 3 || last30Days >= 3 || last7Days >= 2) {
        riskLevel = 'moderate';
        if (majorReferrals >= 3) triggers.push(`${majorReferrals} major referrals total`);
        if (last30Days >= 3) triggers.push(`${last30Days} referrals in last 30 days`);
        if (last7Days >= 2) triggers.push(`${last7Days} referrals in last 7 days`);
      } else if (totalReferrals >= 2 || majorReferrals >= 1) {
        riskLevel = 'watch';
        if (totalReferrals >= 2) triggers.push(`${totalReferrals} total referrals`);
        if (majorReferrals >= 1) triggers.push(`${majorReferrals} major referral(s)`);
      }

      if (!riskLevel) continue;

      const activeCico = await db.select().from(cicoPlans).where(
        and(eq(cicoPlans.studentId, student.id), eq(cicoPlans.status, 'active'))
      );
      const studentInterventions = await db.select().from(interventions).where(eq(interventions.studentId, student.id));

      results.push({
        studentId: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        grade: student.grade,
        totalReferrals,
        majorReferrals,
        last30Days,
        last7Days,
        riskLevel,
        triggers,
        hasCicoPlan: activeCico.length > 0,
        hasIntervention: studentInterventions.length > 0,
      });
    }

    results.sort((a, b) => {
      const riskOrder = { high: 0, moderate: 1, watch: 2 };
      if (riskOrder[a.riskLevel] !== riskOrder[b.riskLevel]) return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
      return b.totalReferrals - a.totalReferrals;
    });

    return results;
  }

  // Aeries Config
  async getAeriesConfig(): Promise<AeriesConfig | undefined> {
    const [config] = await db.select().from(aeriesConfig).limit(1);
    return config;
  }

  async upsertAeriesConfig(configData: InsertAeriesConfig): Promise<AeriesConfig> {
    const existing = await this.getAeriesConfig();
    if (existing) {
      const [updated] = await db.update(aeriesConfig)
        .set(configData)
        .where(eq(aeriesConfig.id, existing.id))
        .returning();
      return updated;
    }
    const [inserted] = await db.insert(aeriesConfig).values(configData).returning();
    return inserted;
  }

  async updateStudentAeriesId(id: number, aeriesId: string): Promise<void> {
    await db.update(students).set({ aeriesId }).where(eq(students.id, id));
  }

  async updateIncidentAeriesId(id: number, aeriesIncidentId: number): Promise<void> {
    await db.update(incidents).set({ aeriesIncidentId }).where(eq(incidents.id, id));
  }

  // Hall Passes
  async getHallPasses(filters?: { studentId?: number; status?: string; issuedBy?: string }): Promise<(HallPass & { student: Student })[]> {
    const conditions = [];
    if (filters?.studentId) conditions.push(eq(hallPasses.studentId, filters.studentId));
    if (filters?.status) conditions.push(eq(hallPasses.status, filters.status as any));
    if (filters?.issuedBy) conditions.push(eq(hallPasses.issuedBy, filters.issuedBy));

    const query = db.select({
      id: hallPasses.id,
      studentId: hallPasses.studentId,
      issuedBy: hallPasses.issuedBy,
      destination: hallPasses.destination,
      destinationDetail: hallPasses.destinationDetail,
      status: hallPasses.status,
      departedAt: hallPasses.departedAt,
      expectedReturnMinutes: hallPasses.expectedReturnMinutes,
      returnedAt: hallPasses.returnedAt,
      denialReason: hallPasses.denialReason,
      createdAt: hallPasses.createdAt,
      student: students,
    })
    .from(hallPasses)
    .innerJoin(students, eq(hallPasses.studentId, students.id))
    .orderBy(desc(hallPasses.createdAt));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async getActiveHallPasses(): Promise<(HallPass & { student: Student })[]> {
    return await db.select({
      id: hallPasses.id,
      studentId: hallPasses.studentId,
      issuedBy: hallPasses.issuedBy,
      destination: hallPasses.destination,
      destinationDetail: hallPasses.destinationDetail,
      status: hallPasses.status,
      departedAt: hallPasses.departedAt,
      expectedReturnMinutes: hallPasses.expectedReturnMinutes,
      returnedAt: hallPasses.returnedAt,
      denialReason: hallPasses.denialReason,
      createdAt: hallPasses.createdAt,
      student: students,
    })
    .from(hallPasses)
    .innerJoin(students, eq(hallPasses.studentId, students.id))
    .where(eq(hallPasses.status, 'active'))
    .orderBy(desc(hallPasses.departedAt));
  }

  async createHallPass(pass: InsertHallPass & { issuedBy: string }): Promise<HallPass> {
    const [newPass] = await db.insert(hallPasses).values(pass).returning();
    return newPass;
  }

  async returnHallPass(id: number): Promise<HallPass> {
    const [updated] = await db.update(hallPasses)
      .set({ status: 'returned', returnedAt: new Date() })
      .where(eq(hallPasses.id, id))
      .returning();
    return updated;
  }

  async denyHallPass(pass: InsertHallPass & { issuedBy: string; denialReason: string }): Promise<HallPass> {
    const [newPass] = await db.insert(hallPasses).values({ ...pass, status: 'denied' }).returning();
    return newPass;
  }

  // No-Contact Pairs
  async getNoContactPairs(): Promise<(NoContactPair & { student1: Student; student2: Student })[]> {
    const s1 = db.$with('s1').as(db.select().from(students));
    const s2 = db.$with('s2').as(db.select().from(students));

    const result = await db.select({
      id: noContactPairs.id,
      studentId1: noContactPairs.studentId1,
      studentId2: noContactPairs.studentId2,
      reason: noContactPairs.reason,
      isActive: noContactPairs.isActive,
      createdBy: noContactPairs.createdBy,
      createdAt: noContactPairs.createdAt,
    })
    .from(noContactPairs)
    .orderBy(desc(noContactPairs.createdAt));

    const pairs: (NoContactPair & { student1: Student; student2: Student })[] = [];
    for (const pair of result) {
      const [student1] = await db.select().from(students).where(eq(students.id, pair.studentId1));
      const [student2] = await db.select().from(students).where(eq(students.id, pair.studentId2));
      if (student1 && student2) {
        pairs.push({ ...pair, student1, student2 });
      }
    }
    return pairs;
  }

  async createNoContactPair(pair: InsertNoContactPair & { createdBy: string }): Promise<NoContactPair> {
    const [newPair] = await db.insert(noContactPairs).values(pair).returning();
    return newPair;
  }

  async deactivateNoContactPair(id: number): Promise<NoContactPair> {
    const [updated] = await db.update(noContactPairs)
      .set({ isActive: false })
      .where(eq(noContactPairs.id, id))
      .returning();
    return updated;
  }

  async checkNoContactConflict(studentId: number): Promise<{ hasConflict: boolean; conflictStudentId?: number; conflictStudentName?: string; pairId?: number }> {
    const activePairs = await db.select()
      .from(noContactPairs)
      .where(and(
        eq(noContactPairs.isActive, true),
        or(
          eq(noContactPairs.studentId1, studentId),
          eq(noContactPairs.studentId2, studentId)
        )
      ));

    for (const pair of activePairs) {
      const pairedStudentId = pair.studentId1 === studentId ? pair.studentId2 : pair.studentId1;

      const activePass = await db.select()
        .from(hallPasses)
        .where(and(
          eq(hallPasses.studentId, pairedStudentId),
          eq(hallPasses.status, 'active')
        ))
        .limit(1);

      if (activePass.length > 0) {
        const [pairedStudent] = await db.select().from(students).where(eq(students.id, pairedStudentId));
        return {
          hasConflict: true,
          conflictStudentId: pairedStudentId,
          conflictStudentName: pairedStudent ? `${pairedStudent.firstName} ${pairedStudent.lastName}` : undefined,
          pairId: pair.id,
        };
      }
    }

    return { hasConflict: false };
  }

  // No-Contact Alerts
  async getNoContactAlerts(filters?: { acknowledged?: boolean }): Promise<NoContactAlert[]> {
    const conditions = [];
    if (filters?.acknowledged !== undefined) conditions.push(eq(noContactAlerts.acknowledged, filters.acknowledged));

    const query = db.select().from(noContactAlerts).orderBy(desc(noContactAlerts.createdAt));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async createNoContactAlert(alert: { noContactPairId: number; hallPassId?: number; triggerStudentId: number; conflictStudentId: number }): Promise<NoContactAlert> {
    const [newAlert] = await db.insert(noContactAlerts).values(alert).returning();
    return newAlert;
  }

  async acknowledgeNoContactAlert(id: number, userId: string): Promise<NoContactAlert> {
    const [updated] = await db.update(noContactAlerts)
      .set({ acknowledged: true, acknowledgedBy: userId })
      .where(eq(noContactAlerts.id, id))
      .returning();
    return updated;
  }

  // Rewards Catalog
  async getRewardsCatalog(): Promise<RewardItem[]> {
    return await db.select().from(rewardsCatalog).orderBy(desc(rewardsCatalog.createdAt));
  }

  async createRewardItem(item: InsertRewardItem & { createdBy: string }): Promise<RewardItem> {
    const [newItem] = await db.insert(rewardsCatalog).values(item).returning();
    return newItem;
  }

  async updateRewardItem(id: number, updates: Partial<RewardItem>): Promise<RewardItem> {
    const [updated] = await db.update(rewardsCatalog).set(updates).where(eq(rewardsCatalog.id, id)).returning();
    return updated;
  }

  // Rewards Redemptions
  async getRewardsRedemptions(filters?: { studentId?: number }): Promise<(RewardsRedemption & { student: Student; reward: RewardItem })[]> {
    const conditions = [];
    if (filters?.studentId) conditions.push(eq(rewardsRedemptions.studentId, filters.studentId));

    const query = db.select({
      id: rewardsRedemptions.id,
      studentId: rewardsRedemptions.studentId,
      rewardId: rewardsRedemptions.rewardId,
      pointsSpent: rewardsRedemptions.pointsSpent,
      redeemedBy: rewardsRedemptions.redeemedBy,
      fulfilledAt: rewardsRedemptions.fulfilledAt,
      createdAt: rewardsRedemptions.createdAt,
      student: students,
      reward: rewardsCatalog,
    })
    .from(rewardsRedemptions)
    .innerJoin(students, eq(rewardsRedemptions.studentId, students.id))
    .innerJoin(rewardsCatalog, eq(rewardsRedemptions.rewardId, rewardsCatalog.id))
    .orderBy(desc(rewardsRedemptions.createdAt));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async createRewardsRedemption(redemption: InsertRewardsRedemption & { redeemedBy: string }): Promise<RewardsRedemption> {
    const [newRedemption] = await db.insert(rewardsRedemptions).values(redemption).returning();
    return newRedemption;
  }

  async getStudentPointBalance(studentId: number): Promise<number> {
    const earnedResult = await db
      .select({ total: sql<number>`coalesce(sum(${positiveBehaviors.points}), 0)` })
      .from(positiveBehaviors)
      .where(eq(positiveBehaviors.studentId, studentId));

    const spentResult = await db
      .select({ total: sql<number>`coalesce(sum(${rewardsRedemptions.pointsSpent}), 0)` })
      .from(rewardsRedemptions)
      .where(eq(rewardsRedemptions.studentId, studentId));

    const earned = Number(earnedResult[0]?.total || 0);
    const spent = Number(spentResult[0]?.total || 0);
    return earned - spent;
  }

  // SEL Check-Ins
  async getSelCheckins(filters?: { studentId?: number; needsFollowUp?: boolean }): Promise<(SelCheckin & { student: Student })[]> {
    const conditions = [];
    if (filters?.studentId) conditions.push(eq(selCheckins.studentId, filters.studentId));
    if (filters?.needsFollowUp !== undefined) conditions.push(eq(selCheckins.needsFollowUp, filters.needsFollowUp));

    const query = db.select({
      id: selCheckins.id,
      studentId: selCheckins.studentId,
      mood: selCheckins.mood,
      note: selCheckins.note,
      needsFollowUp: selCheckins.needsFollowUp,
      talkAboutReason: selCheckins.talkAboutReason,
      followedUpBy: selCheckins.followedUpBy,
      followUpNotes: selCheckins.followUpNotes,
      checkinDate: selCheckins.checkinDate,
      createdAt: selCheckins.createdAt,
      student: students,
    })
    .from(selCheckins)
    .innerJoin(students, eq(selCheckins.studentId, students.id))
    .orderBy(desc(selCheckins.checkinDate));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async getStudentByStudentId(studentId: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.studentId, studentId));
    return student;
  }

  async createSelCheckin(checkin: InsertSelCheckin): Promise<SelCheckin> {
    const [newCheckin] = await db.insert(selCheckins).values(checkin).returning();
    return newCheckin;
  }

  async updateSelCheckin(id: number, updates: Partial<SelCheckin>): Promise<SelCheckin> {
    const [updated] = await db.update(selCheckins).set(updates).where(eq(selCheckins.id, id)).returning();
    return updated;
  }

  async getSelFollowUpTasks(filters?: { assignedTo?: string; status?: string }): Promise<(SelFollowUpTask & { student: Student })[]> {
    const conditions = [];
    if (filters?.assignedTo) conditions.push(eq(selFollowUpTasks.assignedTo, filters.assignedTo));
    if (filters?.status) conditions.push(eq(selFollowUpTasks.status, filters.status as any));

    const query = db.select({
      id: selFollowUpTasks.id,
      studentId: selFollowUpTasks.studentId,
      checkinId: selFollowUpTasks.checkinId,
      assignedTo: selFollowUpTasks.assignedTo,
      reason: selFollowUpTasks.reason,
      dueDate: selFollowUpTasks.dueDate,
      status: selFollowUpTasks.status,
      notes: selFollowUpTasks.notes,
      createdBy: selFollowUpTasks.createdBy,
      completedAt: selFollowUpTasks.completedAt,
      createdAt: selFollowUpTasks.createdAt,
      student: students,
    })
    .from(selFollowUpTasks)
    .innerJoin(students, eq(selFollowUpTasks.studentId, students.id))
    .orderBy(desc(selFollowUpTasks.createdAt));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async createSelFollowUpTask(task: InsertSelFollowUpTask): Promise<SelFollowUpTask> {
    const [newTask] = await db.insert(selFollowUpTasks).values(task).returning();
    return newTask;
  }

  async updateSelFollowUpTask(id: number, updates: Partial<SelFollowUpTask>): Promise<SelFollowUpTask> {
    const [updated] = await db.update(selFollowUpTasks).set(updates).where(eq(selFollowUpTasks.id, id)).returning();
    return updated;
  }

  // Attendance
  async getAttendanceRecords(filters?: { studentId?: number; date?: string; status?: string }): Promise<(AttendanceRecord & { student: Student })[]> {
    const conditions = [];
    if (filters?.studentId) conditions.push(eq(attendanceRecords.studentId, filters.studentId));
    if (filters?.date) conditions.push(eq(sql`${attendanceRecords.recordDate}::date`, sql`${filters.date}::date`));
    if (filters?.status) conditions.push(eq(attendanceRecords.status, filters.status as any));

    const query = db.select({
      id: attendanceRecords.id,
      studentId: attendanceRecords.studentId,
      recordDate: attendanceRecords.recordDate,
      period: attendanceRecords.period,
      status: attendanceRecords.status,
      minutesLate: attendanceRecords.minutesLate,
      recordedBy: attendanceRecords.recordedBy,
      notes: attendanceRecords.notes,
      aeriesSynced: attendanceRecords.aeriesSynced,
      createdAt: attendanceRecords.createdAt,
      student: students,
    })
    .from(attendanceRecords)
    .innerJoin(students, eq(attendanceRecords.studentId, students.id))
    .orderBy(desc(attendanceRecords.recordDate));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async createAttendanceRecord(record: InsertAttendanceRecord & { recordedBy: string }): Promise<AttendanceRecord> {
    const [newRecord] = await db.insert(attendanceRecords).values(record).returning();
    return newRecord;
  }

  async getAttendanceSummary(): Promise<{ date: string; present: number; absent: number; tardy: number }[]> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const result = await db
      .select({
        date: sql<string>`to_char(${attendanceRecords.recordDate}, 'YYYY-MM-DD')`.as('record_day'),
        present: sql<number>`count(*) filter (where ${attendanceRecords.status} = 'present')`.as('present'),
        absent: sql<number>`count(*) filter (where ${attendanceRecords.status} in ('absent', 'excused_absent'))`.as('absent'),
        tardy: sql<number>`count(*) filter (where ${attendanceRecords.status} in ('tardy', 'excused_tardy'))`.as('tardy'),
      })
      .from(attendanceRecords)
      .where(gte(attendanceRecords.recordDate, thirtyDaysAgo))
      .groupBy(sql`to_char(${attendanceRecords.recordDate}, 'YYYY-MM-DD')`)
      .orderBy(desc(sql`record_day`));

    return result.map(r => ({
      date: r.date,
      present: Number(r.present),
      absent: Number(r.absent),
      tardy: Number(r.tardy),
    }));
  }

  // Announcements
  async getAnnouncements(filters?: { isActive?: boolean }): Promise<Announcement[]> {
    const conditions = [];
    if (filters?.isActive !== undefined) conditions.push(eq(announcements.isActive, filters.isActive));

    const query = db.select().from(announcements).orderBy(desc(announcements.createdAt));

    if (conditions.length > 0) {
      // @ts-ignore
      query.where(and(...conditions));
    }

    return await query;
  }

  async createAnnouncement(announcement: InsertAnnouncement & { authorId: string }): Promise<Announcement> {
    const [newAnnouncement] = await db.insert(announcements).values(announcement).returning();
    return newAnnouncement;
  }

  async updateAnnouncement(id: number, updates: Partial<Announcement>): Promise<Announcement> {
    const [updated] = await db.update(announcements).set(updates).where(eq(announcements.id, id)).returning();
    return updated;
  }

  // Events
  async getEvents(): Promise<Event[]> {
    return await db.select().from(events).orderBy(desc(events.startTime));
  }

  async createEvent(event: InsertEvent & { createdBy: string }): Promise<Event> {
    const [newEvent] = await db.insert(events).values(event).returning();
    return newEvent;
  }

  // Event Check-Ins
  async getEventCheckins(eventId: number): Promise<(EventCheckin & { student: Student })[]> {
    return await db.select({
      id: eventCheckins.id,
      eventId: eventCheckins.eventId,
      studentId: eventCheckins.studentId,
      checkedInBy: eventCheckins.checkedInBy,
      checkedInAt: eventCheckins.checkedInAt,
      student: students,
    })
    .from(eventCheckins)
    .innerJoin(students, eq(eventCheckins.studentId, students.id))
    .where(eq(eventCheckins.eventId, eventId))
    .orderBy(desc(eventCheckins.checkedInAt));
  }

  async createEventCheckin(checkin: InsertEventCheckin & { checkedInBy: string }): Promise<EventCheckin> {
    const [newCheckin] = await db.insert(eventCheckins).values(checkin).returning();
    return newCheckin;
  }

  // Staff / Profiles Management
  async getAllProfiles(): Promise<(Profile & { user: User })[]> {
    const results = await db
      .select({
        id: profiles.id,
        userId: profiles.userId,
        role: profiles.role,
        title: profiles.title,
        site: profiles.site,
        gender: profiles.gender,
        hispanicLatino: profiles.hispanicLatino,
        hispanicMissing: profiles.hispanicMissing,
        raceCodes: profiles.raceCodes,
        raceMissing: profiles.raceMissing,
        user: users,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id));
    return results as (Profile & { user: User })[];
  }

  async updateProfileRole(userId: string, role: string): Promise<Profile> {
    const [updated] = await db
      .update(profiles)
      .set({ role: role as any })
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  // Module Config
  async getModuleConfigs(): Promise<ModuleConfig[]> {
    return await db.select().from(moduleConfig).orderBy(moduleConfig.moduleName);
  }

  async upsertModuleConfig(config: InsertModuleConfig): Promise<ModuleConfig> {
    const [result] = await db
      .insert(moduleConfig)
      .values(config)
      .onConflictDoUpdate({
        target: moduleConfig.moduleKey,
        set: {
          enabled: config.enabled,
          visibleToRoles: config.visibleToRoles,
          updatedAt: new Date(),
          updatedBy: config.updatedBy,
        },
      })
      .returning();
    return result;
  }

  // Academic Calendar
  async getSchoolCalendar(filters?: { month?: string; year?: string; site?: string; fromDate?: string; toDate?: string }): Promise<SchoolCalendarDay[]> {
    const conditions: any[] = [];
    if (filters?.site) conditions.push(or(eq(schoolCalendar.site, filters.site), sql`${schoolCalendar.site} IS NULL`));
    if (filters?.fromDate && filters?.toDate) {
      conditions.push(gte(schoolCalendar.calendarDate, filters.fromDate));
      conditions.push(lte(schoolCalendar.calendarDate, filters.toDate));
    } else if (filters?.year) {
      if (filters?.month) {
        const m = filters.month.padStart(2, '0');
        const lastDay = new Date(parseInt(filters.year), parseInt(filters.month), 0).getDate();
        conditions.push(gte(schoolCalendar.calendarDate, `${filters.year}-${m}-01`));
        conditions.push(lte(schoolCalendar.calendarDate, `${filters.year}-${m}-${String(lastDay).padStart(2, '0')}`));
      } else {
        conditions.push(gte(schoolCalendar.calendarDate, `${filters.year}-01-01`));
        conditions.push(lte(schoolCalendar.calendarDate, `${filters.year}-12-31`));
      }
    }
    const query = db.select().from(schoolCalendar).orderBy(schoolCalendar.calendarDate);
    if (conditions.length > 0) {
      return await query.where(and(...conditions));
    }
    return await query;
  }

  async getSchoolCalendarDay(date: string): Promise<SchoolCalendarDay | undefined> {
    const [day] = await db.select().from(schoolCalendar).where(eq(schoolCalendar.calendarDate, date));
    return day;
  }

  async upsertSchoolCalendarDay(day: InsertSchoolCalendarDay): Promise<SchoolCalendarDay> {
    const [result] = await db
      .insert(schoolCalendar)
      .values(day)
      .onConflictDoUpdate({
        target: schoolCalendar.calendarDate,
        set: {
          dayType: day.dayType,
          description: day.description,
          site: day.site,
          createdBy: day.createdBy,
        },
      })
      .returning();
    return result;
  }

  async bulkUpsertSchoolCalendarDays(days: InsertSchoolCalendarDay[]): Promise<SchoolCalendarDay[]> {
    if (days.length === 0) return [];
    const results: SchoolCalendarDay[] = [];
    for (const day of days) {
      results.push(await this.upsertSchoolCalendarDay(day));
    }
    return results;
  }

  async isSchoolDay(date: string): Promise<boolean> {
    const day = await this.getSchoolCalendarDay(date);
    if (!day) return true;
    return day.dayType === 'school_day' || day.dayType === 'minimum_day';
  }

  async findNearestWorkDay(date: string, direction: 'before' | 'after'): Promise<{ date: string; dayType: string } | null> {
    const workTypes = ['school_day', 'pd_day', 'minimum_day'];
    const d = new Date(date + 'T12:00:00');
    const boundaryDate = new Date(d);
    boundaryDate.setDate(boundaryDate.getDate() + (direction === 'before' ? -60 : 60));
    const boundaryStr = boundaryDate.toISOString().slice(0, 10);

    const calendarDays = direction === 'before'
      ? await db.select().from(schoolCalendar)
          .where(and(
            lt(schoolCalendar.calendarDate, date),
            gte(schoolCalendar.calendarDate, boundaryStr),
            inArray(schoolCalendar.dayType, workTypes as any)
          ))
          .orderBy(desc(schoolCalendar.calendarDate))
          .limit(1)
      : await db.select().from(schoolCalendar)
          .where(and(
            gt(schoolCalendar.calendarDate, date),
            lte(schoolCalendar.calendarDate, boundaryStr),
            inArray(schoolCalendar.dayType, workTypes as any)
          ))
          .orderBy(schoolCalendar.calendarDate)
          .limit(1);

    if (calendarDays.length > 0) {
      return { date: calendarDays[0].calendarDate, dayType: calendarDays[0].dayType };
    }

    for (let i = 1; i <= 14; i++) {
      const check = new Date(d);
      check.setDate(check.getDate() + (direction === 'before' ? -i : i));
      const dow = check.getDay();
      if (dow !== 0 && dow !== 6) {
        const checkStr = check.toISOString().slice(0, 10);
        const existing = await this.getSchoolCalendarDay(checkStr);
        if (!existing || workTypes.includes(existing.dayType)) {
          return { date: checkStr, dayType: existing?.dayType || 'school_day' };
        }
      }
    }
    return null;
  }

  // Universal Tasks
  async getTasks(filters?: { assignedTo?: string; status?: string; taskType?: string; studentId?: number }): Promise<TaskWithDetails[]> {
    const conditions: any[] = [];
    if (filters?.assignedTo) conditions.push(eq(tasks.assignedTo, filters.assignedTo));
    if (filters?.status) conditions.push(eq(tasks.status, filters.status as any));
    if (filters?.taskType) conditions.push(eq(tasks.taskType, filters.taskType as any));
    if (filters?.studentId) conditions.push(eq(tasks.studentId, filters.studentId));

    const query = db.select({
      id: tasks.id,
      taskType: tasks.taskType,
      title: tasks.title,
      description: tasks.description,
      assignedTo: tasks.assignedTo,
      studentId: tasks.studentId,
      sourceId: tasks.sourceId,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      isRecurring: tasks.isRecurring,
      recurringDays: tasks.recurringDays,
      lastGeneratedDate: tasks.lastGeneratedDate,
      notes: tasks.notes,
      createdBy: tasks.createdBy,
      completedAt: tasks.completedAt,
      completedBy: tasks.completedBy,
      createdAt: tasks.createdAt,
      student: students,
      assignee: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
    })
    .from(tasks)
    .leftJoin(students, eq(tasks.studentId, students.id))
    .leftJoin(users, eq(tasks.assignedTo, users.id))
    .orderBy(desc(tasks.priority), tasks.dueDate);

    if (conditions.length > 0) {
      return await query.where(and(...conditions)) as TaskWithDetails[];
    }
    return await query as TaskWithDetails[];
  }

  async getTasksBySite(site: string, filters?: { status?: string }): Promise<TaskWithDetails[]> {
    const siteProfiles = await db.select({ userId: profiles.userId }).from(profiles).where(eq(profiles.site, site));
    const siteUserIds = siteProfiles.map(p => p.userId);
    if (siteUserIds.length === 0) return [];

    const conditions: any[] = [inArray(tasks.assignedTo, siteUserIds)];
    if (filters?.status) conditions.push(eq(tasks.status, filters.status as any));

    return await db.select({
      id: tasks.id,
      taskType: tasks.taskType,
      title: tasks.title,
      description: tasks.description,
      assignedTo: tasks.assignedTo,
      studentId: tasks.studentId,
      sourceId: tasks.sourceId,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      isRecurring: tasks.isRecurring,
      recurringDays: tasks.recurringDays,
      lastGeneratedDate: tasks.lastGeneratedDate,
      notes: tasks.notes,
      createdBy: tasks.createdBy,
      completedAt: tasks.completedAt,
      completedBy: tasks.completedBy,
      createdAt: tasks.createdAt,
      student: students,
      assignee: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
    })
    .from(tasks)
    .leftJoin(students, eq(tasks.studentId, students.id))
    .leftJoin(users, eq(tasks.assignedTo, users.id))
    .where(and(...conditions))
    .orderBy(desc(tasks.priority), tasks.dueDate) as TaskWithDetails[];
  }

  async getTask(id: number): Promise<TaskWithDetails | undefined> {
    const [result] = await db.select({
      id: tasks.id,
      taskType: tasks.taskType,
      title: tasks.title,
      description: tasks.description,
      assignedTo: tasks.assignedTo,
      studentId: tasks.studentId,
      sourceId: tasks.sourceId,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      isRecurring: tasks.isRecurring,
      recurringDays: tasks.recurringDays,
      lastGeneratedDate: tasks.lastGeneratedDate,
      notes: tasks.notes,
      createdBy: tasks.createdBy,
      completedAt: tasks.completedAt,
      completedBy: tasks.completedBy,
      createdAt: tasks.createdAt,
      student: students,
      assignee: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
    })
    .from(tasks)
    .leftJoin(students, eq(tasks.studentId, students.id))
    .leftJoin(users, eq(tasks.assignedTo, users.id))
    .where(eq(tasks.id, id));
    return result as TaskWithDetails | undefined;
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [created] = await db.insert(tasks).values(task).returning();
    return created;
  }

  async updateTask(id: number, updates: Partial<Task>): Promise<Task> {
    const [updated] = await db.update(tasks).set(updates).where(eq(tasks.id, id)).returning();
    return updated;
  }

  async getOverdueTasks(): Promise<TaskWithDetails[]> {
    const now = new Date();
    return await db.select({
      id: tasks.id,
      taskType: tasks.taskType,
      title: tasks.title,
      description: tasks.description,
      assignedTo: tasks.assignedTo,
      studentId: tasks.studentId,
      sourceId: tasks.sourceId,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      isRecurring: tasks.isRecurring,
      recurringDays: tasks.recurringDays,
      lastGeneratedDate: tasks.lastGeneratedDate,
      notes: tasks.notes,
      createdBy: tasks.createdBy,
      completedAt: tasks.completedAt,
      completedBy: tasks.completedBy,
      createdAt: tasks.createdAt,
      student: students,
      assignee: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
    })
    .from(tasks)
    .leftJoin(students, eq(tasks.studentId, students.id))
    .leftJoin(users, eq(tasks.assignedTo, users.id))
    .where(and(
      lte(tasks.dueDate, now),
      inArray(tasks.status, ['open', 'in_progress'] as any)
    ))
    .orderBy(tasks.dueDate) as TaskWithDetails[];
  }

  async getTasksDueSoon(daysBefore: number): Promise<TaskWithDetails[]> {
    const now = new Date();
    const target = new Date();
    target.setDate(target.getDate() + daysBefore);
    return await db.select({
      id: tasks.id,
      taskType: tasks.taskType,
      title: tasks.title,
      description: tasks.description,
      assignedTo: tasks.assignedTo,
      studentId: tasks.studentId,
      sourceId: tasks.sourceId,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      isRecurring: tasks.isRecurring,
      recurringDays: tasks.recurringDays,
      lastGeneratedDate: tasks.lastGeneratedDate,
      notes: tasks.notes,
      createdBy: tasks.createdBy,
      completedAt: tasks.completedAt,
      completedBy: tasks.completedBy,
      createdAt: tasks.createdAt,
      student: students,
      assignee: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      },
    })
    .from(tasks)
    .leftJoin(students, eq(tasks.studentId, students.id))
    .leftJoin(users, eq(tasks.assignedTo, users.id))
    .where(and(
      gte(tasks.dueDate, now),
      lte(tasks.dueDate, target),
      inArray(tasks.status, ['open', 'in_progress'] as any)
    ))
    .orderBy(tasks.dueDate) as TaskWithDetails[];
  }

  async getProfilesBySite(site: string): Promise<(Profile & { user: User })[]> {
    const results = await db.select({
      id: profiles.id,
      userId: profiles.userId,
      role: profiles.role,
      title: profiles.title,
      site: profiles.site,
      gender: profiles.gender,
      hispanicLatino: profiles.hispanicLatino,
      hispanicMissing: profiles.hispanicMissing,
      raceCodes: profiles.raceCodes,
      raceMissing: profiles.raceMissing,
      user: users,
    })
    .from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id))
    .where(eq(profiles.site, site));
    return results as (Profile & { user: User })[];
  }

  // Task Notes
  async getTaskNotes(taskId: number): Promise<TaskNoteWithAuthor[]> {
    const results = await db.select({
      id: taskNotes.id,
      taskId: taskNotes.taskId,
      content: taskNotes.content,
      authorId: taskNotes.authorId,
      isConfidential: taskNotes.isConfidential,
      createdAt: taskNotes.createdAt,
      author: {
        firstName: users.firstName,
        lastName: users.lastName,
      },
    })
    .from(taskNotes)
    .leftJoin(users, eq(taskNotes.authorId, users.id))
    .where(eq(taskNotes.taskId, taskId))
    .orderBy(desc(taskNotes.createdAt));
    return results as TaskNoteWithAuthor[];
  }

  async createTaskNote(note: InsertTaskNote): Promise<TaskNote> {
    const [created] = await db.insert(taskNotes).values(note).returning();
    return created;
  }

  // Staff directory
  async getAllStaff(): Promise<{ userId: string; firstName: string | null; lastName: string | null; role: string; site: string | null }[]> {
    const results = await db.select({
      userId: profiles.userId,
      firstName: users.firstName,
      lastName: users.lastName,
      role: profiles.role,
      site: profiles.site,
    })
    .from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id))
    .orderBy(users.lastName, users.firstName);
    return results as { userId: string; firstName: string | null; lastName: string | null; role: string; site: string | null }[];
  }

  // Email Reminder Log
  async hasReminderBeenSent(taskId: number, reminderType: string): Promise<boolean> {
    const [result] = await db.select({ id: emailReminderLog.id })
      .from(emailReminderLog)
      .where(and(
        eq(emailReminderLog.taskId, taskId),
        eq(emailReminderLog.reminderType, reminderType)
      ));
    return !!result;
  }

  async logReminderSent(taskId: number, reminderType: string, sentTo: string): Promise<void> {
    await db.insert(emailReminderLog).values({ taskId, reminderType, sentTo });
  }

  // Role Permissions
  async getRolePermissions(): Promise<RolePermission[]> {
    return await db.select().from(rolePermissions);
  }

  async upsertRolePermission(perm: { feature: string; role: string; allowed: boolean; updatedBy?: string }): Promise<RolePermission> {
    const existing = await db.select().from(rolePermissions)
      .where(and(eq(rolePermissions.feature, perm.feature), eq(rolePermissions.role, perm.role)));
    
    if (existing.length > 0) {
      const [updated] = await db.update(rolePermissions)
        .set({ allowed: perm.allowed, updatedBy: perm.updatedBy || null, updatedAt: new Date() })
        .where(and(eq(rolePermissions.feature, perm.feature), eq(rolePermissions.role, perm.role)))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(rolePermissions)
        .values({ feature: perm.feature, role: perm.role, allowed: perm.allowed, updatedBy: perm.updatedBy || null })
        .returning();
      return created;
    }
  }

  async seedDefaultPermissions(): Promise<void> {
    const existing = await db.select().from(rolePermissions);
    const existingFeatures = new Set(existing.map(e => e.feature));
    
    const defaults = [
      { feature: "Submit ODR Referrals", roles: { teacher: true, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "View Own Referrals", roles: { teacher: true, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "View All Referrals", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "Manage Consequences", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "Award PBIS Points", roles: { teacher: true, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: true } },
      { feature: "Issue Hall Passes", roles: { teacher: true, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: true, site_sel: false } },
      { feature: "Manage Rewards Store", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "SEL Check-Ins", roles: { teacher: true, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: true } },
      { feature: "Record Attendance", roles: { teacher: true, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "Create Announcements", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "Manage Events", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "View ODR Analytics", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "View Equity Reports", roles: { teacher: false, site_leader: false, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "CICO Plans", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: true } },
      { feature: "At-Risk Alerts", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: true } },
      { feature: "Manage Students", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "Manage Staff Roles", roles: { teacher: false, site_leader: false, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "Module Deployment", roles: { teacher: false, site_leader: false, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "Aeries SIS Integration", roles: { teacher: false, site_leader: false, district_admin: true, student: false, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "Request Hall Pass", roles: { teacher: false, site_leader: false, district_admin: false, student: true, site_clerical: false, site_security: false, site_sel: false } },
      { feature: "View SEL Trends", roles: { teacher: false, site_leader: false, district_admin: false, student: true, site_clerical: false, site_security: false, site_sel: true } },
      { feature: "No-Contact Safety", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: false, site_security: true, site_sel: false } },
      { feature: "Academic Calendar", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "Tasks", roles: { teacher: true, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: true } },
      { feature: "View Assigned Devices", roles: { teacher: true, site_leader: true, district_admin: true, student: true, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "View AUP Status", roles: { teacher: true, site_leader: true, district_admin: true, student: true, site_clerical: true, site_security: false, site_sel: false } },
      { feature: "Manage AUP", roles: { teacher: false, site_leader: true, district_admin: true, student: false, site_clerical: true, site_security: false, site_sel: false } },
    ];
    
    const newDefaults = defaults.filter(d => !existingFeatures.has(d.feature));
    
    if (newDefaults.length === 0) return;
    
    const values = newDefaults.flatMap(d => 
      Object.entries(d.roles).map(([role, allowed]) => ({
        feature: d.feature,
        role,
        allowed,
      }))
    );
    
    if (values.length > 0) {
      await db.insert(rolePermissions).values(values);
    }
  }

  // Task Due Date Changes
  async getTaskDueDateChanges(taskId: number): Promise<TaskDueDateChangeWithUser[]> {
    const changes = await db.select().from(taskDueDateChanges)
      .where(eq(taskDueDateChanges.taskId, taskId))
      .orderBy(desc(taskDueDateChanges.createdAt));
    
    const result: TaskDueDateChangeWithUser[] = [];
    for (const change of changes) {
      const profile = await db.select().from(profiles).where(eq(profiles.userId, change.changedBy));
      const user = profile.length > 0 ? await this.getUser(change.changedBy) : null;
      result.push({
        ...change,
        changedByUser: user ? { firstName: user.firstName, lastName: user.lastName } : null,
      });
    }
    return result;
  }

  async createTaskDueDateChange(change: InsertTaskDueDateChange): Promise<TaskDueDateChange> {
    const [created] = await db.insert(taskDueDateChanges).values(change).returning();
    return created;
  }

  // Calendar Uploads
  async getCalendarUploads(academicYear?: number): Promise<CalendarUpload[]> {
    if (academicYear) {
      return await db.select().from(calendarUploads)
        .where(eq(calendarUploads.academicYear, academicYear))
        .orderBy(desc(calendarUploads.createdAt));
    }
    return await db.select().from(calendarUploads).orderBy(desc(calendarUploads.createdAt));
  }

  async createCalendarUpload(upload: InsertCalendarUpload): Promise<CalendarUpload> {
    const [created] = await db.insert(calendarUploads).values(upload).returning();
    return created;
  }

  async getCalendarUpload(id: number): Promise<CalendarUpload | undefined> {
    const [upload] = await db.select().from(calendarUploads).where(eq(calendarUploads.id, id));
    return upload;
  }

  // Devices
  async getDevices(site?: string): Promise<DeviceWithAssignee[]> {
    const allDevices = site 
      ? await db.select().from(devices).where(eq(devices.site, site)).orderBy(desc(devices.createdAt))
      : await db.select().from(devices).orderBy(desc(devices.createdAt));
    
    const result: DeviceWithAssignee[] = [];
    for (const device of allDevices) {
      let assignedUser = null;
      let assignedStudent = null;
      if (device.assignedToUserId) {
        const user = await this.getUser(device.assignedToUserId);
        if (user) assignedUser = { firstName: user.firstName, lastName: user.lastName };
      }
      if (device.assignedToStudentId) {
        assignedStudent = await this.getStudent(device.assignedToStudentId) || null;
      }
      result.push({ ...device, assignedUser, assignedStudent });
    }
    return result;
  }

  async getDevice(id: number): Promise<Device | undefined> {
    const [device] = await db.select().from(devices).where(eq(devices.id, id));
    return device;
  }

  async getDevicesByUser(userId: string): Promise<Device[]> {
    return await db.select().from(devices).where(eq(devices.assignedToUserId, userId));
  }

  async getDevicesByStudent(studentId: number): Promise<Device[]> {
    return await db.select().from(devices).where(eq(devices.assignedToStudentId, studentId));
  }

  async createDevice(device: InsertDevice): Promise<Device> {
    const [created] = await db.insert(devices).values(device).returning();
    return created;
  }

  async updateDevice(id: number, updates: Partial<Device>): Promise<Device> {
    const [updated] = await db.update(devices).set(updates).where(eq(devices.id, id)).returning();
    return updated;
  }

  // AUP Documents
  async getAupDocuments(academicYear?: number, aupType?: string): Promise<AupDocumentWithSignatureCount[]> {
    let docs: AupDocument[];
    if (academicYear && aupType) {
      docs = await db.select().from(aupDocuments)
        .where(and(eq(aupDocuments.academicYear, academicYear), eq(aupDocuments.aupType, aupType as any)))
        .orderBy(desc(aupDocuments.createdAt));
    } else if (academicYear) {
      docs = await db.select().from(aupDocuments)
        .where(eq(aupDocuments.academicYear, academicYear))
        .orderBy(desc(aupDocuments.createdAt));
    } else {
      docs = await db.select().from(aupDocuments).orderBy(desc(aupDocuments.createdAt));
    }
    
    const result: AupDocumentWithSignatureCount[] = [];
    for (const doc of docs) {
      const sigs = await db.select().from(aupSignatures).where(eq(aupSignatures.aupDocumentId, doc.id));
      result.push({ ...doc, signatureCount: sigs.length });
    }
    return result;
  }

  async getAupDocument(id: number): Promise<AupDocument | undefined> {
    const [doc] = await db.select().from(aupDocuments).where(eq(aupDocuments.id, id));
    return doc;
  }

  async createAupDocument(doc: InsertAupDocument): Promise<AupDocument> {
    const [created] = await db.insert(aupDocuments).values(doc).returning();
    return created;
  }

  async deleteAupDocument(id: number): Promise<void> {
    await db.delete(aupDocuments).where(eq(aupDocuments.id, id));
  }

  // AUP Signatures
  async getAupSignaturesByUser(userId: string): Promise<AupSignatureWithDetails[]> {
    const sigs = await db.select().from(aupSignatures).where(eq(aupSignatures.userId, userId)).orderBy(desc(aupSignatures.signedAt));
    return this.enrichAupSignatures(sigs);
  }

  async getAupSignaturesByStudent(studentId: number): Promise<AupSignatureWithDetails[]> {
    const sigs = await db.select().from(aupSignatures).where(eq(aupSignatures.studentId, studentId)).orderBy(desc(aupSignatures.signedAt));
    return this.enrichAupSignatures(sigs);
  }

  async getAupSignaturesByDocument(documentId: number): Promise<AupSignatureWithDetails[]> {
    const sigs = await db.select().from(aupSignatures).where(eq(aupSignatures.aupDocumentId, documentId)).orderBy(desc(aupSignatures.signedAt));
    return this.enrichAupSignatures(sigs);
  }

  private async enrichAupSignatures(sigs: AupSignature[]): Promise<AupSignatureWithDetails[]> {
    const result: AupSignatureWithDetails[] = [];
    for (const sig of sigs) {
      const [doc] = await db.select().from(aupDocuments).where(eq(aupDocuments.id, sig.aupDocumentId));
      let signer = null;
      if (sig.userId) {
        const user = await this.getUser(sig.userId);
        if (user) signer = { firstName: user.firstName, lastName: user.lastName };
      } else if (sig.studentId) {
        const student = await this.getStudent(sig.studentId);
        if (student) signer = { firstName: student.firstName, lastName: student.lastName };
      }
      result.push({ ...sig, document: doc || null, signer });
    }
    return result;
  }

  async createAupSignature(sig: InsertAupSignature): Promise<AupSignature> {
    const [created] = await db.insert(aupSignatures).values(sig).returning();
    return created;
  }

  async getAupSignatureStatus(userId?: string, studentId?: number, academicYear?: number): Promise<AupSignature | undefined> {
    if (userId && academicYear) {
      const [sig] = await db.select().from(aupSignatures)
        .where(and(eq(aupSignatures.userId, userId), eq(aupSignatures.academicYear, academicYear)));
      return sig;
    }
    if (studentId && academicYear) {
      const [sig] = await db.select().from(aupSignatures)
        .where(and(eq(aupSignatures.studentId, studentId), eq(aupSignatures.academicYear, academicYear)));
      return sig;
    }
    return undefined;
  }

  // Insurance Plans
  async getInsurancePlans(academicYear?: number): Promise<InsurancePlanWithStudent[]> {
    const plans = academicYear 
      ? await db.select().from(insurancePlans).where(eq(insurancePlans.academicYear, academicYear)).orderBy(desc(insurancePlans.createdAt))
      : await db.select().from(insurancePlans).orderBy(desc(insurancePlans.createdAt));
    
    const result: InsurancePlanWithStudent[] = [];
    for (const plan of plans) {
      const student = await this.getStudent(plan.studentId);
      if (student) result.push({ ...plan, student });
    }
    return result;
  }

  async getInsurancePlansByStudent(studentId: number): Promise<InsurancePlan[]> {
    return await db.select().from(insurancePlans).where(eq(insurancePlans.studentId, studentId)).orderBy(desc(insurancePlans.createdAt));
  }

  async createInsurancePlan(plan: InsertInsurancePlan): Promise<InsurancePlan> {
    const [created] = await db.insert(insurancePlans).values(plan).returning();
    return created;
  }

  async updateInsurancePlan(id: number, updates: Partial<InsurancePlan>): Promise<InsurancePlan> {
    const [updated] = await db.update(insurancePlans).set(updates).where(eq(insurancePlans.id, id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
// Export authStorage for Replit Auth integration
export const authStorage = storage;
