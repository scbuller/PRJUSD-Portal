
import { pgTable, text, serial, integer, boolean, timestamp, varchar, date, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Import auth models - CRITICAL for Replit Auth
export * from "./models/auth";
import { users } from "./models/auth";

// Enums
export const userRoleEnum = pgEnum('user_role', ['teacher', 'office', 'district_admin']);
export const incidentTypeEnum = pgEnum('incident_type', ['behavioral', 'attendance', 'academic', 'bullying', 'other']);
export const interventionTypeEnum = pgEnum('intervention_type', ['counseling', 'parent_conference', 'detention', 'suspension', 'referral', 'other']);

// PBIS referral level classification
export const referralLevelEnum = pgEnum('referral_level', ['minor', 'major']);

// SWIS-inspired enums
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
  'pacific_islander', 'white', 'two_or_more', 'not_specified'
]);

// PBIS positive behavior expectations
export const pbisExpectationEnum = pgEnum('pbis_expectation', [
  'respect', 'responsibility', 'safety', 'kindness', 'perseverance', 'integrity'
]);

// Tables
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique(), // Link to users table
  role: userRoleEnum("role").default('teacher').notNull(),
  title: text("title"),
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
  iepStatus: boolean("iep_status").default(false),
  elStatus: boolean("el_status").default(false),
  aeriesId: text("aeries_id"),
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

// Relations
export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));

export const studentsRelations = relations(students, ({ many }) => ({
  incidents: many(incidents),
  interventions: many(interventions),
  positiveBehaviors: many(positiveBehaviors),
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

// Schemas
export const insertAeriesConfigSchema = createInsertSchema(aeriesConfig).omit({ id: true, createdAt: true });
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertStudentSchema = createInsertSchema(students).omit({ id: true, createdAt: true });
export const insertIncidentSchema = createInsertSchema(incidents).omit({ id: true, createdAt: true, reporterId: true }); // reporterId handled by backend
export const insertInterventionSchema = createInsertSchema(interventions).omit({ id: true, createdAt: true, staffId: true }); // staffId handled by backend
export const insertPositiveBehaviorSchema = createInsertSchema(positiveBehaviors).omit({ id: true, createdAt: true, awardedBy: true }); // awardedBy handled by backend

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

// Custom Types for API
export type IncidentWithStudent = Incident & { student: Student; reporter?: { firstName: string | null; lastName: string | null } };
export type InterventionWithDetails = Intervention & { student: Student; incident?: Incident; staff?: { firstName: string | null; lastName: string | null } };
export type PositiveBehaviorWithStudent = PositiveBehavior & { student: Student };
