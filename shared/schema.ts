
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
  aeriesId: text("aeries_id"), // SIS mapping
  createdAt: timestamp("created_at").defaultNow(),
});

export const incidents = pgTable("incidents", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id),
  reporterId: varchar("reporter_id").notNull(), // Link to users table
  type: incidentTypeEnum("type").notNull(),
  description: text("description").notNull(),
  location: text("location"),
  aeriesIncidentId: integer("aeries_incident_id"), // SIS mapping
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

// Relations
export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));

export const studentsRelations = relations(students, ({ many }) => ({
  incidents: many(incidents),
  interventions: many(interventions),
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

// Schemas
export const insertAeriesConfigSchema = createInsertSchema(aeriesConfig).omit({ id: true, createdAt: true });
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true });
export const insertStudentSchema = createInsertSchema(students).omit({ id: true, createdAt: true });
export const insertIncidentSchema = createInsertSchema(incidents).omit({ id: true, createdAt: true, reporterId: true }); // reporterId handled by backend
export const insertInterventionSchema = createInsertSchema(interventions).omit({ id: true, createdAt: true, staffId: true }); // staffId handled by backend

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

// Custom Types for API
export type IncidentWithStudent = Incident & { student: Student; reporter?: { firstName: string | null; lastName: string | null } };
export type InterventionWithDetails = Intervention & { student: Student; incident?: Incident; staff?: { firstName: string | null; lastName: string | null } };
