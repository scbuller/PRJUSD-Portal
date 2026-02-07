
import { pgTable, text, serial, integer, boolean, timestamp, varchar, date, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Import auth models - CRITICAL for Replit Auth
export * from "./models/auth";
import { users } from "./models/auth";

// Enums
export const userRoleEnum = pgEnum('user_role', ['teacher', 'site_leader', 'district_admin', 'student', 'site_clerical', 'site_security', 'site_sel']);
export const incidentTypeEnum = pgEnum('incident_type', ['behavioral', 'attendance', 'academic', 'bullying', 'other']);
export const interventionTypeEnum = pgEnum('intervention_type', ['counseling', 'parent_conference', 'detention', 'suspension', 'referral', 'other']);

// PBIS referral level classification
export const referralLevelEnum = pgEnum('referral_level', ['minor', 'major']);

// ODR-related enums
export const incidentLocationEnum = pgEnum('incident_location', [
  'classroom', 'hallway', 'cafeteria', 'playground', 'bus', 'restroom',
  'gym', 'parking_lot', 'office', 'library', 'auditorium', 'other'
]);
export const incidentMotivationEnum = pgEnum('incident_motivation', [
  'obtain_peer_attention', 'obtain_adult_attention', 'obtain_item',
  'avoid_task', 'avoid_peer', 'avoid_adult', 'sensory', 'unknown'
]);
export const adminActionEnum = pgEnum('admin_action', [
  'conference_with_student', 'parent_contact', 'loss_of_privilege',
  'time_in_office', 'in_school_suspension', 'out_of_school_suspension',
  'detention', 'community_service', 'behavior_contract', 'bus_suspension',
  'expulsion', 'referral_to_counselor', 'restitution', 'other', 'none'
]);
export const genderEnum = pgEnum('student_gender', ['male', 'female', 'non_binary', 'not_specified']);
export const ethnicityEnum = pgEnum('student_ethnicity', [
  'hispanic_latino', 'american_indian', 'asian', 'black_african_american',
  'pacific_islander', 'white', 'two_or_more', 'decline_to_state', 'not_specified'
]);

export const calpadRaceCodeEnum = pgEnum('calpads_race_code', [
  '100',  // American Indian or Alaska Native
  '201',  // Chinese
  '202',  // Japanese
  '203',  // Korean
  '204',  // Vietnamese
  '205',  // Asian Indian
  '206',  // Laotian
  '207',  // Cambodian
  '208',  // Hmong
  '299',  // Other Asian
  '301',  // Native Hawaiian
  '302',  // Guamanian
  '303',  // Samoan
  '399',  // Other Pacific Islander
  '400',  // Filipino
  '600',  // Black or African American
  '700',  // White
]);

// Consequence tracking status
export const consequenceStatusEnum = pgEnum('consequence_status', ['pending', 'in_progress', 'completed', 'cancelled']);

// PBIS positive behavior expectations
export const pbisExpectationEnum = pgEnum('pbis_expectation', [
  'respect', 'responsibility', 'safety', 'kindness', 'perseverance', 'integrity'
]);

// CICO plan status
export const cicoStatusEnum = pgEnum('cico_status', ['active', 'completed', 'paused']);

// Hall pass status
export const passStatusEnum = pgEnum('pass_status', ['active', 'returned', 'expired', 'denied']);

// Hall pass destination
export const passDestinationEnum = pgEnum('pass_destination', [
  'restroom', 'office', 'nurse', 'counselor', 'library', 'water_fountain',
  'locker', 'other_classroom', 'gym', 'cafeteria', 'other'
]);

// SEL mood scale
export const moodScaleEnum = pgEnum('mood_scale', ['great', 'good', 'okay', 'struggling', 'crisis']);

// School calendar day types
export const calendarDayTypeEnum = pgEnum('calendar_day_type', ['school_day', 'pd_day', 'holiday', 'vacation', 'minimum_day', 'other']);

// Universal task types
export const taskTypeEnum = pgEnum('task_type', ['sel_followup', 'cico_checkin', 'pbis_points', 'sel_link_share', 'custom']);
export const taskStatusEnum = pgEnum('task_status', ['open', 'in_progress', 'completed', 'cancelled']);

// Attendance status
export const attendanceStatusEnum = pgEnum('attendance_status', ['present', 'absent', 'tardy', 'excused_absent', 'excused_tardy']);

// Announcement priority
export const announcementPriorityEnum = pgEnum('announcement_priority', ['low', 'normal', 'high', 'urgent']);

// Event type
export const eventTypeEnum = pgEnum('event_type', ['assembly', 'flex_period', 'activity', 'field_trip', 'meeting', 'other']);

// Tables
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique(),
  role: userRoleEnum("role").default('teacher').notNull(),
  title: text("title"),
  site: text("site"),
  gender: genderEnum("gender").default('not_specified'),
  hispanicLatino: boolean("hispanic_latino").default(false),
  hispanicMissing: boolean("hispanic_missing").default(false),
  raceCodes: text("race_codes").array(),
  raceMissing: boolean("race_missing").default(false),
});

