
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Replit Auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // Helper to get current user ID
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // --- Profile ---
  app.get(api.profile.get.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    res.json(profile || null);
  });

  app.post(api.profile.update.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.profile.update.input.parse(req.body);
      const profile = await storage.upsertProfile({ ...input, userId });
      res.json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Students ---
  app.get(api.students.list.path, requireAuth, async (req, res) => {
    const students = await storage.getStudents();
    res.json(students);
  });

  app.get(api.students.get.path, requireAuth, async (req, res) => {
    const student = await storage.getStudent(Number(req.params.id));
    if (!student) return res.status(404).json({ message: "Not found" });
    res.json(student);
  });

  app.post(api.students.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.students.create.input.parse(req.body);
      const student = await storage.createStudent(input);
      res.status(201).json(student);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Incidents ---
  app.get(api.incidents.list.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    const filters: any = {};
    
    // Filter by student if provided
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    
    // If teacher, only show their own reports? 
    // Spec says: "teachers can view their records". 
    // Office/District see all.
    if (profile?.role === 'teacher') {
      filters.reporterId = userId;
    }

    const incidents = await storage.getIncidents(filters);
    res.json(incidents);
  });

  app.post(api.incidents.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.incidents.create.input.parse(req.body);
      const incident = await storage.createIncident({ ...input, reporterId: userId });
      res.status(201).json(incident);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get(api.incidents.get.path, requireAuth, async (req, res) => {
    const incident = await storage.getIncident(Number(req.params.id));
    if (!incident) return res.status(404).json({ message: "Not found" });
    res.json(incident);
  });

  // --- Interventions ---
  app.get(api.interventions.list.path, requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.incidentId) filters.incidentId = Number(req.query.incidentId);
    
    const interventions = await storage.getInterventions(filters);
    res.json(interventions);
  });

  app.post(api.interventions.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.interventions.create.input.parse(req.body);
      const intervention = await storage.createIntervention({ ...input, staffId: userId });
      res.status(201).json(intervention);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Analytics ---
  app.get(api.analytics.dashboard.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    
    // Only district admin or office should see full analytics?
    if (profile?.role !== 'district_admin' && profile?.role !== 'office') {
       return res.status(403).json({ message: "Forbidden" });
    }

    const stats = await storage.getAnalytics();
    res.json(stats);
  });

  // --- Aeries Integration ---
  app.get(api.aeries.getConfig.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') return res.status(403).json({ message: "Forbidden" });

    const config = await storage.getAeriesConfig();
    res.json(config || null);
  });

  app.post(api.aeries.updateConfig.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') return res.status(403).json({ message: "Forbidden" });

    try {
      const input = api.aeries.updateConfig.input.parse(req.body);
      const config = await storage.upsertAeriesConfig(input);
      res.json(config);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.post(api.aeries.syncStudents.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') return res.status(403).json({ message: "Forbidden" });

    const config = await storage.getAeriesConfig();
    if (!config) return res.status(400).json({ message: "Aeries not configured" });

    // Mock Aeries API response for MVP
    const mockStudents = [
      { StudentID: "A101", FirstName: "John", LastName: "Doe", Grade: 9 },
      { StudentID: "A102", FirstName: "Jane", LastName: "Smit", Grade: 10 }
    ];

    let count = 0;
    for (const s of mockStudents) {
      const existing = await storage.getStudents();
      if (!existing.find(st => st.studentId === s.StudentID)) {
        await storage.createStudent({
          firstName: s.FirstName,
          lastName: s.LastName,
          studentId: s.StudentID,
          grade: s.Grade,
          aeriesId: s.StudentID
        });
        count++;
      }
    }
    res.json({ count });
  });

  app.post(api.aeries.exportIncidents.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') return res.status(403).json({ message: "Forbidden" });

    const config = await storage.getAeriesConfig();
    if (!config) return res.status(400).json({ message: "Aeries not configured" });

    const incidents = await storage.getIncidents();
    const toExport = incidents.filter(i => !i.aeriesIncidentId);

    // Mock Export process
    for (const incident of toExport) {
      await storage.updateIncidentAeriesId(incident.id, Math.floor(Math.random() * 10000));
    }

    res.json({ count: toExport.length });
  });

  // Seed Data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const students = await storage.getStudents();
  if (students.length === 0) {
    console.log("Seeding database...");
    
    // Create dummy students
    const s1 = await storage.createStudent({ firstName: "Alice", lastName: "Smith", studentId: "S1001", grade: 9 });
    const s2 = await storage.createStudent({ firstName: "Bob", lastName: "Jones", studentId: "S1002", grade: 10 });
    const s3 = await storage.createStudent({ firstName: "Charlie", lastName: "Brown", studentId: "S1003", grade: 8 });

    // Note: We can't easily seed incidents linked to *specific users* because we don't know the Replit Auth IDs ahead of time.
    // We will rely on users creating data.
    console.log("Seeding complete.");
  }
}
