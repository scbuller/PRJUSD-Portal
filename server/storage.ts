
import { db } from "./db";
import { 
  users, profiles, students, incidents, interventions,
  type User, type InsertUser, type Profile, type InsertProfile,
  type Student, type InsertStudent, type Incident, type InsertIncident,
  type Intervention, type InsertIntervention
} from "@shared/schema";
import { eq, desc, and, count, sql } from "drizzle-orm";
import { IAuthStorage } from "./replit_integrations/auth/storage";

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
  
  // Interventions
  getInterventions(filters?: { studentId?: number; incidentId?: number }): Promise<(Intervention & { student: Student })[]>;
  createIntervention(intervention: InsertIntervention & { staffId: string }): Promise<Intervention>;

  // Analytics
  getAnalytics(): Promise<any>;

  // Aeries Config
  getAeriesConfig(): Promise<AeriesConfig | undefined>;
  upsertAeriesConfig(config: InsertAeriesConfig): Promise<AeriesConfig>;
  updateStudentAeriesId(id: number, aeriesId: string): Promise<void>;
  updateIncidentAeriesId(id: number, aeriesIncidentId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Auth methods (re-implementing or delegating if needed, but here we implement IAuthStorage interface)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: InsertUser): Promise<User> {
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
    let query = db.select({
      id: incidents.id,
      studentId: incidents.studentId,
      reporterId: incidents.reporterId,
      type: incidents.type,
      description: incidents.description,
      location: incidents.location,
      occurredAt: incidents.occurredAt,
      createdAt: incidents.createdAt,
      student: students
    })
    .from(incidents)
    .innerJoin(students, eq(incidents.studentId, students.id))
    .orderBy(desc(incidents.occurredAt));

    if (filters?.studentId) {
      query.where(eq(incidents.studentId, filters.studentId));
    }
    
    // Note: Drizzle query builder 'where' overwrites previous where. 
    // To support multiple filters, we need to construct the condition.
    const conditions = [];
    if (filters?.studentId) conditions.push(eq(incidents.studentId, filters.studentId));
    if (filters?.reporterId) conditions.push(eq(incidents.reporterId, filters.reporterId));
    
    if (conditions.length > 0) {
      // @ts-ignore - weird type issue with spread and and()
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

  // Interventions
  async getInterventions(filters?: { studentId?: number; incidentId?: number }): Promise<(Intervention & { student: Student })[]> {
    const query = db.select({
      id: interventions.id,
      incidentId: interventions.incidentId,
      studentId: interventions.studentId,
      staffId: interventions.staffId,
      type: interventions.type,
      description: interventions.description,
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
}

export const storage = new DatabaseStorage();
// Export authStorage for Replit Auth integration
export const authStorage = storage;