export const aeriesConfig = pgTable("aeries_config", {
  id: serial("id").primaryKey(),
  baseUrl: text("base_url").notNull(),
  apiKey: text("api_key").notNull(),
  schoolCode: text("school_code").notNull(),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  studentId: text("student_id").notNull().unique(),
  grade: integer("grade").notNull(),
  gender: genderEnum("gender").default('not_specified'),
  ethnicity: ethnicityEnum("ethnicity").default('not_specified'),
  hispanicLatino: boolean("hispanic_latino").default(false),
  hispanicMissing: boolean("hispanic_missing").default(false),
  raceCodes: text("race_codes").array(),
  raceMissing: boolean("race_missing").default(false),
  birthDate: text("birth_date"),
  birthCountry: text("birth_country"),
  iepStatus: boolean("iep_status").default(false),
  plan504Status: boolean("plan_504_status").default(false),
  elStatus: boolean("el_status").default(false),
  aeriesId: text("aeries_id"),
  parentGuardianName: text("parent_guardian_name"),
  parentGuardianPhone: text("parent_guardian_phone"),
  parentGuardianEmail: text("parent_guardian_email"),
  parentGuardianAddress: text("parent_guardian_address"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactPhone: text("emergency_contact_phone"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const incidents = pgTable("incidents", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  reporterId: varchar("reporter_id").notNull(),
  type: incidentTypeEnum("type").notNull(),
  referralLevel: referralLevelEnum("referral_level").default('major'),
  description: text("description").notNull(),
  location: incidentLocationEnum("location"),
  motivation: incidentMotivationEnum("motivation"),
  adminAction: adminActionEnum("admin_action"),
  othersInvolved: text("others_involved"),
  timeOfDay: text("time_of_day"),
  preReferralActions: text("pre_referral_actions"),
  consequenceStatus: consequenceStatusEnum("consequence_status").default('pending'),
  consequenceNotes: text("consequence_notes"),
  followUpDate: timestamp("follow_up_date"),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"),
  teacherNotified: boolean("teacher_notified").default(false),
  aeriesIncidentId: integer("aeries_incident_id"),
  occurredAt: timestamp("occurred_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const interventions = pgTable("interventions", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id").references(() => incidents.id),
  studentId: integer("student_id").notNull().references(() => students.id),
  staffId: varchar("staff_id").notNull(), // Link to users table
  type: interventionTypeEnum("type").notNull(),
  description: text("description").notNull(),
  aeriesDispositionCode: text("aeries_disposition_code"), // SIS mapping
  occurredAt: timestamp("occurred_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const positiveBehaviors = pgTable("positive_behaviors", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  awardedBy: varchar("awarded_by").notNull(),
  expectation: pbisExpectationEnum("expectation").notNull(),
  points: integer("points").notNull().default(1),
  description: text("description"),
  location: incidentLocationEnum("location"),
  occurredAt: timestamp("occurred_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// CICO (Check-In/Check-Out) Plans - Tier 2 PBIS intervention
export const cicoPlans = pgTable("cico_plans", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  mentorId: varchar("mentor_id").notNull(),
  goalPercent: integer("goal_percent").notNull().default(80),
  status: cicoStatusEnum("status").default('active').notNull(),
  startDate: timestamp("start_date").defaultNow(),
  endDate: timestamp("end_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// CICO Daily Progress Reports
export const cicoDailyReports = pgTable("cico_daily_reports", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").notNull().references(() => cicoPlans.id),
  studentId: integer("student_id").notNull().references(() => students.id),
  reportDate: timestamp("report_date").notNull(),
  checkedIn: boolean("checked_in").default(false),
  checkedOut: boolean("checked_out").default(false),
  period1Score: integer("period_1_score"),
  period2Score: integer("period_2_score"),
  period3Score: integer("period_3_score"),
  period4Score: integer("period_4_score"),
  period5Score: integer("period_5_score"),
  period6Score: integer("period_6_score"),
  totalPoints: integer("total_points"),
  maxPoints: integer("max_points").default(18),
  percentScore: integer("percent_score"),
  metGoal: boolean("met_goal"),
  teacherNotes: text("teacher_notes"),
  parentInitials: text("parent_initials"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Digital Hall Passes
export const hallPasses = pgTable("hall_passes", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  issuedBy: varchar("issued_by").notNull(),
  destination: passDestinationEnum("destination").notNull(),
  destinationDetail: text("destination_detail"),
  status: passStatusEnum("status").default('active').notNull(),
  departedAt: timestamp("departed_at").defaultNow(),
  expectedReturnMinutes: integer("expected_return_minutes").default(5),
  returnedAt: timestamp("returned_at"),
  denialReason: text("denial_reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

// No-Contact Pairs (safety)
export const noContactPairs = pgTable("no_contact_pairs", {
  id: serial("id").primaryKey(),
  studentId1: integer("student_id_1").notNull().references(() => students.id),
  studentId2: integer("student_id_2").notNull().references(() => students.id),
  reason: text("reason"),
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// No-Contact Alerts (when violation attempted)
export const noContactAlerts = pgTable("no_contact_alerts", {
  id: serial("id").primaryKey(),
  noContactPairId: integer("no_contact_pair_id").notNull().references(() => noContactPairs.id),
  hallPassId: integer("hall_pass_id").references(() => hallPasses.id),
  triggerStudentId: integer("trigger_student_id").notNull().references(() => students.id),
  conflictStudentId: integer("conflict_student_id").notNull().references(() => students.id),
  acknowledged: boolean("acknowledged").default(false),
  acknowledgedBy: varchar("acknowledged_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// PBIS Rewards Catalog
export const rewardsCatalog = pgTable("rewards_catalog", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  pointCost: integer("point_cost").notNull(),
  category: text("category"),
  quantityAvailable: integer("quantity_available"),
  isActive: boolean("is_active").default(true).notNull(),
  imageUrl: text("image_url"),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// PBIS Rewards Redemptions
export const rewardsRedemptions = pgTable("rewards_redemptions", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  rewardId: integer("reward_id").notNull().references(() => rewardsCatalog.id),
  pointsSpent: integer("points_spent").notNull(),
  redeemedBy: varchar("redeemed_by").notNull(),
  fulfilledAt: timestamp("fulfilled_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Social-Emotional Check-Ins
export const selCheckins = pgTable("sel_checkins", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  mood: moodScaleEnum("mood").notNull(),
  note: text("note"),
  needsFollowUp: boolean("needs_follow_up").default(false),
  talkAboutReason: text("talk_about_reason"),
  followedUpBy: varchar("followed_up_by"),
  followUpNotes: text("follow_up_notes"),
  checkinDate: timestamp("checkin_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const selTaskStatusEnum = pgEnum('sel_task_status', ['open', 'in_progress', 'completed']);

export const selFollowUpTasks = pgTable("sel_follow_up_tasks", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  checkinId: integer("checkin_id").references(() => selCheckins.id),
  assignedTo: varchar("assigned_to").notNull(),
  reason: text("reason").notNull(),
  dueDate: timestamp("due_date"),
  status: selTaskStatusEnum("status").default('open').notNull(),
  notes: text("notes"),
  createdBy: varchar("created_by").notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Academic Calendar
export const schoolCalendar = pgTable("school_calendar", {
  id: serial("id").primaryKey(),
  calendarDate: date("calendar_date").notNull().unique(),
  dayType: calendarDayTypeEnum("day_type").default('school_day').notNull(),
  description: text("description"),
  site: text("site"),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Universal Tasks
export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  taskType: taskTypeEnum("task_type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  assignedTo: varchar("assigned_to").notNull(),
  studentId: integer("student_id").references(() => students.id),
  sourceId: integer("source_id"),
  status: taskStatusEnum("status").default('open').notNull(),
  priority: integer("priority").default(0),
  dueDate: timestamp("due_date"),
  isRecurring: boolean("is_recurring").default(false),
  recurringDays: text("recurring_days").array(),
  lastGeneratedDate: date("last_generated_date"),
  notes: text("notes"),
  createdBy: varchar("created_by").notNull(),
  completedAt: timestamp("completed_at"),
  completedBy: varchar("completed_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Task Notes (multi-note support with FERPA confidential flag)
export const taskNotes = pgTable("task_notes", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id").notNull().references(() => tasks.id),
  content: text("content").notNull(),
  authorId: varchar("author_id").notNull(),
  isConfidential: boolean("is_confidential").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Email reminder log (to prevent duplicate sends)
export const emailReminderLog = pgTable("email_reminder_log", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id").notNull().references(() => tasks.id),
  reminderType: text("reminder_type").notNull(),
  sentTo: varchar("sent_to").notNull(),
  sentAt: timestamp("sent_at").defaultNow(),
});

// Attendance Records
export const attendanceRecords = pgTable("attendance_records", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  recordDate: timestamp("record_date").notNull(),
  period: integer("period"),
  status: attendanceStatusEnum("status").notNull(),
  minutesLate: integer("minutes_late"),
  recordedBy: varchar("recorded_by").notNull(),
  notes: text("notes"),
  aeriesSynced: boolean("aeries_synced").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Announcements
export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  priority: announcementPriorityEnum("priority").default('normal').notNull(),
  authorId: varchar("author_id").notNull(),
  targetRoles: text("target_roles"),
  targetGrades: text("target_grades"),
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Events
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  eventType: eventTypeEnum("event_type").notNull(),
  location: text("location"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  targetGrades: text("target_grades"),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Event Check-Ins
export const eventCheckins = pgTable("event_checkins", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id),
  studentId: integer("student_id").notNull().references(() => students.id),
  checkedInBy: varchar("checked_in_by"),
  checkedInAt: timestamp("checked_in_at").defaultNow(),
});

// Relations
export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));

export const studentsRelations = relations(students, ({ many }) => ({
  incidents: many(incidents),
  interventions: many(interventions),
  positiveBehaviors: many(positiveBehaviors),
  cicoPlans: many(cicoPlans),
  hallPasses: many(hallPasses),
  rewardsRedemptions: many(rewardsRedemptions),
  selCheckins: many(selCheckins),
  attendanceRecords: many(attendanceRecords),
}));

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  student: one(students, { fields: [incidents.studentId], references: [students.id] }),
  reporter: one(users, { fields: [incidents.reporterId], references: [users.id] }),
  interventions: many(interventions),
}));

export const interventionsRelations = relations(interventions, ({ one }) => ({
  incident: one(incidents, { fields: [interventions.incidentId], references: [incidents.id] }),
  student: one(students, { fields: [interventions.studentId], references: [students.id] }),
  staff: one(users, { fields: [interventions.staffId], references: [users.id] }),
}));

export const positiveBehaviorsRelations = relations(positiveBehaviors, ({ one }) => ({
  student: one(students, { fields: [positiveBehaviors.studentId], references: [students.id] }),
  awardedByUser: one(users, { fields: [positiveBehaviors.awardedBy], references: [users.id] }),
}));

export const cicoPlansRelations = relations(cicoPlans, ({ one, many }) => ({
  student: one(students, { fields: [cicoPlans.studentId], references: [students.id] }),
  mentor: one(users, { fields: [cicoPlans.mentorId], references: [users.id] }),
  dailyReports: many(cicoDailyReports),
}));

export const cicoDailyReportsRelations = relations(cicoDailyReports, ({ one }) => ({
  plan: one(cicoPlans, { fields: [cicoDailyReports.planId], references: [cicoPlans.id] }),
  student: one(students, { fields: [cicoDailyReports.studentId], references: [students.id] }),
}));

export const hallPassesRelations = relations(hallPasses, ({ one }) => ({
  student: one(students, { fields: [hallPasses.studentId], references: [students.id] }),
  issuer: one(users, { fields: [hallPasses.issuedBy], references: [users.id] }),
}));

export const noContactPairsRelations = relations(noContactPairs, ({ one }) => ({
  student1: one(students, { fields: [noContactPairs.studentId1], references: [students.id] }),
  student2: one(students, { fields: [noContactPairs.studentId2], references: [students.id] }),
  creator: one(users, { fields: [noContactPairs.createdBy], references: [users.id] }),
}));

export const rewardsRedemptionsRelations = relations(rewardsRedemptions, ({ one }) => ({
  student: one(students, { fields: [rewardsRedemptions.studentId], references: [students.id] }),
  reward: one(rewardsCatalog, { fields: [rewardsRedemptions.rewardId], references: [rewardsCatalog.id] }),
}));

export const selCheckinsRelations = relations(selCheckins, ({ one }) => ({
  student: one(students, { fields: [selCheckins.studentId], references: [students.id] }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  student: one(students, { fields: [tasks.studentId], references: [students.id] }),
}));

export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  student: one(students, { fields: [attendanceRecords.studentId], references: [students.id] }),
}));

export const eventsRelations = relations(events, ({ many }) => ({
  checkins: many(eventCheckins),
}));

export const eventCheckinsRelations = relations(eventCheckins, ({ one }) => ({
  event: one(events, { fields: [eventCheckins.eventId], references: [events.id] }),
  student: one(students, { fields: [eventCheckins.studentId], references: [students.id] }),
}));

// Module deployment configuration
export const moduleConfig = pgTable("module_config", {
  id: serial("id").primaryKey(),
  moduleKey: text("module_key").notNull().unique(),
  moduleName: text("module_name").notNull(),
  description: text("description"),
  enabled: boolean("enabled").default(true).notNull(),
  visibleToRoles: text("visible_to_roles").array(),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: varchar("updated_by"),
});

// Role permissions - editable permission matrix
export const rolePermissions = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  feature: text("feature").notNull(),
  role: text("role").notNull(),
  allowed: boolean("allowed").default(false).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: varchar("updated_by"),
});

// Task due date change audit log
export const taskDueDateChanges = pgTable("task_due_date_changes", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id").notNull(),
  oldDueDate: timestamp("old_due_date"),
  newDueDate: timestamp("new_due_date"),
  changedBy: varchar("changed_by").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Calendar upload history
export const calendarUploads = pgTable("calendar_uploads", {
  id: serial("id").primaryKey(),
  academicYear: integer("academic_year").notNull(),
  fileName: text("file_name").notNull(),
  fileData: text("file_data").notNull(),
  fileSize: integer("file_size").notNull(),
  eventsCount: integer("events_count").default(0),
  uploadedBy: varchar("uploaded_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const deviceTypeEnum = pgEnum('device_type', ['chromebook', 'ipad', 'laptop', 'hotspot', 'calculator', 'other']);
export const deviceStatusEnum = pgEnum('device_status', ['available', 'assigned', 'damaged', 'lost', 'retired']);
export const aupTypeEnum = pgEnum('aup_type', ['student', 'staff']);
export const aupSignatureStatusEnum = pgEnum('aup_signature_status', ['signed', 'pending', 'expired']);
export const insuranceStatusEnum = pgEnum('insurance_status', ['active', 'expired', 'cancelled', 'pending']);

export const devices = pgTable("devices", {
  id: serial("id").primaryKey(),
  deviceName: text("device_name").notNull(),
  deviceType: deviceTypeEnum("device_type").notNull(),
  serialNumber: text("serial_number"),
  assetTag: text("asset_tag"),
  status: deviceStatusEnum("status").default("available").notNull(),
  assignedToUserId: varchar("assigned_to_user_id"),
  assignedToStudentId: integer("assigned_to_student_id"),
  checkoutDate: timestamp("checkout_date"),
  returnDate: timestamp("return_date"),
  notes: text("notes"),
  site: text("site"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const aupDocuments = pgTable("aup_documents", {
  id: serial("id").primaryKey(),
  academicYear: integer("academic_year").notNull(),
  aupType: aupTypeEnum("aup_type").notNull(),
  title: text("title").notNull(),
  fileName: text("file_name").notNull(),
  fileData: text("file_data").notNull(),
  fileSize: integer("file_size").notNull(),
  uploadedBy: varchar("uploaded_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const aupSignatures = pgTable("aup_signatures", {
  id: serial("id").primaryKey(),
  aupDocumentId: integer("aup_document_id").notNull(),
  userId: varchar("user_id"),
  studentId: integer("student_id"),
  signerType: aupTypeEnum("signer_type").notNull(),
  academicYear: integer("academic_year").notNull(),
  signedAt: timestamp("signed_at").defaultNow(),
  signedByName: text("signed_by_name"),
  status: aupSignatureStatusEnum("status").default("signed").notNull(),
});

export const insurancePlans = pgTable("insurance_plans", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  academicYear: integer("academic_year").notNull(),
  planType: text("plan_type").notNull(),
  provider: text("provider"),
  status: insuranceStatusEnum("status").default("active").notNull(),
  coverageStart: date("coverage_start"),
  coverageEnd: date("coverage_end"),
  policyNumber: text("policy_number"),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schemas
export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({ id: true, updatedAt: true });
export const insertTaskDueDateChangeSchema = createInsertSchema(taskDueDateChanges).omit({ id: true, createdAt: true });
export const insertCalendarUploadSchema = createInsertSchema(calendarUploads).omit({ id: true, createdAt: true });
export const insertModuleConfigSchema = createInsertSchema(moduleConfig).omit({ id: true, updatedAt: true });
export const insertAeriesConfigSchema = createInsertSchema(aeriesConfig).omit({ id: true, createdAt: true });
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertStudentSchema = createInsertSchema(students).omit({ id: true, createdAt: true });
export const insertIncidentSchema = createInsertSchema(incidents).omit({ id: true, createdAt: true, reporterId: true }); // reporterId handled by backend
export const insertInterventionSchema = createInsertSchema(interventions).omit({ id: true, createdAt: true, staffId: true }); // staffId handled by backend
export const insertPositiveBehaviorSchema = createInsertSchema(positiveBehaviors).omit({ id: true, createdAt: true, awardedBy: true }); // awardedBy handled by backend
export const insertCicoPlanSchema = createInsertSchema(cicoPlans).omit({ id: true, createdAt: true, mentorId: true });
export const insertCicoDailyReportSchema = createInsertSchema(cicoDailyReports).omit({ id: true, createdAt: true, totalPoints: true, maxPoints: true, percentScore: true, metGoal: true });
export const insertHallPassSchema = createInsertSchema(hallPasses).omit({ id: true, createdAt: true, issuedBy: true, returnedAt: true, denialReason: true });
export const insertNoContactPairSchema = createInsertSchema(noContactPairs).omit({ id: true, createdAt: true, createdBy: true });
export const insertRewardsCatalogSchema = createInsertSchema(rewardsCatalog).omit({ id: true, createdAt: true, createdBy: true });
export const insertRewardsRedemptionSchema = createInsertSchema(rewardsRedemptions).omit({ id: true, createdAt: true, redeemedBy: true, fulfilledAt: true });
export const insertSelCheckinSchema = createInsertSchema(selCheckins).omit({ id: true, createdAt: true, followedUpBy: true, followUpNotes: true });
export const insertSelFollowUpTaskSchema = createInsertSchema(selFollowUpTasks).omit({ id: true, createdAt: true, completedAt: true });
export const insertSchoolCalendarSchema = createInsertSchema(schoolCalendar).omit({ id: true, createdAt: true });
export const insertTaskSchema = createInsertSchema(tasks).omit({ id: true, createdAt: true, completedAt: true, completedBy: true });
export const insertTaskNoteSchema = createInsertSchema(taskNotes).omit({ id: true, createdAt: true });
export const insertAttendanceRecordSchema = createInsertSchema(attendanceRecords).omit({ id: true, createdAt: true, recordedBy: true, aeriesSynced: true });
export const insertAnnouncementSchema = createInsertSchema(announcements).omit({ id: true, createdAt: true, authorId: true });
export const insertEventSchema = createInsertSchema(events).omit({ id: true, createdAt: true, createdBy: true });
export const insertEventCheckinSchema = createInsertSchema(eventCheckins).omit({ id: true, checkedInAt: true, checkedInBy: true });
export const insertDeviceSchema = createInsertSchema(devices).omit({ id: true, createdAt: true });
export const insertAupDocumentSchema = createInsertSchema(aupDocuments).omit({ id: true, createdAt: true });
export const insertAupSignatureSchema = createInsertSchema(aupSignatures).omit({ id: true, signedAt: true });
export const insertInsurancePlanSchema = createInsertSchema(insurancePlans).omit({ id: true, createdAt: true });

// Types
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Student = typeof students.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Incident = typeof incidents.$inferSelect;
export type InsertIncident = z.infer<typeof insertIncidentSchema>;
export type Intervention = typeof interventions.$inferSelect;
export type InsertIntervention = z.infer<typeof insertInterventionSchema>;
export type AeriesConfig = typeof aeriesConfig.$inferSelect;
export type InsertAeriesConfig = z.infer<typeof insertAeriesConfigSchema>;
export type PositiveBehavior = typeof positiveBehaviors.$inferSelect;
export type InsertPositiveBehavior = z.infer<typeof insertPositiveBehaviorSchema>;
export type CicoPlan = typeof cicoPlans.$inferSelect;
export type InsertCicoPlan = z.infer<typeof insertCicoPlanSchema>;
export type CicoDailyReport = typeof cicoDailyReports.$inferSelect;
export type InsertCicoDailyReport = z.infer<typeof insertCicoDailyReportSchema>;

export type HallPass = typeof hallPasses.$inferSelect;
export type InsertHallPass = z.infer<typeof insertHallPassSchema>;
export type NoContactPair = typeof noContactPairs.$inferSelect;
export type InsertNoContactPair = z.infer<typeof insertNoContactPairSchema>;
export type NoContactAlert = typeof noContactAlerts.$inferSelect;
export type RewardItem = typeof rewardsCatalog.$inferSelect;
export type InsertRewardItem = z.infer<typeof insertRewardsCatalogSchema>;
export type RewardsRedemption = typeof rewardsRedemptions.$inferSelect;
export type InsertRewardsRedemption = z.infer<typeof insertRewardsRedemptionSchema>;
export type SelCheckin = typeof selCheckins.$inferSelect;
export type InsertSelCheckin = z.infer<typeof insertSelCheckinSchema>;
export type SelFollowUpTask = typeof selFollowUpTasks.$inferSelect;
export type InsertSelFollowUpTask = z.infer<typeof insertSelFollowUpTaskSchema>;
export type SchoolCalendarDay = typeof schoolCalendar.$inferSelect;
export type InsertSchoolCalendarDay = z.infer<typeof insertSchoolCalendarSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type TaskNote = typeof taskNotes.$inferSelect;
export type InsertTaskNote = z.infer<typeof insertTaskNoteSchema>;
export type TaskNoteWithAuthor = TaskNote & { author?: { firstName: string | null; lastName: string | null } | null };
export type TaskWithDetails = Task & { student?: Student | null; assignee?: { firstName: string | null; lastName: string | null; email?: string | null } | null };
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
export type InsertAttendanceRecord = z.infer<typeof insertAttendanceRecordSchema>;
export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type EventCheckin = typeof eventCheckins.$inferSelect;
export type InsertEventCheckin = z.infer<typeof insertEventCheckinSchema>;
export type ModuleConfig = typeof moduleConfig.$inferSelect;
export type InsertModuleConfig = z.infer<typeof insertModuleConfigSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type TaskDueDateChange = typeof taskDueDateChanges.$inferSelect;
export type InsertTaskDueDateChange = z.infer<typeof insertTaskDueDateChangeSchema>;
export type TaskDueDateChangeWithUser = TaskDueDateChange & { changedByUser?: { firstName: string | null; lastName: string | null } | null };
export type CalendarUpload = typeof calendarUploads.$inferSelect;
export type InsertCalendarUpload = z.infer<typeof insertCalendarUploadSchema>;
export type Device = typeof devices.$inferSelect;
export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type AupDocument = typeof aupDocuments.$inferSelect;
export type InsertAupDocument = z.infer<typeof insertAupDocumentSchema>;
export type AupSignature = typeof aupSignatures.$inferSelect;
export type InsertAupSignature = z.infer<typeof insertAupSignatureSchema>;
export type InsurancePlan = typeof insurancePlans.$inferSelect;
export type InsertInsurancePlan = z.infer<typeof insertInsurancePlanSchema>;

// Custom Types for API
export type IncidentWithStudent = Incident & { student: Student; reporter?: { firstName: string | null; lastName: string | null } };
export type InterventionWithDetails = Intervention & { student: Student; incident?: Incident; staff?: { firstName: string | null; lastName: string | null } };
export type PositiveBehaviorWithStudent = PositiveBehavior & { student: Student };
export type CicoPlanWithStudent = CicoPlan & { student: Student };
export type CicoDailyReportWithPlan = CicoDailyReport & { student: Student };
export type HallPassWithStudent = HallPass & { student: Student; issuer?: { firstName: string | null; lastName: string | null } };
export type NoContactPairWithStudents = NoContactPair & { student1: Student; student2: Student };
export type SelCheckinWithStudent = SelCheckin & { student: Student; hasCicoPlan?: boolean };
export type SelFollowUpTaskWithDetails = SelFollowUpTask & { student: Student; assignee?: { firstName: string | null; lastName: string | null }; creator?: { firstName: string | null; lastName: string | null } };
export type AttendanceRecordWithStudent = AttendanceRecord & { student: Student };
export type RewardsRedemptionWithDetails = RewardsRedemption & { student: Student; reward: RewardItem };
export type EventWithCheckins = Event & { checkinCount?: number };
export type DeviceWithAssignee = Device & { assignedUser?: { firstName: string | null; lastName: string | null } | null; assignedStudent?: Student | null };
export type AupDocumentWithSignatureCount = AupDocument & { signatureCount?: number };
export type AupSignatureWithDetails = AupSignature & { document?: AupDocument | null; signer?: { firstName: string | null; lastName: string | null } | null };
export type InsurancePlanWithStudent = InsurancePlan & { student: Student };

export const CALPADS_RACE_CODES: Record<string, string> = {
  '100': 'American Indian or Alaska Native',
  '201': 'Chinese',
  '202': 'Japanese',
  '203': 'Korean',
  '204': 'Vietnamese',
  '205': 'Asian Indian',
  '206': 'Laotian',
  '207': 'Cambodian',
  '208': 'Hmong',
  '299': 'Other Asian',
  '301': 'Native Hawaiian',
  '302': 'Guamanian',
  '303': 'Samoan',
  '399': 'Other Pacific Islander',
  '400': 'Filipino',
  '600': 'Black or African American',
  '700': 'White',
};

export const CALPADS_RACE_GROUPS: Record<string, string[]> = {
  'American Indian or Alaska Native': ['100'],
  'Asian': ['201', '202', '203', '204', '205', '206', '207', '208', '299'],
  'Pacific Islander': ['301', '302', '303', '399'],
  'Filipino': ['400'],
  'Black or African American': ['600'],
  'White': ['700'],
};

export function getCalpadsFederalRaceCategory(hispanicLatino: boolean, raceCodes: string[] | null, raceMissing: boolean, hispanicMissing: boolean): string {
  if (hispanicLatino) return 'Hispanic or Latino';
  if (hispanicMissing && raceMissing) return 'Decline to State';
  if (raceMissing || !raceCodes || raceCodes.length === 0) return 'Decline to State';
  const groups = new Set<string>();
  for (const code of raceCodes) {
    for (const [group, codes] of Object.entries(CALPADS_RACE_GROUPS)) {
      if (codes.includes(code)) {
        groups.add(group);
        break;
      }
    }
  }
  if (groups.size === 0) return 'Decline to State';
  if (groups.size > 1) return 'Two or More Races';
  return Array.from(groups)[0];
}
