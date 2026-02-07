
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertDeviceSchema, insertAupSignatureSchema, insertInsurancePlanSchema, insertCustomRoleSchema, insertItSiteSchema, insertItRoomSchema, insertItUserSchema, insertAssetSchema, insertAssetCustomFieldDefinitionSchema, insertAssetCustomFieldValueSchema, insertAssetTimelineEventSchema, insertAssetFileSchema, insertAssetLinkSchema, insertAssetScheduleSchema, insertAssetTagHistorySchema, insertAssetRoomHistorySchema, insertDuplicateAssetTagLogSchema, insertItTicketSchema, insertTicketApprovalSchema, insertTicketFollowerSchema, insertTicketTimelineEntrySchema, insertTicketEmailSchema, insertPartsLaborSchema, insertSlaConfigSchema, insertFineSchema, insertFinePaymentSchema, insertFineAdjustmentSchema, insertTimeEntrySchema, insertMileageEntrySchema, insertAuditSessionSchema, insertAuditScanSchema, insertAuditLogSchema, insertSyncConfigSchema, insertInsurancePolicySchema, insertAupTemplateSchema, insertItAupSignatureSchema, insertDeviceAssignmentSchema, insertBatchSessionSchema, insertClassroomLoanerSchema, insertZoomMeetingSchema, insertZoomChatMessageSchema, insertZoomPhoneLogSchema, insertItCalendarEventSchema, insertRoomReservationSchema, insertComplianceReviewSchema, insertFundingRestrictionSchema } from "@shared/schema";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import PDFDocument from "pdfkit";
import multer from "multer";
import { parseCalendarPDF } from "./calendarParser";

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

  app.patch(api.incidents.updateConsequence.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Forbidden" });
    }
    try {
      const input = api.incidents.updateConsequence.input.parse(req.body);
      const updates: any = {};
      if (input.consequenceStatus) updates.consequenceStatus = input.consequenceStatus;
      if (input.consequenceNotes !== undefined) updates.consequenceNotes = input.consequenceNotes;
      if (input.adminAction) updates.adminAction = input.adminAction;
      if (input.followUpDate) updates.followUpDate = new Date(input.followUpDate);
      if (input.teacherNotified !== undefined) updates.teacherNotified = input.teacherNotified;
      if (input.consequenceStatus === 'completed') {
        updates.resolvedAt = new Date();
        updates.resolvedBy = userId;
      }
      const incident = await storage.updateIncidentConsequence(Number(req.params.id), updates);
      if (!incident) return res.status(404).json({ message: "Not found" });
      res.json(incident);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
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
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
       return res.status(403).json({ message: "Forbidden" });
    }

    const stats = await storage.getAnalytics();
    res.json(stats);
  });

  // --- ODR Analytics ---
  app.get(api.odr.analytics.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filters: any = {};
    if (req.query.dateFrom) filters.dateFrom = req.query.dateFrom;
    if (req.query.dateTo) filters.dateTo = req.query.dateTo;
    if (req.query.grade) filters.grade = Number(req.query.grade);
    if (req.query.location) filters.location = req.query.location;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.motivation) filters.motivation = req.query.motivation;
    if (req.query.timeOfDay) filters.timeOfDay = req.query.timeOfDay;

    const data = await storage.getOdrAnalytics(filters);
    res.json(data);
  });

  app.get(api.odr.equity.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filters: any = {};
    if (req.query.dateFrom) filters.dateFrom = req.query.dateFrom;
    if (req.query.dateTo) filters.dateTo = req.query.dateTo;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.location) filters.location = req.query.location;

    const data = await storage.getEquityReport(filters);
    res.json(data);
  });

  // --- Export: ODR Analytics CSV ---
  app.get('/api/export/odr/csv', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filters: any = {};
    if (req.query.dateFrom) filters.dateFrom = req.query.dateFrom;
    if (req.query.dateTo) filters.dateTo = req.query.dateTo;
    if (req.query.grade) filters.grade = Number(req.query.grade);
    if (req.query.location) filters.location = req.query.location;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.motivation) filters.motivation = req.query.motivation;

    const data = await storage.getOdrAnalytics(filters);
    const sections: string[] = [];

    sections.push(`PRJUSD Portal - ODR Report Export`);
    sections.push(`Generated: ${new Date().toLocaleDateString()}`);
    sections.push(``);

    sections.push(`Total Referrals,${data.totalReferrals}`);
    sections.push(`Average Per School Day,${data.avgPerSchoolDay}`);
    sections.push(``);

    sections.push(`--- Referrals by Problem Behavior ---`);
    sections.push(`Behavior,Count`);
    data.byBehavior.forEach((r: any) => sections.push(`${r.type},${r.count}`));
    sections.push(``);

    sections.push(`--- Referrals by Location ---`);
    sections.push(`Location,Count`);
    data.byLocation.forEach((r: any) => sections.push(`${r.location},${r.count}`));
    sections.push(``);

    sections.push(`--- Referrals by Time of Day ---`);
    sections.push(`Time of Day,Count`);
    data.byTimeOfDay.forEach((r: any) => sections.push(`${r.timeOfDay},${r.count}`));
    sections.push(``);

    sections.push(`--- Referrals by Day of Week ---`);
    sections.push(`Day,Count`);
    data.byDayOfWeek.forEach((r: any) => sections.push(`${r.dayName},${r.count}`));
    sections.push(``);

    sections.push(`--- Referrals by Motivation ---`);
    sections.push(`Motivation,Count`);
    data.byMotivation.forEach((r: any) => sections.push(`${r.motivation},${r.count}`));
    sections.push(``);

    sections.push(`--- Monthly Trend ---`);
    sections.push(`Month,Count`);
    data.byMonth.forEach((r: any) => sections.push(`${r.month},${r.count}`));
    sections.push(``);

    sections.push(`--- Top Students by Referral Count ---`);
    sections.push(`Student,Grade,Count`);
    data.topStudents.forEach((r: any) => sections.push(`"${r.lastName}, ${r.firstName}",${r.grade},${r.count}`));

    const csv = sections.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="odr_report_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  });

  // --- Export: Equity Report CSV ---
  app.get('/api/export/equity/csv', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filters: any = {};
    if (req.query.dateFrom) filters.dateFrom = req.query.dateFrom;
    if (req.query.dateTo) filters.dateTo = req.query.dateTo;

    const data = await storage.getEquityReport(filters);
    const sections: string[] = [];

    sections.push(`PRJUSD Portal - Equity Report Export`);
    sections.push(`Generated: ${new Date().toLocaleDateString()}`);
    sections.push(`For CA LCAP Reporting`);
    sections.push(``);

    sections.push(`--- Disproportionality by Race/Ethnicity ---`);
    sections.push(`Ethnicity,Referral Count,Student Count,Rate per Student`);
    data.byEthnicity.forEach((r: any) => sections.push(`${r.ethnicity},${r.referralCount},${r.studentCount},${r.rate.toFixed(2)}`));
    sections.push(``);

    sections.push(`--- Disproportionality by Gender ---`);
    sections.push(`Gender,Referral Count,Student Count,Rate per Student`);
    data.byGender.forEach((r: any) => sections.push(`${r.gender},${r.referralCount},${r.studentCount},${r.rate.toFixed(2)}`));
    sections.push(``);

    sections.push(`--- Disproportionality by IEP Status ---`);
    sections.push(`IEP Status,Referral Count,Student Count,Rate per Student`);
    data.byIep.forEach((r: any) => sections.push(`${r.iepStatus ? 'IEP' : 'No IEP'},${r.referralCount},${r.studentCount},${r.rate.toFixed(2)}`));
    sections.push(``);

    sections.push(`--- Disproportionality by Grade Level ---`);
    sections.push(`Grade,Referral Count,Student Count,Rate per Student`);
    data.byGrade.forEach((r: any) => sections.push(`Grade ${r.grade},${r.referralCount},${r.studentCount},${r.rate.toFixed(2)}`));

    const csv = sections.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="equity_report_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  });

  // --- Export: ODR Report PDF ---
  app.get('/api/export/odr/pdf', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filters: any = {};
    if (req.query.dateFrom) filters.dateFrom = req.query.dateFrom;
    if (req.query.dateTo) filters.dateTo = req.query.dateTo;
    if (req.query.grade) filters.grade = Number(req.query.grade);
    if (req.query.location) filters.location = req.query.location;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.motivation) filters.motivation = req.query.motivation;

    const data = await storage.getOdrAnalytics(filters);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="odr_report_${new Date().toISOString().slice(0, 10)}.pdf"`);

    const doc = new PDFDocument({ size: 'LETTER', margin: 50 });
    doc.pipe(res);

    doc.fontSize(20).text('ODR Report', { align: 'center' });
    doc.fontSize(10).text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`Total Referrals: ${data.totalReferrals}`);
    doc.text(`Average Per School Day: ${data.avgPerSchoolDay}`);
    doc.moveDown();

    const addTable = (title: string, headers: string[], rows: string[][]) => {
      doc.fontSize(14).text(title, { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(9);
      const colWidth = (doc.page.width - 100) / headers.length;
      let y = doc.y;
      headers.forEach((h, i) => {
        doc.text(h, 50 + i * colWidth, y, { width: colWidth, continued: false });
      });
      doc.moveDown(0.3);
      doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).stroke();
      doc.moveDown(0.3);
      rows.forEach(row => {
        if (doc.y > doc.page.height - 80) {
          doc.addPage();
        }
        y = doc.y;
        row.forEach((cell, i) => {
          doc.text(cell, 50 + i * colWidth, y, { width: colWidth, continued: false });
        });
        doc.moveDown(0.2);
      });
      doc.moveDown();
    };

    addTable('Referrals by Problem Behavior', ['Behavior', 'Count'],
      data.byBehavior.map((r: any) => [r.type, String(r.count)]));

    addTable('Referrals by Location', ['Location', 'Count'],
      data.byLocation.map((r: any) => [r.location, String(r.count)]));

    addTable('Referrals by Time of Day', ['Time of Day', 'Count'],
      data.byTimeOfDay.map((r: any) => [r.timeOfDay, String(r.count)]));

    addTable('Referrals by Day of Week', ['Day', 'Count'],
      data.byDayOfWeek.map((r: any) => [r.dayName, String(r.count)]));

    addTable('Referrals by Motivation', ['Motivation', 'Count'],
      data.byMotivation.map((r: any) => [r.motivation, String(r.count)]));

    addTable('Monthly Trend', ['Month', 'Count'],
      data.byMonth.map((r: any) => [r.month, String(r.count)]));

    addTable('Top Students', ['Student', 'Grade', 'Count'],
      data.topStudents.map((r: any) => [`${r.lastName}, ${r.firstName}`, String(r.grade), String(r.count)]));

    doc.end();
  });

  // --- Export: Equity Report PDF ---
  app.get('/api/export/equity/pdf', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filters: any = {};
    if (req.query.dateFrom) filters.dateFrom = req.query.dateFrom;
    if (req.query.dateTo) filters.dateTo = req.query.dateTo;

    const data = await storage.getEquityReport(filters);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="equity_report_${new Date().toISOString().slice(0, 10)}.pdf"`);

    const doc = new PDFDocument({ size: 'LETTER', margin: 50 });
    doc.pipe(res);

    doc.fontSize(20).text('Equity Report', { align: 'center' });
    doc.fontSize(10).text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.fontSize(10).text('For CA LCAP Reporting', { align: 'center' });
    doc.moveDown();

    const addTable = (title: string, headers: string[], rows: string[][]) => {
      doc.fontSize(14).text(title, { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(9);
      const colWidth = (doc.page.width - 100) / headers.length;
      let y = doc.y;
      headers.forEach((h, i) => {
        doc.text(h, 50 + i * colWidth, y, { width: colWidth, continued: false });
      });
      doc.moveDown(0.3);
      doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).stroke();
      doc.moveDown(0.3);
      rows.forEach(row => {
        if (doc.y > doc.page.height - 80) {
          doc.addPage();
        }
        y = doc.y;
        row.forEach((cell, i) => {
          doc.text(cell, 50 + i * colWidth, y, { width: colWidth, continued: false });
        });
        doc.moveDown(0.2);
      });
      doc.moveDown();
    };

    addTable('Disproportionality by Race/Ethnicity', ['Ethnicity', 'Referrals', 'Students', 'Rate'],
      data.byEthnicity.map((r: any) => [r.ethnicity, String(r.referralCount), String(r.studentCount), r.rate.toFixed(2)]));

    addTable('Disproportionality by Gender', ['Gender', 'Referrals', 'Students', 'Rate'],
      data.byGender.map((r: any) => [r.gender, String(r.referralCount), String(r.studentCount), r.rate.toFixed(2)]));

    addTable('Disproportionality by IEP Status', ['IEP Status', 'Referrals', 'Students', 'Rate'],
      data.byIep.map((r: any) => [r.iepStatus ? 'IEP' : 'No IEP', String(r.referralCount), String(r.studentCount), r.rate.toFixed(2)]));

    addTable('Disproportionality by Grade Level', ['Grade', 'Referrals', 'Students', 'Rate'],
      data.byGrade.map((r: any) => [`Grade ${r.grade}`, String(r.referralCount), String(r.studentCount), r.rate.toFixed(2)]));

    doc.end();
  });

  // --- Heatmap ---
  app.get(api.heatmap.data.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Forbidden" });
    }

    const filters: any = {};
    if (req.query.dateFrom) filters.dateFrom = req.query.dateFrom;
    if (req.query.dateTo) filters.dateTo = req.query.dateTo;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.grade) filters.grade = Number(req.query.grade);

    const data = await storage.getHeatmapData(filters);
    res.json(data);
  });

  // --- Positive Behaviors ---
  app.get(api.positiveBehaviors.leaderboard.path, requireAuth, async (req, res) => {
    const leaderboard = await storage.getPositiveBehaviorLeaderboard();
    res.json(leaderboard);
  });

  app.get(api.positiveBehaviors.list.path, requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    const behaviors = await storage.getPositiveBehaviors(filters);
    res.json(behaviors);
  });

  app.post(api.positiveBehaviors.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.positiveBehaviors.create.input.parse(req.body);
      const pb = await storage.createPositiveBehavior({ ...input, awardedBy: userId });
      res.status(201).json(pb);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- CICO (Check-In/Check-Out) ---
  app.get(api.cico.plans.list.path, requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.status) filters.status = req.query.status;
    const plans = await storage.getCicoPlans(filters);
    res.json(plans);
  });

  app.get(api.cico.plans.get.path, requireAuth, async (req, res) => {
    const plan = await storage.getCicoPlan(Number(req.params.id));
    if (!plan) return res.status(404).json({ message: "Not found" });
    res.json(plan);
  });

  app.post(api.cico.plans.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const body = { ...req.body };
      if (typeof body.startDate === 'string') body.startDate = new Date(body.startDate);
      if (typeof body.endDate === 'string') body.endDate = new Date(body.endDate);
      const input = api.cico.plans.create.input.parse(body);
      const plan = await storage.createCicoPlan({ ...input, mentorId: userId });
      res.status(201).json(plan);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch(api.cico.plans.update.path, requireAuth, async (req: any, res) => {
    try {
      const input = api.cico.plans.update.input.parse(req.body);
      const updates: any = {};
      if (input.status) updates.status = input.status;
      if (input.goalPercent) updates.goalPercent = input.goalPercent;
      if (input.endDate) updates.endDate = new Date(input.endDate);
      if (input.notes !== undefined) updates.notes = input.notes;
      const plan = await storage.updateCicoPlan(Number(req.params.id), updates);
      res.json(plan);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get(api.cico.dailyReports.list.path, requireAuth, async (req, res) => {
    const reports = await storage.getCicoDailyReports(Number(req.params.planId));
    res.json(reports);
  });

  app.post(api.cico.dailyReports.create.path, requireAuth, async (req: any, res) => {
    try {
      const planId = Number(req.params.planId);
      const body = { ...req.body };
      if (typeof body.reportDate === 'string') body.reportDate = new Date(body.reportDate);
      const input = api.cico.dailyReports.create.input.parse(body);
      const report = await storage.createCicoDailyReport({ ...input, planId });
      res.status(201).json(report);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- At-Risk Alerts ---
  app.get(api.alerts.atRisk.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Forbidden" });
    }
    const alerts = await storage.getAtRiskStudents();
    res.json(alerts);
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

  // --- Hall Passes ---
  app.get(api.hallPasses.active.path, requireAuth, async (req: any, res) => {
    const passes = await storage.getActiveHallPasses();
    res.json(passes);
  });

  app.get(api.hallPasses.list.path, requireAuth, async (req: any, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.status) filters.status = req.query.status;
    const passes = await storage.getHallPasses(filters);
    res.json(passes);
  });

  app.post(api.hallPasses.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.hallPasses.create.input.parse(req.body);
      const conflict = await storage.checkNoContactConflict(input.studentId);
      if (conflict.hasConflict) {
        const deniedPass = await storage.denyHallPass({ ...input, issuedBy: userId, denialReason: `No-contact conflict with ${conflict.conflictStudentName}` });
        const alert = await storage.createNoContactAlert({
          noContactPairId: conflict.pairId!,
          hallPassId: deniedPass.id,
          triggerStudentId: input.studentId,
          conflictStudentId: conflict.conflictStudentId!,
        });
        return res.json({ denied: true, reason: `No-contact conflict with ${conflict.conflictStudentName}`, pass: deniedPass, alert });
      }
      const pass = await storage.createHallPass({ ...input, issuedBy: userId });
      res.status(201).json(pass);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch(api.hallPasses.return.path, requireAuth, async (req: any, res) => {
    const pass = await storage.returnHallPass(Number(req.params.id));
    res.json(pass);
  });

  // --- No-Contact Pairs ---
  app.get(api.noContact.alerts.path, requireAuth, async (req: any, res) => {
    const alerts = await storage.getNoContactAlerts();
    res.json(alerts);
  });

  app.patch(api.noContact.acknowledgeAlert.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const alert = await storage.acknowledgeNoContactAlert(Number(req.params.id), userId);
    res.json(alert);
  });

  app.get(api.noContact.list.path, requireAuth, async (req: any, res) => {
    const pairs = await storage.getNoContactPairs();
    res.json(pairs);
  });

  app.post(api.noContact.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    try {
      const input = api.noContact.create.input.parse(req.body);
      const pair = await storage.createNoContactPair({ ...input, createdBy: userId });
      res.status(201).json(pair);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch(api.noContact.deactivate.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    const pair = await storage.deactivateNoContactPair(Number(req.params.id));
    res.json(pair);
  });

  // --- Rewards ---
  app.get(api.rewards.catalog.path, requireAuth, async (req: any, res) => {
    const items = await storage.getRewardsCatalog();
    res.json(items);
  });

  app.post(api.rewards.createItem.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    try {
      const input = api.rewards.createItem.input.parse(req.body);
      const item = await storage.createRewardItem({ ...input, createdBy: userId });
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch(api.rewards.updateItem.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    const { name, description, pointCost, category, quantityAvailable, isActive } = req.body;
    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (pointCost !== undefined) updates.pointCost = Number(pointCost);
    if (category !== undefined) updates.category = category;
    if (quantityAvailable !== undefined) updates.quantityAvailable = Number(quantityAvailable);
    if (isActive !== undefined) updates.isActive = isActive;
    const item = await storage.updateRewardItem(Number(req.params.id), updates);
    res.json(item);
  });

  app.get(api.rewards.balance.path, requireAuth, async (req: any, res) => {
    const balance = await storage.getStudentPointBalance(Number(req.params.studentId));
    res.json({ balance });
  });

  app.get(api.rewards.redemptions.path, requireAuth, async (req: any, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    const redemptions = await storage.getRewardsRedemptions(filters);
    res.json(redemptions);
  });

  app.post(api.rewards.redeem.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.rewards.redeem.input.parse(req.body);
      const balance = await storage.getStudentPointBalance(input.studentId);
      if (balance < input.pointsSpent) {
        return res.status(400).json({ message: "Insufficient points balance" });
      }
      const redemption = await storage.createRewardsRedemption({ ...input, redeemedBy: userId });
      res.status(201).json(redemption);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- SEL Check-Ins ---
  app.get(api.sel.list.path, requireAuth, async (req: any, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.needsFollowUp === 'true') filters.needsFollowUp = true;
    const checkins = await storage.getSelCheckins(filters);
    const activeCicoPlans = await storage.getCicoPlans({ status: 'active' });
    const cicoStudentIds = new Set(activeCicoPlans.map((p: any) => p.studentId));
    const enriched = checkins.map((c: any) => ({
      ...c,
      hasCicoPlan: cicoStudentIds.has(c.studentId),
    }));
    res.json(enriched);
  });

  app.post(api.sel.create.path, requireAuth, async (req: any, res) => {
    try {
      const input = api.sel.create.input.parse(req.body);
      const checkin = await storage.createSelCheckin(input);
      res.status(201).json(checkin);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.post("/api/sel-checkins/public", async (req: any, res) => {
    try {
      const { studentIdNumber, mood, note, needsToTalk, talkAboutReason } = req.body;
      if (!studentIdNumber || !mood) {
        return res.status(400).json({ message: "Student ID and mood are required" });
      }
      const student = await storage.getStudentByStudentId(studentIdNumber);
      if (!student) {
        return res.status(404).json({ message: "Student ID not found. Please check your ID number and try again." });
      }
      const validMoods = ['great', 'good', 'okay', 'struggling', 'crisis'];
      if (!validMoods.includes(mood)) {
        return res.status(400).json({ message: "Invalid mood selection" });
      }
      if (needsToTalk && !talkAboutReason?.trim()) {
        return res.status(400).json({ message: "Please tell us what you'd like to talk about" });
      }
      const checkin = await storage.createSelCheckin({
        studentId: student.id,
        mood,
        note: note || null,
        needsFollowUp: needsToTalk || false,
        talkAboutReason: needsToTalk ? talkAboutReason : null,
      });
      res.status(201).json({ success: true, checkinId: checkin.id });
    } catch (err) {
      console.error("Public SEL check-in error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  });

  app.patch(api.sel.update.path, requireAuth, async (req: any, res) => {
    const { followUpNotes, needsFollowUp, followUpBy } = req.body;
    const updates: any = {};
    if (followUpNotes !== undefined) updates.followUpNotes = followUpNotes;
    if (needsFollowUp !== undefined) updates.needsFollowUp = needsFollowUp;
    if (followUpBy !== undefined) updates.followUpBy = followUpBy;
    const checkin = await storage.updateSelCheckin(Number(req.params.id), updates);
    res.json(checkin);
  });

  // --- SEL Follow-Up Tasks ---
  app.get("/api/sel-tasks", requireAuth, async (req: any, res) => {
    const filters: any = {};
    if (req.query.assignedTo) filters.assignedTo = req.query.assignedTo;
    if (req.query.status) filters.status = req.query.status;
    const tasks = await storage.getSelFollowUpTasks(filters);
    res.json(tasks);
  });

  app.post("/api/sel-tasks", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { studentId, checkinId, assignedTo, reason, dueDate, notes } = req.body;
      if (!studentId || !assignedTo || !reason) {
        return res.status(400).json({ message: "Student, assignee, and reason are required" });
      }
      const task = await storage.createSelFollowUpTask({
        studentId,
        checkinId: checkinId || null,
        assignedTo,
        reason,
        dueDate: dueDate ? new Date(dueDate) : null,
        notes: notes || null,
        status: 'open',
        createdBy: userId,
      });
      try {
        await storage.createTask({
          taskType: 'sel_followup',
          title: `SEL Follow-Up: ${reason.substring(0, 50)}`,
          description: reason,
          assignedTo,
          studentId,
          sourceId: task.id,
          status: 'open',
          priority: 1,
          dueDate: dueDate ? new Date(dueDate) : null,
          notes: notes || null,
          createdBy: userId,
        });
      } catch (e) {
        console.error("Failed to create universal task for SEL follow-up:", e);
      }
      res.status(201).json(task);
    } catch (err) {
      console.error("Create SEL task error:", err);
      res.status(500).json({ message: "Failed to create task" });
    }
  });

  app.patch("/api/sel-tasks/:id", requireAuth, async (req: any, res) => {
    const { status, notes } = req.body;
    const updates: any = {};
    if (status) updates.status = status;
    if (notes !== undefined) updates.notes = notes;
    if (status === 'completed') updates.completedAt = new Date();
    const task = await storage.updateSelFollowUpTask(Number(req.params.id), updates);
    try {
      const universalTasks = await storage.getTasks({ taskType: 'sel_followup' });
      const matching = universalTasks.find((t: any) => t.sourceId === Number(req.params.id));
      if (matching) {
        const universalUpdates: any = {};
        if (status) universalUpdates.status = status;
        if (notes !== undefined) universalUpdates.notes = notes;
        if (status === 'completed') {
          universalUpdates.completedAt = new Date();
          universalUpdates.completedBy = req.user.claims.sub;
        }
        await storage.updateTask(matching.id, universalUpdates);
      }
    } catch (e) {
      console.error("Failed to sync SEL task update to universal tasks:", e);
    }
    res.json(task);
  });

  // --- Attendance ---
  app.get(api.attendance.summary.path, requireAuth, async (req: any, res) => {
    const summary = await storage.getAttendanceSummary();
    res.json(summary);
  });

  app.get(api.attendance.list.path, requireAuth, async (req: any, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.date) filters.date = req.query.date;
    if (req.query.status) filters.status = req.query.status;
    const records = await storage.getAttendanceRecords(filters);
    res.json(records);
  });

  app.post(api.attendance.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.attendance.create.input.parse(req.body);
      const record = await storage.createAttendanceRecord({ ...input, recordedBy: userId });
      res.status(201).json(record);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Announcements ---
  app.get(api.announcements.list.path, requireAuth, async (req: any, res) => {
    const filters: any = {};
    if (req.query.isActive === 'true') filters.isActive = true;
    const announcements = await storage.getAnnouncements(filters);
    res.json(announcements);
  });

  app.post(api.announcements.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    try {
      const input = api.announcements.create.input.parse(req.body);
      const announcement = await storage.createAnnouncement({ ...input, authorId: userId });
      res.status(201).json(announcement);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch(api.announcements.update.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    const announcement = await storage.updateAnnouncement(Number(req.params.id), req.body);
    res.json(announcement);
  });

  // --- Events ---
  app.get(api.events.list.path, requireAuth, async (req: any, res) => {
    const events = await storage.getEvents();
    res.json(events);
  });

  app.post(api.events.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    try {
      const input = api.events.create.input.parse(req.body);
      const event = await storage.createEvent({ ...input, createdBy: userId });
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get(api.events.checkins.path, requireAuth, async (req: any, res) => {
    const checkins = await storage.getEventCheckins(Number(req.params.eventId));
    res.json(checkins);
  });

  app.post(api.events.checkin.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const eventId = Number(req.params.eventId);
      const input = api.events.checkin.input.parse(req.body);
      const checkin = await storage.createEventCheckin({ ...input, eventId, checkedInBy: userId });
      res.status(201).json(checkin);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Staff / Profiles Management ---
  app.get(api.staff.list.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'site_leader' && profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    const allProfiles = await storage.getAllProfiles();
    res.json(allProfiles);
  });

  app.patch(api.staff.updateRole.path, requireAuth, async (req: any, res) => {
    const currentUserId = req.user.claims.sub;
    const profile = await storage.getProfile(currentUserId);
    if (profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Only district admins can change roles" });
    }
    try {
      const input = api.staff.updateRole.input.parse(req.body);
      const updated = await storage.updateProfileRole(req.params.userId, input.role);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Role Permissions ---
  // Seed default permissions on startup
  await storage.seedDefaultPermissions();

  app.get("/api/role-permissions", requireAuth, async (req: any, res) => {
    try {
      const permissions = await storage.getRolePermissions();
      res.json(permissions);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch role permissions" });
    }
  });

  app.put("/api/role-permissions", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (profile?.role !== 'district_admin') {
        return res.status(403).json({ message: "Only district admins can edit permissions" });
      }
      const { feature, role, allowed } = req.body;
      if (!feature || !role || typeof allowed !== 'boolean') {
        return res.status(400).json({ message: "Missing feature, role, or allowed fields" });
      }
      const result = await storage.upsertRolePermission({ feature, role, allowed, updatedBy: userId });
      res.json(result);
    } catch (err) {
      res.status(500).json({ message: "Failed to update role permission" });
    }
  });

  // --- Task Due Date Change Audit Log ---
  app.get("/api/tasks/:taskId/due-date-changes", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin'].includes(profile.role)) {
        return res.status(403).json({ message: "Only site leaders and district admins can view due date changes" });
      }
      const taskId = parseInt(req.params.taskId);
      if (isNaN(taskId)) return res.status(400).json({ message: "Invalid task ID" });
      const changes = await storage.getTaskDueDateChanges(taskId);
      res.json(changes);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch due date changes" });
    }
  });

  // --- Calendar Uploads ---
  app.get("/api/calendar-uploads", requireAuth, async (req: any, res) => {
    try {
      const year = req.query.year ? parseInt(req.query.year as string) : undefined;
      const uploads = await storage.getCalendarUploads(year);
      const withoutData = uploads.map(({ fileData, ...rest }) => rest);
      res.json(withoutData);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch calendar uploads" });
    }
  });

  app.get("/api/calendar-uploads/:id/download", requireAuth, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid upload ID" });
      const upload = await storage.getCalendarUpload(id);
      if (!upload) return res.status(404).json({ message: "Upload not found" });
      const buffer = Buffer.from(upload.fileData, 'base64');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${upload.fileName}"`);
      res.send(buffer);
    } catch (err) {
      res.status(500).json({ message: "Failed to download calendar file" });
    }
  });

  // --- Devices ---
  app.get("/api/devices", requireAuth, async (req: any, res) => {
    try {
      const site = req.query.site as string | undefined;
      const devices = await storage.getDevices(site);
      res.json(devices);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch devices" });
    }
  });

  app.get("/api/devices/my", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const devices = await storage.getDevicesByUser(userId);
      res.json(devices);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch user devices" });
    }
  });

  app.get("/api/devices/student/:studentId", requireAuth, async (req: any, res) => {
    try {
      const studentId = parseInt(req.params.studentId);
      if (isNaN(studentId)) return res.status(400).json({ message: "Invalid student ID" });
      const devices = await storage.getDevicesByStudent(studentId);
      res.json(devices);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch student devices" });
    }
  });

  app.post("/api/devices", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin', 'site_clerical'].includes(profile.role)) {
        return res.status(403).json({ message: "Not authorized to manage devices" });
      }
      const parsed = insertDeviceSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid device data", errors: parsed.error.flatten() });
      const device = await storage.createDevice(parsed.data);
      res.json(device);
    } catch (err) {
      res.status(500).json({ message: "Failed to create device" });
    }
  });

  app.patch("/api/devices/:id", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin', 'site_clerical'].includes(profile.role)) {
        return res.status(403).json({ message: "Not authorized to manage devices" });
      }
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid device ID" });
      const parsed = insertDeviceSchema.partial().safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid device data", errors: parsed.error.flatten() });
      const device = await storage.updateDevice(id, parsed.data);
      res.json(device);
    } catch (err) {
      res.status(500).json({ message: "Failed to update device" });
    }
  });

  // --- AUP Documents ---
  app.get("/api/aup-documents", requireAuth, async (req: any, res) => {
    try {
      const academicYear = req.query.academicYear ? parseInt(req.query.academicYear as string) : undefined;
      const aupType = req.query.aupType as string | undefined;
      const docs = await storage.getAupDocuments(academicYear, aupType);
      const withoutData = docs.map(({ fileData, ...rest }) => rest);
      res.json(withoutData);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch AUP documents" });
    }
  });

  app.get("/api/aup-documents/:id/download", requireAuth, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid document ID" });
      const doc = await storage.getAupDocument(id);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const buffer = Buffer.from(doc.fileData, 'base64');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${doc.fileName}"`);
      res.send(buffer);
    } catch (err) {
      res.status(500).json({ message: "Failed to download AUP document" });
    }
  });

  const aupUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
  app.post("/api/aup-documents", requireAuth, aupUpload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin', 'site_clerical'].includes(profile.role)) {
        return res.status(403).json({ message: "Only users with Manage AUP permission can upload documents" });
      }
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });
      if (req.file.mimetype !== 'application/pdf' && !req.file.originalname.toLowerCase().endsWith('.pdf')) {
        return res.status(400).json({ message: "Only PDF files are accepted" });
      }
      const { academicYear, aupType, title } = req.body;
      if (!academicYear || !aupType || !title) {
        return res.status(400).json({ message: "Academic year, AUP type, and title are required" });
      }
      if (!['student', 'staff'].includes(aupType)) {
        return res.status(400).json({ message: "AUP type must be 'student' or 'staff'" });
      }
      const fileData = req.file.buffer.toString('base64');
      const doc = await storage.createAupDocument({
        academicYear: parseInt(academicYear),
        aupType,
        title,
        fileName: req.file.originalname,
        fileData,
        fileSize: req.file.size,
        uploadedBy: userId,
      });
      const { fileData: _, ...docWithoutData } = doc;
      res.json(docWithoutData);
    } catch (err) {
      res.status(500).json({ message: "Failed to upload AUP document" });
    }
  });

  app.delete("/api/aup-documents/:id", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin'].includes(profile.role)) {
        return res.status(403).json({ message: "Not authorized to delete AUP documents" });
      }
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid document ID" });
      await storage.deleteAupDocument(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete AUP document" });
    }
  });

  // --- AUP Signatures ---
  app.get("/api/aup-signatures/my", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sigs = await storage.getAupSignaturesByUser(userId);
      res.json(sigs);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch AUP signatures" });
    }
  });

  app.get("/api/aup-signatures/student/:studentId", requireAuth, async (req: any, res) => {
    try {
      const studentId = parseInt(req.params.studentId);
      if (isNaN(studentId)) return res.status(400).json({ message: "Invalid student ID" });
      const sigs = await storage.getAupSignaturesByStudent(studentId);
      res.json(sigs);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch student AUP signatures" });
    }
  });

  app.get("/api/aup-signatures/document/:documentId", requireAuth, async (req: any, res) => {
    try {
      const documentId = parseInt(req.params.documentId);
      if (isNaN(documentId)) return res.status(400).json({ message: "Invalid document ID" });
      const sigs = await storage.getAupSignaturesByDocument(documentId);
      res.json(sigs);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch document signatures" });
    }
  });

  app.post("/api/aup-signatures", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin', 'site_clerical'].includes(profile.role)) {
        return res.status(403).json({ message: "Not authorized to record AUP signatures" });
      }
      const parsed = insertAupSignatureSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid signature data", errors: parsed.error.flatten() });
      const sig = await storage.createAupSignature(parsed.data);
      res.json(sig);
    } catch (err) {
      res.status(500).json({ message: "Failed to record AUP signature" });
    }
  });

  app.get("/api/aup-signatures/status", requireAuth, async (req: any, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const studentId = req.query.studentId ? parseInt(req.query.studentId as string) : undefined;
      const academicYear = req.query.academicYear ? parseInt(req.query.academicYear as string) : undefined;
      const sig = await storage.getAupSignatureStatus(userId, studentId, academicYear);
      res.json(sig || null);
    } catch (err) {
      res.status(500).json({ message: "Failed to check AUP status" });
    }
  });

  // --- Insurance Plans ---
  app.get("/api/insurance-plans", requireAuth, async (req: any, res) => {
    try {
      const academicYear = req.query.academicYear ? parseInt(req.query.academicYear as string) : undefined;
      const plans = await storage.getInsurancePlans(academicYear);
      res.json(plans);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch insurance plans" });
    }
  });

  app.get("/api/insurance-plans/student/:studentId", requireAuth, async (req: any, res) => {
    try {
      const studentId = parseInt(req.params.studentId);
      if (isNaN(studentId)) return res.status(400).json({ message: "Invalid student ID" });
      const plans = await storage.getInsurancePlansByStudent(studentId);
      res.json(plans);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch student insurance plans" });
    }
  });

  app.post("/api/insurance-plans", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin', 'site_clerical'].includes(profile.role)) {
        return res.status(403).json({ message: "Not authorized to manage insurance plans" });
      }
      const parsed = insertInsurancePlanSchema.safeParse({ ...req.body, createdBy: userId });
      if (!parsed.success) return res.status(400).json({ message: "Invalid insurance plan data", errors: parsed.error.flatten() });
      const plan = await storage.createInsurancePlan(parsed.data);
      res.json(plan);
    } catch (err) {
      res.status(500).json({ message: "Failed to create insurance plan" });
    }
  });

  app.patch("/api/insurance-plans/:id", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile || !['site_leader', 'district_admin', 'site_clerical'].includes(profile.role)) {
        return res.status(403).json({ message: "Not authorized to manage insurance plans" });
      }
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid plan ID" });
      const parsed = insertInsurancePlanSchema.partial().safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid insurance plan data", errors: parsed.error.flatten() });
      const plan = await storage.updateInsurancePlan(id, parsed.data);
      res.json(plan);
    } catch (err) {
      res.status(500).json({ message: "Failed to update insurance plan" });
    }
  });

  // --- Module Config ---
  app.get(api.modules.list.path, requireAuth, async (req: any, res) => {
    const configs = await storage.getModuleConfigs();
    res.json(configs);
  });

  app.put(api.modules.upsert.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin') {
      return res.status(403).json({ message: "Only district admins can manage modules" });
    }
    try {
      const input = api.modules.upsert.input.parse(req.body);
      const result = await storage.upsertModuleConfig({
        moduleKey: req.params.moduleKey,
        moduleName: input.moduleName,
        description: input.description,
        enabled: input.enabled,
        visibleToRoles: input.visibleToRoles,
        updatedBy: userId,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Academic Calendar ---
  app.get(api.calendar.list.path, requireAuth, async (req: any, res) => {
    const filters: any = {};
    if (req.query.month) filters.month = req.query.month;
    if (req.query.year) filters.year = req.query.year;
    if (req.query.site) filters.site = req.query.site;
    if (req.query.fromDate) filters.fromDate = req.query.fromDate;
    if (req.query.toDate) filters.toDate = req.query.toDate;
    const days = await storage.getSchoolCalendar(filters);
    res.json(days);
  });

  app.post(api.calendar.upsert.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Only office staff and district admins can manage the calendar" });
    }
    try {
      const input = api.calendar.upsert.input.parse(req.body);
      const result = await storage.upsertSchoolCalendarDay({ ...input, createdBy: userId });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.post(api.calendar.bulkUpsert.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Only office staff and district admins can manage the calendar" });
    }
    try {
      const input = api.calendar.bulkUpsert.input.parse(req.body);
      const daysWithCreator = input.days.map((d: any) => ({ ...d, createdBy: userId }));
      const results = await storage.bulkUpsertSchoolCalendarDays(daysWithCreator);
      res.json(results);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/calendar/check/:date', requireAuth, async (req: any, res) => {
    const isSchool = await storage.isSchoolDay(req.params.date);
    res.json({ isSchoolDay: isSchool });
  });

  app.get('/api/calendar/check-due-date/:date', requireAuth, async (req: any, res) => {
    const date = req.params.date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Invalid date format. Use YYYY-MM-DD." });
    }
    const parsed = new Date(date + 'T12:00:00');
    if (isNaN(parsed.getTime())) {
      return res.status(400).json({ message: "Invalid date." });
    }

    const day = await storage.getSchoolCalendarDay(date);
    const dow = parsed.getDay();

    const isWorkDay = !day
      ? (dow !== 0 && dow !== 6)
      : (day.dayType === 'school_day' || day.dayType === 'pd_day' || day.dayType === 'minimum_day');

    if (isWorkDay) {
      return res.json({ isWorkDay: true, date, dayType: day?.dayType || 'school_day' });
    }

    const prevDay = await storage.findNearestWorkDay(date, 'before');
    const nextDay = await storage.findNearestWorkDay(date, 'after');

    res.json({
      isWorkDay: false,
      date,
      dayType: day?.dayType || (dow === 0 || dow === 6 ? 'weekend' : 'unknown'),
      previousWorkDay: prevDay || null,
      nextWorkDay: nextDay || null,
    });
  });

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

  app.post('/api/calendar/upload/preview', requireAuth, upload.single('file'), async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Only office staff and district admins can upload calendars" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    try {
      const academicYear = req.body?.academicYear;
      if (!academicYear || isNaN(parseInt(academicYear))) {
        return res.status(400).json({ message: "Academic year is required" });
      }
      const startYear = parseInt(academicYear);
      const parsed = await parseCalendarPDF(req.file.buffer, startYear);
      if (parsed.length === 0) {
        return res.status(400).json({ message: "No calendar events could be parsed from the PDF" });
      }

      const fromDate = `${startYear}-07-01`;
      const toDate = `${startYear + 1}-06-30`;
      const existing = await storage.getSchoolCalendar({ fromDate, toDate });
      const existingMap = new Map<string, typeof existing[0]>();
      existing.forEach((d) => existingMap.set(d.calendarDate, d));

      const events = parsed.map((e: any) => {
        const ex = existingMap.get(e.calendarDate);
        let status = "new";
        if (ex) {
          if (ex.dayType === e.dayType && (ex.description || "") === (e.description || "")) {
            status = "unchanged";
          } else {
            status = "changed";
          }
        }
        return {
          calendarDate: e.calendarDate,
          dayType: e.dayType,
          description: e.description,
          status,
          existingDayType: ex?.dayType || null,
          existingDescription: ex?.description || null,
        };
      });

      events.sort((a: any, b: any) => a.calendarDate.localeCompare(b.calendarDate));

      const fileBase64 = req.file.buffer.toString('base64');
      const uploadRecord = await storage.createCalendarUpload({
        academicYear: startYear,
        fileName: req.file.originalname || 'calendar.pdf',
        fileData: fileBase64,
        fileSize: req.file.size || req.file.buffer.length,
        eventsCount: parsed.length,
        uploadedBy: userId,
      });

      res.json({ events, hasExisting: existing.length > 0, existingCount: existing.length, uploadId: uploadRecord.id });
    } catch (err: any) {
      console.error("Calendar PDF parse error:", err);
      res.status(500).json({ message: "Failed to parse calendar PDF: " + (err.message || "Unknown error") });
    }
  });

  app.post('/api/calendar/upload/confirm', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (profile?.role !== 'district_admin' && profile?.role !== 'site_leader') {
      return res.status(403).json({ message: "Only office staff and district admins can save calendar events" });
    }
    try {
      const { events, academicYear } = req.body;
      if (!events || !Array.isArray(events) || events.length === 0) {
        return res.status(400).json({ message: "No events to save" });
      }
      if (academicYear) {
        const startYear = parseInt(academicYear);
        const fromDate = `${startYear}-07-01`;
        const toDate = `${startYear + 1}-06-30`;
        const outOfRange = events.filter((e: any) => e.calendarDate < fromDate || e.calendarDate > toDate);
        if (outOfRange.length > 0) {
          return res.status(400).json({ message: `${outOfRange.length} event(s) fall outside the ${startYear}-${startYear + 1} academic year range` });
        }
      }
      const daysToInsert = events.map((e: any) => ({
        calendarDate: e.calendarDate,
        dayType: e.dayType,
        description: e.description,
        site: profile?.site || null,
        createdBy: userId,
      }));
      const results = await storage.bulkUpsertSchoolCalendarDays(daysToInsert);
      res.json({ saved: results.length });
    } catch (err: any) {
      console.error("Calendar save error:", err);
      res.status(500).json({ message: "Failed to save calendar events: " + (err.message || "Unknown error") });
    }
  });

  // --- Universal Tasks ---
  app.get(api.tasks.myTasks.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const filters: any = { assignedTo: userId };
    if (req.query.status) filters.status = req.query.status;
    if (req.query.taskType) filters.taskType = req.query.taskType;
    const myTasks = await storage.getTasks(filters);

    const selFollowUps = await storage.getSelFollowUpTasks({ assignedTo: userId });
    const universalSelSourceIds = new Set(
      myTasks.filter((t: any) => t.taskType === 'sel_followup' && t.sourceId).map((t: any) => t.sourceId)
    );
    const unbridgedSelTasks = selFollowUps
      .filter((s: any) => !universalSelSourceIds.has(s.id))
      .filter((s: any) => {
        if (req.query.status && s.status !== req.query.status) return false;
        if (req.query.taskType && req.query.taskType !== 'sel_followup') return false;
        return true;
      })
      .map((s: any) => ({
        id: `sel-${s.id}`,
        taskType: 'sel_followup',
        title: `SEL Follow-Up: ${(s.reason || '').substring(0, 50)}`,
        description: s.reason,
        assignedTo: s.assignedTo,
        studentId: s.studentId,
        sourceId: s.id,
        status: s.status === 'completed' ? 'completed' : s.status === 'in_progress' ? 'in_progress' : 'open',
        priority: 1,
        dueDate: s.dueDate,
        notes: s.notes,
        createdBy: s.createdBy,
        completedAt: s.completedAt,
        createdAt: s.createdAt,
        student: s.student || null,
        assignee: null,
        isLegacySelTask: true,
      }));

    const allTasks = [...myTasks, ...unbridgedSelTasks];
    const now = new Date();
    const enriched = allTasks.map((t: any) => ({
      ...t,
      isOverdue: t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed' && t.status !== 'cancelled',
    }));
    enriched.sort((a: any, b: any) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      return (b.priority || 0) - (a.priority || 0);
    });
    res.json(enriched);
  });

  app.get(api.tasks.siteTasks.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (!profile || (profile.role !== 'site_leader' && profile.role !== 'district_admin')) {
      return res.status(403).json({ message: "Only managers can view site tasks" });
    }
    if (!profile.site) {
      return res.json([]);
    }
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    const siteTasks = await storage.getTasksBySite(profile.site, filters);
    const now = new Date();
    const enriched = siteTasks.map((t: any) => ({
      ...t,
      isOverdue: t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed' && t.status !== 'cancelled',
    }));
    enriched.sort((a: any, b: any) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      return (b.priority || 0) - (a.priority || 0);
    });
    res.json(enriched);
  });

  app.get(api.tasks.allTasks.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const profile = await storage.getProfile(userId);
    if (!profile || profile.role !== 'district_admin') {
      return res.status(403).json({ message: "Only district admins can view all tasks" });
    }
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.taskType) filters.taskType = req.query.taskType;
    if (req.query.assignedTo) filters.assignedTo = req.query.assignedTo;
    const allTasks = await storage.getTasks(filters);
    const now = new Date();
    const enriched = allTasks.map((t: any) => ({
      ...t,
      isOverdue: t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed' && t.status !== 'cancelled',
    }));
    enriched.sort((a: any, b: any) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      return (b.priority || 0) - (a.priority || 0);
    });
    res.json(enriched);
  });

  app.post(api.tasks.create.path, requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.tasks.create.input.parse(req.body);
      const task = await storage.createTask({ ...input, createdBy: userId });
      res.status(201).json(task);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/tasks/:id', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const input = api.tasks.update.input.parse(req.body);
      const taskId = parseInt(req.params.id);
      const updates: any = {};
      if (input.status) updates.status = input.status;
      if (input.notes !== undefined) updates.notes = input.notes;
      if (input.priority !== undefined) updates.priority = input.priority;
      if (input.dueDate) updates.dueDate = new Date(input.dueDate);
      if (input.status === 'completed') {
        updates.completedAt = new Date();
        updates.completedBy = userId;
      }

      if (input.dueDate) {
        const currentTask = await storage.getTask(taskId);
        if (currentTask) {
          const oldDateStr = currentTask.dueDate ? new Date(currentTask.dueDate).toISOString().slice(0, 10) : null;
          const newDateStr = new Date(input.dueDate).toISOString().slice(0, 10);
          if (oldDateStr !== newDateStr) {
            await storage.createTaskDueDateChange({
              taskId,
              oldDueDate: currentTask.dueDate || null,
              newDueDate: new Date(input.dueDate),
              changedBy: userId,
              reason: input.dueDateChangeReason || null,
            });
          }
        }
      }

      const task = await storage.updateTask(taskId, updates);
      res.json(task);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // Task Notes - FERPA-compliant with confidential filtering
  app.get('/api/tasks/:taskId/notes', requireAuth, async (req: any, res) => {
    try {
      const taskId = parseInt(req.params.taskId);
      const userId = req.user.claims.sub;
      const allNotes = await storage.getTaskNotes(taskId);

      const profile = await storage.getProfile(userId);
      const userRole = profile?.role || 'teacher';
      const userSite = profile?.site;

      const authorProfileCache: Record<string, any> = {};

      const filtered: typeof allNotes = [];
      for (const note of allNotes) {
        if (!note.isConfidential) {
          filtered.push(note);
          continue;
        }
        if (note.authorId === userId) {
          filtered.push(note);
          continue;
        }
        if (userRole === 'district_admin') {
          filtered.push(note);
          continue;
        }
        if (userRole === 'site_leader' && userSite) {
          if (!authorProfileCache[note.authorId]) {
            authorProfileCache[note.authorId] = await storage.getProfile(note.authorId);
          }
          const authorProfile = authorProfileCache[note.authorId];
          if (authorProfile?.site === userSite) {
            filtered.push(note);
          }
        }
      }

      res.json(filtered);
    } catch (err) {
      res.status(500).json({ message: "Failed to load notes" });
    }
  });

  app.post('/api/tasks/:taskId/notes', requireAuth, async (req: any, res) => {
    try {
      const taskId = parseInt(req.params.taskId);
      const userId = req.user.claims.sub;
      const { content, isConfidential } = req.body;
      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        return res.status(400).json({ message: "Note content is required" });
      }
      const note = await storage.createTaskNote({
        taskId,
        content: content.trim(),
        authorId: userId,
        isConfidential: isConfidential === true,
      });
      res.status(201).json(note);
    } catch (err) {
      res.status(500).json({ message: "Failed to create note" });
    }
  });

  // Task Reassignment
  app.patch('/api/tasks/:id/reassign', requireAuth, async (req: any, res) => {
    try {
      const taskId = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      const { assignTo } = req.body;
      if (!assignTo || typeof assignTo !== 'string') {
        return res.status(400).json({ message: "assignTo is required" });
      }

      const task = await storage.getTask(taskId);
      if (!task) return res.status(404).json({ message: "Task not found" });

      const previousAssignee = task.assignee;
      const newAssigneeProfile = await storage.getAllStaff();
      const newStaff = newAssigneeProfile.find(s => s.userId === assignTo);
      const oldName = previousAssignee ? `${previousAssignee.firstName || ''} ${previousAssignee.lastName || ''}`.trim() : 'Unassigned';
      const newName = newStaff ? `${newStaff.firstName || ''} ${newStaff.lastName || ''}`.trim() : assignTo;

      await storage.createTaskNote({
        taskId,
        content: `Task reassigned from ${oldName} to ${newName}`,
        authorId: userId,
        isConfidential: false,
      });

      const updated = await storage.updateTask(taskId, { assignedTo: assignTo });
      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: "Failed to reassign task" });
    }
  });

  // Staff directory for reassignment dropdown
  app.get('/api/staff', requireAuth, async (req: any, res) => {
    try {
      const staff = await storage.getAllStaff();
      res.json(staff);
    } catch (err) {
      res.status(500).json({ message: "Failed to load staff" });
    }
  });

  // Student contact info (for task contact button)
  app.get('/api/students/:id/contact', requireAuth, async (req: any, res) => {
    try {
      const studentId = parseInt(req.params.id);
      const student = await storage.getStudent(studentId);
      if (!student) return res.status(404).json({ message: "Student not found" });
      res.json({
        firstName: student.firstName,
        lastName: student.lastName,
        studentId: student.studentId,
        grade: student.grade,
        parentGuardianName: student.parentGuardianName,
        parentGuardianPhone: student.parentGuardianPhone,
        parentGuardianEmail: student.parentGuardianEmail,
        parentGuardianAddress: student.parentGuardianAddress,
        emergencyContactName: student.emergencyContactName,
        emergencyContactPhone: student.emergencyContactPhone,
      });
    } catch (err) {
      res.status(500).json({ message: "Failed to load contact info" });
    }
  });

  // ==========================================
  // IT OPS HUB ROUTES
  // ==========================================

  // --- Custom Roles ---
  app.get('/api/it/roles', requireAuth, async (req, res) => {
    const roles = await storage.getCustomRoles();
    res.json(roles);
  });

  app.get('/api/it/roles/:id', requireAuth, async (req, res) => {
    const role = await storage.getCustomRole(Number(req.params.id));
    if (!role) return res.status(404).json({ message: "Not found" });
    res.json(role);
  });

  app.post('/api/it/roles', requireAuth, async (req: any, res) => {
    try {
      const input = insertCustomRoleSchema.parse(req.body);
      const role = await storage.createCustomRole(input);
      res.status(201).json(role);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/roles/:id', requireAuth, async (req: any, res) => {
    try {
      const role = await storage.updateCustomRole(Number(req.params.id), req.body);
      res.json(role);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/roles/:id', requireAuth, async (req, res) => {
    await storage.deleteCustomRole(Number(req.params.id));
    res.json({ success: true });
  });

  // --- IT Sites ---
  app.get('/api/it/sites', requireAuth, async (req, res) => {
    const sites = await storage.getItSites();
    res.json(sites);
  });

  app.get('/api/it/sites/:id', requireAuth, async (req, res) => {
    const site = await storage.getItSite(Number(req.params.id));
    if (!site) return res.status(404).json({ message: "Not found" });
    res.json(site);
  });

  app.post('/api/it/sites', requireAuth, async (req: any, res) => {
    try {
      const input = insertItSiteSchema.parse(req.body);
      const site = await storage.createItSite(input);
      res.status(201).json(site);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/sites/:id', requireAuth, async (req: any, res) => {
    try {
      const site = await storage.updateItSite(Number(req.params.id), req.body);
      res.json(site);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- IT Rooms ---
  app.get('/api/it/rooms', requireAuth, async (req, res) => {
    const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;
    const rooms = await storage.getItRooms(siteId);
    res.json(rooms);
  });

  app.get('/api/it/rooms/:id', requireAuth, async (req, res) => {
    const room = await storage.getItRoom(Number(req.params.id));
    if (!room) return res.status(404).json({ message: "Not found" });
    res.json(room);
  });

  app.post('/api/it/rooms', requireAuth, async (req: any, res) => {
    try {
      const input = insertItRoomSchema.parse(req.body);
      const room = await storage.createItRoom(input);
      res.status(201).json(room);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/rooms/:id', requireAuth, async (req: any, res) => {
    try {
      const room = await storage.updateItRoom(Number(req.params.id), req.body);
      res.json(room);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/rooms/:id', requireAuth, async (req, res) => {
    await storage.deleteItRoom(Number(req.params.id));
    res.json({ success: true });
  });

  // --- IT Users ---
  app.get('/api/it/users', requireAuth, async (req, res) => {
    const users = await storage.getItUsers();
    res.json(users);
  });

  app.get('/api/it/users/:id', requireAuth, async (req, res) => {
    const user = await storage.getItUser(Number(req.params.id));
    if (!user) return res.status(404).json({ message: "Not found" });
    res.json(user);
  });

  app.post('/api/it/users', requireAuth, async (req: any, res) => {
    try {
      const input = insertItUserSchema.parse(req.body);
      const user = await storage.createItUser(input);
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/users/:id', requireAuth, async (req: any, res) => {
    try {
      const user = await storage.updateItUser(Number(req.params.id), req.body);
      res.json(user);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/users/:id/supervisors', requireAuth, async (req, res) => {
    const supervisors = await storage.getUserSupervisors(Number(req.params.id));
    res.json(supervisors);
  });

  app.put('/api/it/users/:id/supervisors', requireAuth, async (req: any, res) => {
    await storage.setUserSupervisors(Number(req.params.id), req.body.supervisorIds || []);
    res.json({ success: true });
  });

  app.get('/api/it/users/:id/sites', requireAuth, async (req, res) => {
    const sites = await storage.getUserSites(Number(req.params.id));
    res.json(sites);
  });

  app.put('/api/it/users/:id/sites', requireAuth, async (req: any, res) => {
    await storage.setUserSites(Number(req.params.id), req.body.siteIds || []);
    res.json({ success: true });
  });

  app.get('/api/it/students/:id/teachers', requireAuth, async (req, res) => {
    const teachers = await storage.getStudentTeachers(Number(req.params.id));
    res.json(teachers);
  });

  app.put('/api/it/students/:id/teachers', requireAuth, async (req: any, res) => {
    await storage.setStudentTeachers(Number(req.params.id), req.body.teacherIds || []);
    res.json({ success: true });
  });

  // --- Assets ---
  app.get('/api/it/assets', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    if (req.query.assetType) filters.assetType = req.query.assetType;
    if (req.query.status) filters.status = req.query.status;
    const assetsList = await storage.getAssets(filters);
    res.json(assetsList);
  });

  app.get('/api/it/assets/by-tag/:tag', requireAuth, async (req, res) => {
    const asset = await storage.getAssetByTag(req.params.tag);
    if (!asset) return res.status(404).json({ message: "Not found" });
    res.json(asset);
  });

  app.get('/api/it/assets/by-serial/:serial', requireAuth, async (req, res) => {
    const asset = await storage.getAssetBySerialNumber(req.params.serial);
    if (!asset) return res.status(404).json({ message: "Not found" });
    res.json(asset);
  });

  app.get('/api/it/assets/:id', requireAuth, async (req, res) => {
    const asset = await storage.getAsset(Number(req.params.id));
    if (!asset) return res.status(404).json({ message: "Not found" });
    res.json(asset);
  });

  app.post('/api/it/assets', requireAuth, async (req: any, res) => {
    try {
      const input = insertAssetSchema.parse(req.body);
      if (input.assetTag) {
        const existing = await storage.getAssetByTag(input.assetTag);
        if (existing) {
          await storage.createDuplicateAssetTagLog({
            attemptedTag: input.assetTag,
            existingAssetId: existing.id,
            existingAssetName: existing.name,
            matchType: 'current',
            source: 'manual',
            attemptedByUserId: req.user.claims.sub,
            attemptedByName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || ''),
          });
          return res.status(409).json({ message: "Asset tag already exists", existingAsset: existing });
        }
      }
      const asset = await storage.createAsset(input);
      res.status(201).json(asset);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/assets/:id', requireAuth, async (req: any, res) => {
    try {
      const assetId = Number(req.params.id);
      const oldAsset = await storage.getAsset(assetId);
      const asset = await storage.updateAsset(assetId, req.body);
      if (oldAsset) {
        const trackedFields = ['status', 'assetTag', 'currentRoomId', 'siteId', 'assignedUserId', 'name'];
        for (const field of trackedFields) {
          if (req.body[field] !== undefined && (oldAsset as any)[field] !== req.body[field]) {
            await storage.createAssetTimelineEvent({
              assetId,
              eventType: field === 'status' ? 'status_changed' : 'field_changed',
              fieldName: field,
              oldValue: String((oldAsset as any)[field] ?? ''),
              newValue: String(req.body[field] ?? ''),
              actorUserId: req.user.claims.sub,
              actorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || ''),
            });
          }
        }
      }
      res.json(asset);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/assets/:id/children', requireAuth, async (req, res) => {
    const children = await storage.getChildAssets(Number(req.params.id));
    res.json(children);
  });

  app.get('/api/it/rooms/:roomId/assets', requireAuth, async (req, res) => {
    const assetsList = await storage.getAssetsByRoom(Number(req.params.roomId));
    res.json(assetsList);
  });

  // Asset custom fields
  app.get('/api/it/asset-custom-fields', requireAuth, async (req, res) => {
    const assetType = req.query.assetType as string | undefined;
    const defs = await storage.getAssetCustomFieldDefinitions(assetType);
    res.json(defs);
  });

  app.post('/api/it/asset-custom-fields', requireAuth, async (req: any, res) => {
    try {
      const input = insertAssetCustomFieldDefinitionSchema.parse(req.body);
      const def = await storage.createAssetCustomFieldDefinition(input);
      res.status(201).json(def);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/asset-custom-fields/:id', requireAuth, async (req: any, res) => {
    const def = await storage.updateAssetCustomFieldDefinition(Number(req.params.id), req.body);
    res.json(def);
  });

  app.delete('/api/it/asset-custom-fields/:id', requireAuth, async (req, res) => {
    await storage.deleteAssetCustomFieldDefinition(Number(req.params.id));
    res.json({ success: true });
  });

  app.get('/api/it/assets/:id/custom-fields', requireAuth, async (req, res) => {
    const values = await storage.getAssetCustomFieldValues(Number(req.params.id));
    res.json(values);
  });

  app.put('/api/it/assets/:id/custom-fields', requireAuth, async (req: any, res) => {
    const assetId = Number(req.params.id);
    const vals = req.body.values || [];
    const results = [];
    for (const v of vals) {
      const result = await storage.upsertAssetCustomFieldValue({ assetId, fieldDefinitionId: v.fieldDefinitionId, value: v.value });
      results.push(result);
    }
    res.json(results);
  });

  // Asset timeline
  app.get('/api/it/assets/:id/timeline', requireAuth, async (req, res) => {
    const events = await storage.getAssetTimelineEvents(Number(req.params.id));
    res.json(events);
  });

  app.post('/api/it/assets/:id/timeline', requireAuth, async (req: any, res) => {
    try {
      const input = insertAssetTimelineEventSchema.parse({ ...req.body, assetId: Number(req.params.id) });
      const event = await storage.createAssetTimelineEvent(input);
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // Asset files
  app.get('/api/it/assets/:id/files', requireAuth, async (req, res) => {
    const files = await storage.getAssetFiles(Number(req.params.id));
    res.json(files);
  });

  app.post('/api/it/assets/:id/files', requireAuth, async (req: any, res) => {
    try {
      const input = insertAssetFileSchema.parse({ ...req.body, assetId: Number(req.params.id) });
      const file = await storage.createAssetFile(input);
      res.status(201).json(file);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/assets/:id/files/:fileId', requireAuth, async (req, res) => {
    await storage.deleteAssetFile(Number(req.params.fileId));
    res.json({ success: true });
  });

  // Asset links
  app.get('/api/it/assets/:id/links', requireAuth, async (req, res) => {
    const links = await storage.getAssetLinks(Number(req.params.id));
    res.json(links);
  });

  app.post('/api/it/assets/:id/links', requireAuth, async (req: any, res) => {
    try {
      const input = insertAssetLinkSchema.parse({ ...req.body, parentAssetId: Number(req.params.id) });
      const link = await storage.createAssetLink(input);
      res.status(201).json(link);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/assets/:id/links/:linkId', requireAuth, async (req, res) => {
    await storage.deleteAssetLink(Number(req.params.linkId));
    res.json({ success: true });
  });

  // Asset schedules
  app.get('/api/it/asset-schedules', requireAuth, async (req, res) => {
    const assetId = req.query.assetId ? Number(req.query.assetId) : undefined;
    const assetType = req.query.assetType as string | undefined;
    const schedules = await storage.getAssetSchedules(assetId, assetType);
    res.json(schedules);
  });

  app.post('/api/it/asset-schedules', requireAuth, async (req: any, res) => {
    try {
      const input = insertAssetScheduleSchema.parse(req.body);
      const schedule = await storage.createAssetSchedule(input);
      res.status(201).json(schedule);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/asset-schedules/:id', requireAuth, async (req: any, res) => {
    const schedule = await storage.updateAssetSchedule(Number(req.params.id), req.body);
    res.json(schedule);
  });

  app.delete('/api/it/asset-schedules/:id', requireAuth, async (req, res) => {
    await storage.deleteAssetSchedule(Number(req.params.id));
    res.json({ success: true });
  });

  // Asset tag/room history
  app.get('/api/it/assets/:id/tag-history', requireAuth, async (req, res) => {
    const history = await storage.getAssetTagHistory(Number(req.params.id));
    res.json(history);
  });

  app.get('/api/it/assets/:id/room-history', requireAuth, async (req, res) => {
    const history = await storage.getAssetRoomHistory(Number(req.params.id));
    res.json(history);
  });

  app.get('/api/it/duplicate-tags', requireAuth, async (req, res) => {
    const logs = await storage.getDuplicateAssetTagLogs();
    res.json(logs);
  });

  app.get('/api/it/assets/:id/events', requireAuth, async (req, res) => {
    const events = await storage.getAssetEvents(Number(req.params.id));
    res.json(events);
  });

  // --- IT Tickets ---
  app.get('/api/it/tickets', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.priority) filters.priority = req.query.priority;
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    if (req.query.assignedToUserId) filters.assignedToUserId = req.query.assignedToUserId;
    if (req.query.createdByUserId) filters.createdByUserId = req.query.createdByUserId;
    const tickets = await storage.getItTickets(filters);
    res.json(tickets);
  });

  app.get('/api/it/tickets/:id', requireAuth, async (req, res) => {
    const ticket = await storage.getItTicket(Number(req.params.id));
    if (!ticket) return res.status(404).json({ message: "Not found" });
    res.json(ticket);
  });

  app.post('/api/it/tickets', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertItTicketSchema.parse({ ...req.body, createdByUserId: userId });
      const ticket = await storage.createItTicket(input);
      await storage.createTicketTimelineEntry({
        ticketId: ticket.id,
        entryType: 'system',
        content: 'Ticket created',
        authorUserId: userId,
        authorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || ''),
      });
      res.status(201).json(ticket);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/tickets/:id', requireAuth, async (req: any, res) => {
    try {
      const ticketId = Number(req.params.id);
      const userId = req.user.claims.sub;
      const oldTicket = await storage.getItTicket(ticketId);
      const ticket = await storage.updateItTicket(ticketId, req.body);
      if (oldTicket) {
        if (req.body.status && oldTicket.status !== req.body.status) {
          await storage.createTicketTimelineEntry({ ticketId, entryType: 'status_change', content: `Status changed from ${oldTicket.status} to ${req.body.status}`, oldValue: oldTicket.status, newValue: req.body.status, authorUserId: userId, authorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
        }
        if (req.body.assignedToUserId && oldTicket.assignedToUserId !== req.body.assignedToUserId) {
          await storage.createTicketTimelineEntry({ ticketId, entryType: 'assignment_change', content: 'Assigned to changed', oldValue: oldTicket.assignedToUserId || '', newValue: req.body.assignedToUserId, authorUserId: userId, authorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
        }
        if (req.body.priority && oldTicket.priority !== req.body.priority) {
          await storage.createTicketTimelineEntry({ ticketId, entryType: 'priority_change', content: `Priority changed from ${oldTicket.priority} to ${req.body.priority}`, oldValue: oldTicket.priority, newValue: req.body.priority, authorUserId: userId, authorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
        }
      }
      res.json(ticket);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // Ticket sub-resources
  app.get('/api/it/tickets/:id/approvals', requireAuth, async (req, res) => {
    const approvals = await storage.getTicketApprovals(Number(req.params.id));
    res.json(approvals);
  });

  app.post('/api/it/tickets/:id/approvals', requireAuth, async (req: any, res) => {
    try {
      const input = insertTicketApprovalSchema.parse({ ...req.body, ticketId: Number(req.params.id) });
      const approval = await storage.createTicketApproval(input);
      res.status(201).json(approval);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/ticket-approvals/:id', requireAuth, async (req: any, res) => {
    const approval = await storage.updateTicketApproval(Number(req.params.id), { ...req.body, decidedAt: new Date() });
    res.json(approval);
  });

  app.get('/api/it/tickets/:id/followers', requireAuth, async (req, res) => {
    const followers = await storage.getTicketFollowers(Number(req.params.id));
    res.json(followers);
  });

  app.post('/api/it/tickets/:id/followers', requireAuth, async (req: any, res) => {
    try {
      const input = insertTicketFollowerSchema.parse({ ...req.body, ticketId: Number(req.params.id) });
      const follower = await storage.createTicketFollower(input);
      res.status(201).json(follower);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/tickets/:id/followers/:followerId', requireAuth, async (req, res) => {
    await storage.deleteTicketFollower(Number(req.params.followerId));
    res.json({ success: true });
  });

  app.get('/api/it/tickets/:id/timeline', requireAuth, async (req, res) => {
    const entries = await storage.getTicketTimeline(Number(req.params.id));
    res.json(entries);
  });

  app.post('/api/it/tickets/:id/timeline', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertTicketTimelineEntrySchema.parse({ ...req.body, ticketId: Number(req.params.id), authorUserId: userId, authorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const entry = await storage.createTicketTimelineEntry(input);
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/tickets/:id/emails', requireAuth, async (req, res) => {
    const emails = await storage.getTicketEmails(Number(req.params.id));
    res.json(emails);
  });

  app.post('/api/it/tickets/:id/emails', requireAuth, async (req: any, res) => {
    try {
      const input = insertTicketEmailSchema.parse({ ...req.body, ticketId: Number(req.params.id) });
      const email = await storage.createTicketEmail(input);
      res.status(201).json(email);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/tickets/:id/parts-labor', requireAuth, async (req, res) => {
    const entries = await storage.getPartsLabor(Number(req.params.id));
    res.json(entries);
  });

  app.post('/api/it/tickets/:id/parts-labor', requireAuth, async (req: any, res) => {
    try {
      const input = insertPartsLaborSchema.parse({ ...req.body, ticketId: Number(req.params.id) });
      const entry = await storage.createPartsLaborEntry(input);
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/parts-labor/:id', requireAuth, async (req, res) => {
    await storage.deletePartsLaborEntry(Number(req.params.id));
    res.json({ success: true });
  });

  // --- SLA Configs ---
  app.get('/api/it/sla-configs', requireAuth, async (req, res) => {
    const configs = await storage.getSlaConfigs();
    res.json(configs);
  });

  app.post('/api/it/sla-configs', requireAuth, async (req: any, res) => {
    try {
      const input = insertSlaConfigSchema.parse(req.body);
      const config = await storage.createSlaConfig(input);
      res.status(201).json(config);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/sla-configs/:id', requireAuth, async (req: any, res) => {
    const config = await storage.updateSlaConfig(Number(req.params.id), req.body);
    res.json(config);
  });

  app.delete('/api/it/sla-configs/:id', requireAuth, async (req, res) => {
    await storage.deleteSlaConfig(Number(req.params.id));
    res.json({ success: true });
  });

  // --- Fines ---
  app.get('/api/it/fines', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    if (req.query.status) filters.status = req.query.status;
    const finesList = await storage.getFines(filters);
    res.json(finesList);
  });

  app.get('/api/it/fines/:id', requireAuth, async (req, res) => {
    const fine = await storage.getFine(Number(req.params.id));
    if (!fine) return res.status(404).json({ message: "Not found" });
    res.json(fine);
  });

  app.post('/api/it/fines', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertFineSchema.parse({ ...req.body, issuedByUserId: userId, issuedByName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const fine = await storage.createFine(input);
      res.status(201).json(fine);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/fines/:id', requireAuth, async (req: any, res) => {
    const fine = await storage.updateFine(Number(req.params.id), req.body);
    res.json(fine);
  });

  app.get('/api/it/fines/:id/payments', requireAuth, async (req, res) => {
    const payments = await storage.getFinePayments(Number(req.params.id));
    res.json(payments);
  });

  app.post('/api/it/fines/:id/payments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertFinePaymentSchema.parse({ ...req.body, fineId: Number(req.params.id), receivedByUserId: userId, receivedByName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const payment = await storage.createFinePayment(input);
      const fine = await storage.getFine(Number(req.params.id));
      if (fine) {
        const totalPaid = parseFloat(fine.amountPaid || '0') + parseFloat(input.amount);
        const totalAmount = parseFloat(fine.amount);
        await storage.updateFine(fine.id, { amountPaid: String(totalPaid), status: totalPaid >= totalAmount ? 'paid' : 'partially_paid' });
      }
      res.status(201).json(payment);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/fine-adjustments', requireAuth, async (req, res) => {
    const fineId = req.query.fineId ? Number(req.query.fineId) : undefined;
    const status = req.query.status as string | undefined;
    const adjustments = await storage.getFineAdjustments(fineId, status);
    res.json(adjustments);
  });

  app.post('/api/it/fine-adjustments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertFineAdjustmentSchema.parse({ ...req.body, requestedByUserId: userId, requestedByName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const adjustment = await storage.createFineAdjustment(input);
      res.status(201).json(adjustment);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/fine-adjustments/:id', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const updates: any = { ...req.body, decidedAt: new Date() };
    if (req.body.status === 'approved') {
      updates.approvedByUserId = userId;
      updates.approvedByName = (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '');
    }
    const adjustment = await storage.updateFineAdjustment(Number(req.params.id), updates);
    if (adjustment.status === 'approved' && adjustment.fineId) {
      if (adjustment.adjustmentType === 'waive') {
        await storage.updateFine(adjustment.fineId, { status: 'waived' });
      } else if (adjustment.adjustmentType === 'community_service') {
        await storage.updateFine(adjustment.fineId, { status: 'community_service' });
      } else if (adjustment.adjustmentType === 'reduce' && adjustment.amount) {
        const fine = await storage.getFine(adjustment.fineId);
        if (fine) {
          const newAmount = Math.max(0, parseFloat(fine.amount) - parseFloat(adjustment.amount));
          await storage.updateFine(fine.id, { amount: String(newAmount), status: newAmount <= 0 ? 'waived' : 'adjusted' });
        }
      }
    }
    res.json(adjustment);
  });

  // --- Time/Mileage ---
  app.get('/api/it/time-entries', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.userId) filters.userId = req.query.userId;
    if (req.query.date) filters.date = req.query.date;
    const entries = await storage.getTimeEntries(filters);
    res.json(entries);
  });

  app.post('/api/it/time-entries', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertTimeEntrySchema.parse({ ...req.body, userId, userName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const entry = await storage.createTimeEntry(input);
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/time-entries/:id', requireAuth, async (req, res) => {
    await storage.deleteTimeEntry(Number(req.params.id));
    res.json({ success: true });
  });

  app.get('/api/it/mileage-entries', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.userId) filters.userId = req.query.userId;
    if (req.query.date) filters.date = req.query.date;
    const entries = await storage.getMileageEntries(filters);
    res.json(entries);
  });

  app.post('/api/it/mileage-entries', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertMileageEntrySchema.parse({ ...req.body, userId, userName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const entry = await storage.createMileageEntry(input);
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/mileage-entries/:id', requireAuth, async (req, res) => {
    await storage.deleteMileageEntry(Number(req.params.id));
    res.json({ success: true });
  });

  // --- Audit ---
  app.get('/api/it/audit-sessions', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    if (req.query.status) filters.status = req.query.status;
    const sessions = await storage.getAuditSessions(filters);
    res.json(sessions);
  });

  app.get('/api/it/audit-sessions/:id', requireAuth, async (req, res) => {
    const session = await storage.getAuditSession(Number(req.params.id));
    if (!session) return res.status(404).json({ message: "Not found" });
    res.json(session);
  });

  app.post('/api/it/audit-sessions', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertAuditSessionSchema.parse({ ...req.body, startedByUserId: userId, startedByName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || ''), actorUserId: userId, actorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const session = await storage.createAuditSession(input);
      res.status(201).json(session);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/audit-sessions/:id', requireAuth, async (req: any, res) => {
    const session = await storage.updateAuditSession(Number(req.params.id), req.body);
    res.json(session);
  });

  app.get('/api/it/audit-sessions/:id/scans', requireAuth, async (req, res) => {
    const scans = await storage.getAuditScans(Number(req.params.id));
    res.json(scans);
  });

  app.post('/api/it/audit-sessions/:id/scans', requireAuth, async (req: any, res) => {
    try {
      const sessionId = Number(req.params.id);
      const scannedTag = req.body.scannedTag;
      const asset = await storage.getAssetByTag(scannedTag);
      let result = 'unknown';
      let assetId = null;
      if (asset) {
        assetId = asset.id;
        const session = await storage.getAuditSession(sessionId);
        if (session && session.roomId && asset.currentRoomId === session.roomId) {
          result = 'found';
        } else {
          result = 'unexpected';
        }
      }
      const scan = await storage.createAuditScan({ auditSessionId: sessionId, assetId, scannedTag, result, notes: req.body.notes });
      const session = await storage.getAuditSession(sessionId);
      if (session) {
        await storage.updateAuditSession(sessionId, {
          totalScans: (session.totalScans || 0) + 1,
          successfulScans: result === 'found' ? (session.successfulScans || 0) + 1 : session.successfulScans,
          errorScans: result === 'error' ? (session.errorScans || 0) + 1 : session.errorScans,
          unexpectedCount: result === 'unexpected' ? (session.unexpectedCount || 0) + 1 : session.unexpectedCount,
          unknownCount: result === 'unknown' ? (session.unknownCount || 0) + 1 : session.unknownCount,
        });
      }
      res.status(201).json({ scan, asset, result });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/audit-logs', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.entityType) filters.entityType = req.query.entityType;
    if (req.query.performedById) filters.performedById = req.query.performedById;
    const logs = await storage.getAuditLogs(filters);
    res.json(logs);
  });

  app.post('/api/it/audit-logs', requireAuth, async (req: any, res) => {
    try {
      const input = insertAuditLogSchema.parse(req.body);
      const log = await storage.createAuditLog(input);
      res.status(201).json(log);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Sync Configs ---
  app.get('/api/it/sync-configs', requireAuth, async (req, res) => {
    const configs = await storage.getSyncConfigs();
    res.json(configs);
  });

  app.post('/api/it/sync-configs', requireAuth, async (req: any, res) => {
    try {
      const input = insertSyncConfigSchema.parse(req.body);
      const config = await storage.createSyncConfig(input);
      res.status(201).json(config);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/sync-configs/:id', requireAuth, async (req: any, res) => {
    const config = await storage.updateSyncConfig(Number(req.params.id), req.body);
    res.json(config);
  });

  // --- Insurance Policies (IT Ops) ---
  app.get('/api/it/insurance-policies', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    if (req.query.status) filters.status = req.query.status;
    const policies = await storage.getInsurancePolicies(filters);
    res.json(policies);
  });

  app.get('/api/it/insurance-policies/:id', requireAuth, async (req, res) => {
    const policy = await storage.getInsurancePolicy(Number(req.params.id));
    if (!policy) return res.status(404).json({ message: "Not found" });
    res.json(policy);
  });

  app.post('/api/it/insurance-policies', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertInsurancePolicySchema.parse({ ...req.body, createdByUserId: userId });
      const policy = await storage.createInsurancePolicy(input);
      res.status(201).json(policy);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/insurance-policies/:id', requireAuth, async (req: any, res) => {
    const policy = await storage.updateInsurancePolicy(Number(req.params.id), req.body);
    res.json(policy);
  });

  // --- AUP Templates & Signatures ---
  app.get('/api/it/aup-templates', requireAuth, async (req, res) => {
    const activeOnly = req.query.activeOnly === 'true';
    const templates = await storage.getAupTemplates(activeOnly);
    res.json(templates);
  });

  app.get('/api/it/aup-templates/:id', requireAuth, async (req, res) => {
    const template = await storage.getAupTemplate(Number(req.params.id));
    if (!template) return res.status(404).json({ message: "Not found" });
    res.json(template);
  });

  app.post('/api/it/aup-templates', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertAupTemplateSchema.parse({ ...req.body, createdByUserId: userId });
      const template = await storage.createAupTemplate(input);
      res.status(201).json(template);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/aup-templates/:id', requireAuth, async (req: any, res) => {
    const template = await storage.updateAupTemplate(Number(req.params.id), req.body);
    res.json(template);
  });

  app.get('/api/it/aup-signatures', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.schoolYear) filters.schoolYear = req.query.schoolYear;
    const sigs = await storage.getItAupSignatures(filters);
    res.json(sigs);
  });

  app.post('/api/it/aup-signatures', requireAuth, async (req: any, res) => {
    try {
      const input = insertItAupSignatureSchema.parse(req.body);
      const sig = await storage.createItAupSignature(input);
      res.status(201).json(sig);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/aup-signatures/:id', requireAuth, async (req: any, res) => {
    const sig = await storage.updateItAupSignature(Number(req.params.id), req.body);
    res.json(sig);
  });

  // --- Device Assignments ---
  app.get('/api/it/device-assignments', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.deviceId) filters.deviceId = Number(req.query.deviceId);
    if (req.query.studentId) filters.studentId = Number(req.query.studentId);
    if (req.query.userId) filters.userId = req.query.userId;
    if (req.query.includeDeleted === 'true') filters.includeDeleted = true;
    const assignments = await storage.getDeviceAssignments(filters);
    res.json(assignments);
  });

  app.post('/api/it/device-assignments', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertDeviceAssignmentSchema.parse({ ...req.body, assignedByUserId: userId });
      const assignment = await storage.createDeviceAssignment(input);
      res.status(201).json(assignment);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.post('/api/it/device-assignments/:id/return', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const assignment = await storage.closeDeviceAssignment(Number(req.params.id), userId);
    res.json(assignment);
  });

  app.delete('/api/it/device-assignments/:id', requireAuth, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const assignment = await storage.softDeleteDeviceAssignment(Number(req.params.id), userId, req.body.reason || 'Deleted by user');
    res.json(assignment);
  });

  app.get('/api/it/device-assignments/active/:deviceId', requireAuth, async (req, res) => {
    const assignment = await storage.getActiveDeviceAssignment(Number(req.params.deviceId));
    res.json(assignment || null);
  });

  // --- Batch Sessions ---
  app.get('/api/it/batch-sessions', requireAuth, async (req, res) => {
    const sessions = await storage.getBatchSessions();
    res.json(sessions);
  });

  app.get('/api/it/batch-sessions/:id', requireAuth, async (req, res) => {
    const session = await storage.getBatchSession(Number(req.params.id));
    if (!session) return res.status(404).json({ message: "Not found" });
    res.json(session);
  });

  app.post('/api/it/batch-sessions', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertBatchSessionSchema.parse({ ...req.body, actorUserId: userId, actorName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const session = await storage.createBatchSession(input);
      res.status(201).json(session);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/batch-sessions/:id', requireAuth, async (req: any, res) => {
    const session = await storage.updateBatchSession(Number(req.params.id), req.body);
    res.json(session);
  });

  app.post('/api/it/batch-sessions/:id/scan', requireAuth, async (req: any, res) => {
    try {
      const sessionId = Number(req.params.id);
      const userId = req.user.claims.sub;
      const { scannedTag } = req.body;
      const session = await storage.getBatchSession(sessionId);
      if (!session) return res.status(404).json({ message: "Session not found" });
      const asset = await storage.getAssetByTag(scannedTag);
      if (!asset) {
        await storage.updateBatchSession(sessionId, { totalScans: (session.totalScans || 0) + 1, errorScans: (session.errorScans || 0) + 1 });
        return res.status(404).json({ message: "Asset not found", scannedTag });
      }
      if (session.sessionType === 'checkin') {
        const activeAssignment = await storage.getActiveDeviceAssignment(asset.id);
        if (activeAssignment) await storage.closeDeviceAssignment(activeAssignment.id, userId);
        if (session.unassignOnCheckin) await storage.updateAsset(asset.id, { assignedUserId: null, assignedUserName: null, status: 'in_service' });
      } else if (session.sessionType === 'checkout') {
        if (!session.currentStudentId) return res.status(400).json({ message: "No student selected for checkout" });
        const student = await storage.getStudent(session.currentStudentId);
        await storage.createDeviceAssignment({ deviceId: asset.id, personType: 'student', studentId: session.currentStudentId, personName: student ? `${student.firstName} ${student.lastName}` : 'Unknown', assignedByUserId: userId, batchSessionId: sessionId });
        await storage.updateAsset(asset.id, { assignedUserName: student ? `${student.firstName} ${student.lastName}` : null, status: 'deployed' });
      }
      await storage.updateBatchSession(sessionId, { totalScans: (session.totalScans || 0) + 1, successfulScans: (session.successfulScans || 0) + 1 });
      res.json({ success: true, asset });
    } catch (err) {
      throw err;
    }
  });

  // --- Classroom Loaners ---
  app.get('/api/it/classroom-loaners', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.teacherUserId) filters.teacherUserId = req.query.teacherUserId;
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    if (req.query.status) filters.status = req.query.status;
    const loaners = await storage.getClassroomLoaners(filters);
    res.json(loaners);
  });

  app.post('/api/it/classroom-loaners', requireAuth, async (req: any, res) => {
    try {
      const input = insertClassroomLoanerSchema.parse(req.body);
      const loaner = await storage.createClassroomLoaner(input);
      res.status(201).json(loaner);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/classroom-loaners/:id', requireAuth, async (req: any, res) => {
    const loaner = await storage.updateClassroomLoaner(Number(req.params.id), req.body);
    res.json(loaner);
  });

  // --- Zoom ---
  app.get('/api/it/zoom/meetings', requireAuth, async (req, res) => {
    const meetings = await storage.getZoomMeetings();
    res.json(meetings);
  });

  app.post('/api/it/zoom/meetings', requireAuth, async (req: any, res) => {
    try {
      const input = insertZoomMeetingSchema.parse(req.body);
      const meeting = await storage.createZoomMeeting(input);
      res.status(201).json(meeting);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/zoom/chat', requireAuth, async (req, res) => {
    const channelName = req.query.channelName as string | undefined;
    const messages = await storage.getZoomChatMessages(channelName);
    res.json(messages);
  });

  app.post('/api/it/zoom/chat', requireAuth, async (req: any, res) => {
    try {
      const input = insertZoomChatMessageSchema.parse(req.body);
      const message = await storage.createZoomChatMessage(input);
      res.status(201).json(message);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/zoom/phone', requireAuth, async (req, res) => {
    const logs = await storage.getZoomPhoneLogs();
    res.json(logs);
  });

  app.post('/api/it/zoom/phone', requireAuth, async (req: any, res) => {
    try {
      const input = insertZoomPhoneLogSchema.parse(req.body);
      const log = await storage.createZoomPhoneLog(input);
      res.status(201).json(log);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  // --- Calendar Events & Room Reservations ---
  app.get('/api/it/calendar-events', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.calendarType) filters.calendarType = req.query.calendarType;
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    const events = await storage.getItCalendarEvents(filters);
    res.json(events);
  });

  app.post('/api/it/calendar-events', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertItCalendarEventSchema.parse({ ...req.body, createdByUserId: userId });
      const event = await storage.createItCalendarEvent(input);
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.get('/api/it/room-reservations', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.siteId) filters.siteId = Number(req.query.siteId);
    if (req.query.roomId) filters.roomId = Number(req.query.roomId);
    const reservations = await storage.getRoomReservations(filters);
    res.json(reservations);
  });

  app.post('/api/it/room-reservations', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertRoomReservationSchema.parse({ ...req.body, reservedByUserId: userId, reservedByName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const reservation = await storage.createRoomReservation(input);
      res.status(201).json(reservation);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/room-reservations/:id', requireAuth, async (req, res) => {
    await storage.deleteRoomReservation(Number(req.params.id));
    res.json({ success: true });
  });

  // --- Compliance & Funding ---
  app.get('/api/it/compliance-reviews', requireAuth, async (req, res) => {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.assetId) filters.assetId = Number(req.query.assetId);
    const reviews = await storage.getComplianceReviews(filters);
    res.json(reviews);
  });

  app.get('/api/it/compliance-reviews/:id', requireAuth, async (req, res) => {
    const review = await storage.getComplianceReview(Number(req.params.id));
    if (!review) return res.status(404).json({ message: "Not found" });
    res.json(review);
  });

  app.post('/api/it/compliance-reviews', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertComplianceReviewSchema.parse({ ...req.body, reviewedByUserId: userId, reviewedByName: (req.user.claims.first_name || '') + ' ' + (req.user.claims.last_name || '') });
      const review = await storage.createComplianceReview(input);
      res.status(201).json(review);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.patch('/api/it/compliance-reviews/:id', requireAuth, async (req: any, res) => {
    const review = await storage.updateComplianceReview(Number(req.params.id), req.body);
    res.json(review);
  });

  app.get('/api/it/funding-restrictions', requireAuth, async (req, res) => {
    const assetId = req.query.assetId ? Number(req.query.assetId) : undefined;
    const restrictions = await storage.getFundingRestrictions(assetId);
    res.json(restrictions);
  });

  app.post('/api/it/funding-restrictions', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = insertFundingRestrictionSchema.parse({ ...req.body, createdByUserId: userId });
      const restriction = await storage.createFundingRestriction(input);
      res.status(201).json(restriction);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err);
      throw err;
    }
  });

  app.delete('/api/it/funding-restrictions/:id', requireAuth, async (req, res) => {
    await storage.deleteFundingRestriction(Number(req.params.id));
    res.json({ success: true });
  });

  // Seed Data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingStudents = await storage.getStudents();
  if (existingStudents.length === 0) {
    console.log("Seeding database with ODR demo data...");
    
    const s1 = await storage.createStudent({ firstName: "Alice", lastName: "Smith", studentId: "S1001", grade: 9, gender: "female", ethnicity: "not_specified", hispanicLatino: false, raceCodes: ["700"], raceMissing: false, iepStatus: false, elStatus: false });
    const s2 = await storage.createStudent({ firstName: "Bob", lastName: "Jones", studentId: "S1002", grade: 10, gender: "male", ethnicity: "not_specified", hispanicLatino: false, raceCodes: ["600"], raceMissing: false, iepStatus: false, elStatus: false });
    const s3 = await storage.createStudent({ firstName: "Charlie", lastName: "Brown", studentId: "S1003", grade: 8, gender: "male", ethnicity: "not_specified", hispanicLatino: true, raceCodes: ["700"], raceMissing: false, iepStatus: true, elStatus: true });
    const s4 = await storage.createStudent({ firstName: "Diana", lastName: "Garcia", studentId: "S1004", grade: 9, gender: "female", ethnicity: "not_specified", hispanicLatino: true, raceCodes: null, raceMissing: false, iepStatus: false, elStatus: false });
    const s5 = await storage.createStudent({ firstName: "Ethan", lastName: "Lee", studentId: "S1005", grade: 11, gender: "male", ethnicity: "not_specified", hispanicLatino: false, raceCodes: ["204"], raceMissing: false, iepStatus: false, elStatus: false });
    const s6 = await storage.createStudent({ firstName: "Fatima", lastName: "Ahmed", studentId: "S1006", grade: 10, gender: "female", ethnicity: "not_specified", hispanicLatino: false, raceCodes: ["600", "700"], raceMissing: false, iepStatus: true, elStatus: false });
    const s7 = await storage.createStudent({ firstName: "George", lastName: "Williams", studentId: "S1007", grade: 8, gender: "male", ethnicity: "not_specified", hispanicLatino: false, raceCodes: ["700"], raceMissing: false, iepStatus: false, elStatus: false });
    const s8 = await storage.createStudent({ firstName: "Hannah", lastName: "Nguyen", studentId: "S1008", grade: 12, gender: "female", ethnicity: "not_specified", hispanicLatino: false, raceCodes: ["204"], raceMissing: false, iepStatus: false, elStatus: false });

    // Seed incidents with ODR-standard fields for demo analytics
    const demoReporterId = "demo-seed";
    const incidentData = [
      { studentId: s1.id, type: "behavioral" as const, referralLevel: "minor" as const, location: "classroom" as const, motivation: "avoid_task" as const, adminAction: "conference_with_student" as const, timeOfDay: "morning", description: "Disruptive behavior during math class", preReferralActions: "Verbal warning / redirect, Proximity / seating change", occurredAt: new Date("2026-01-06T09:30:00") },
      { studentId: s2.id, type: "behavioral" as const, referralLevel: "major" as const, location: "hallway" as const, motivation: "obtain_peer_attention" as const, adminAction: "loss_of_privilege" as const, timeOfDay: "mid_morning", description: "Running and shoving in hallway between classes", occurredAt: new Date("2026-01-07T10:15:00") },
      { studentId: s3.id, type: "bullying" as const, referralLevel: "major" as const, location: "cafeteria" as const, motivation: "obtain_peer_attention" as const, adminAction: "parent_contact" as const, timeOfDay: "lunch", description: "Verbal harassment toward another student", occurredAt: new Date("2026-01-08T12:00:00") },
      { studentId: s1.id, type: "behavioral" as const, referralLevel: "major" as const, location: "classroom" as const, motivation: "avoid_task" as const, adminAction: "detention" as const, timeOfDay: "afternoon", description: "Refused to complete assignment, disrupted class", preReferralActions: "Verbal warning / redirect, Student conference, Parent/guardian contact", occurredAt: new Date("2026-01-10T13:45:00") },
      { studentId: s4.id, type: "attendance" as const, referralLevel: "minor" as const, location: "office" as const, motivation: "unknown" as const, adminAction: "parent_contact" as const, timeOfDay: "morning", description: "Third unexcused tardy this week", occurredAt: new Date("2026-01-13T08:15:00") },
      { studentId: s5.id, type: "academic" as const, referralLevel: "major" as const, location: "classroom" as const, motivation: "avoid_task" as const, adminAction: "conference_with_student" as const, timeOfDay: "afternoon", description: "Academic dishonesty on chemistry exam", occurredAt: new Date("2026-01-14T14:30:00") },
      { studentId: s2.id, type: "behavioral" as const, referralLevel: "minor" as const, location: "gym" as const, motivation: "obtain_peer_attention" as const, adminAction: "time_in_office" as const, timeOfDay: "mid_morning", description: "Unsafe behavior during PE", preReferralActions: "Verbal warning / redirect", occurredAt: new Date("2026-01-15T10:00:00") },
      { studentId: s6.id, type: "behavioral" as const, referralLevel: "major" as const, location: "classroom" as const, motivation: "sensory" as const, adminAction: "referral_to_counselor" as const, timeOfDay: "morning", description: "Emotional outburst, left classroom without permission", preReferralActions: "Buddy room / cool-down, Restorative conversation", occurredAt: new Date("2026-01-16T09:00:00") },
      { studentId: s3.id, type: "behavioral" as const, referralLevel: "minor" as const, location: "playground" as const, motivation: "obtain_item" as const, adminAction: "restitution" as const, timeOfDay: "lunch", description: "Took another student's basketball, refused to return", occurredAt: new Date("2026-01-20T12:30:00") },
      { studentId: s7.id, type: "other" as const, referralLevel: "major" as const, location: "bus" as const, motivation: "obtain_peer_attention" as const, adminAction: "bus_suspension" as const, timeOfDay: "after_school", description: "Threw objects on bus, safety concern", occurredAt: new Date("2026-01-21T15:30:00") },
      { studentId: s1.id, type: "behavioral" as const, referralLevel: "major" as const, location: "hallway" as const, motivation: "avoid_adult" as const, adminAction: "in_school_suspension" as const, timeOfDay: "mid_morning", description: "Defiance toward staff member in hallway", preReferralActions: "Verbal warning / redirect, Student conference", occurredAt: new Date("2026-01-22T10:45:00") },
      { studentId: s2.id, type: "bullying" as const, referralLevel: "major" as const, location: "restroom" as const, motivation: "obtain_peer_attention" as const, adminAction: "out_of_school_suspension" as const, timeOfDay: "afternoon", description: "Physical altercation in restroom", occurredAt: new Date("2026-01-23T14:00:00") },
      { studentId: s8.id, type: "attendance" as const, referralLevel: "minor" as const, location: "office" as const, motivation: "unknown" as const, adminAction: "parent_contact" as const, timeOfDay: "morning", description: "Excessive absences, 5th this month", occurredAt: new Date("2026-01-27T08:00:00") },
      { studentId: s4.id, type: "behavioral" as const, referralLevel: "minor" as const, location: "library" as const, motivation: "avoid_task" as const, adminAction: "loss_of_privilege" as const, timeOfDay: "afternoon", description: "Using phone during study hall despite warnings", preReferralActions: "Verbal warning / redirect, Loss of privilege", occurredAt: new Date("2026-01-28T13:15:00") },
      { studentId: s3.id, type: "behavioral" as const, referralLevel: "major" as const, location: "classroom" as const, motivation: "obtain_peer_attention" as const, adminAction: "behavior_contract" as const, timeOfDay: "morning", description: "Third classroom disruption this month", preReferralActions: "Verbal warning / redirect, Student conference, Behavior reflection sheet", occurredAt: new Date("2026-01-29T09:30:00") },
      { studentId: s5.id, type: "other" as const, referralLevel: "minor" as const, location: "parking_lot" as const, motivation: "unknown" as const, adminAction: "conference_with_student" as const, timeOfDay: "before_school", description: "Skateboarding in parking lot, safety violation", occurredAt: new Date("2026-02-03T07:45:00") },
      { studentId: s2.id, type: "behavioral" as const, referralLevel: "major" as const, location: "cafeteria" as const, motivation: "obtain_item" as const, adminAction: "community_service" as const, timeOfDay: "lunch", description: "Food throwing incident in cafeteria", occurredAt: new Date("2026-02-04T12:15:00") },
      { studentId: s6.id, type: "behavioral" as const, referralLevel: "major" as const, location: "classroom" as const, motivation: "avoid_task" as const, adminAction: "referral_to_counselor" as const, timeOfDay: "afternoon", description: "Shutdown behavior, refusing to participate", preReferralActions: "Verbal warning / redirect, Buddy room / cool-down", occurredAt: new Date("2026-02-05T14:15:00") },
    ];

    for (const data of incidentData) {
      await storage.createIncident({ ...data, reporterId: demoReporterId });
    }

    // Seed positive behaviors for PBIS demo
    const pbData = [
      { studentId: s1.id, expectation: "respect" as const, points: 2, description: "Helped a new student find their classroom", location: "hallway" as const, occurredAt: new Date("2026-01-07T08:30:00") },
      { studentId: s4.id, expectation: "responsibility" as const, points: 1, description: "Turned in all homework on time this week", location: "classroom" as const, occurredAt: new Date("2026-01-08T14:00:00") },
      { studentId: s5.id, expectation: "safety" as const, points: 1, description: "Reminded peers about lab safety rules", location: "classroom" as const, occurredAt: new Date("2026-01-09T10:30:00") },
      { studentId: s8.id, expectation: "kindness" as const, points: 3, description: "Organized a study group for struggling classmates", location: "library" as const, occurredAt: new Date("2026-01-10T15:00:00") },
      { studentId: s4.id, expectation: "perseverance" as const, points: 2, description: "Stayed after class to finish challenging math problems", location: "classroom" as const, occurredAt: new Date("2026-01-13T15:30:00") },
      { studentId: s1.id, expectation: "integrity" as const, points: 1, description: "Returned found lunch money to the office", location: "cafeteria" as const, occurredAt: new Date("2026-01-14T12:15:00") },
      { studentId: s3.id, expectation: "respect" as const, points: 1, description: "Used kind words when disagreeing in group work", location: "classroom" as const, occurredAt: new Date("2026-01-15T09:45:00") },
      { studentId: s8.id, expectation: "responsibility" as const, points: 2, description: "Volunteered to clean up the cafeteria", location: "cafeteria" as const, occurredAt: new Date("2026-01-16T12:45:00") },
      { studentId: s5.id, expectation: "kindness" as const, points: 2, description: "Shared supplies with a student who forgot theirs", location: "classroom" as const, occurredAt: new Date("2026-01-20T10:00:00") },
      { studentId: s7.id, expectation: "safety" as const, points: 1, description: "Walked on the right side of the hallway", location: "hallway" as const, occurredAt: new Date("2026-01-21T08:00:00") },
      { studentId: s4.id, expectation: "respect" as const, points: 2, description: "Actively listened during peer presentations", location: "classroom" as const, occurredAt: new Date("2026-01-22T11:00:00") },
      { studentId: s8.id, expectation: "perseverance" as const, points: 3, description: "Completed extra credit project with excellent research", location: "library" as const, occurredAt: new Date("2026-01-27T14:30:00") },
      { studentId: s1.id, expectation: "kindness" as const, points: 1, description: "Included a shy student in lunch group", location: "cafeteria" as const, occurredAt: new Date("2026-01-28T12:00:00") },
      { studentId: s6.id, expectation: "perseverance" as const, points: 2, description: "Completed all assignments despite challenges", location: "classroom" as const, occurredAt: new Date("2026-01-29T14:00:00") },
      { studentId: s2.id, expectation: "responsibility" as const, points: 1, description: "Cleaned up after science experiment without being asked", location: "classroom" as const, occurredAt: new Date("2026-02-03T11:30:00") },
    ];

    for (const data of pbData) {
      await storage.createPositiveBehavior({ ...data, awardedBy: demoReporterId });
    }

    // Seed CICO plans for Tier 2 demo
    const cicoPlan1 = await storage.createCicoPlan({
      studentId: s1.id,
      mentorId: demoReporterId,
      goalPercent: 80,
      status: "active",
      startDate: new Date("2026-01-13"),
      notes: "Frequent classroom disruptions; goal is to reduce defiance and improve on-task behavior.",
    });
    const cicoPlan2 = await storage.createCicoPlan({
      studentId: s3.id,
      mentorId: demoReporterId,
      goalPercent: 75,
      status: "active",
      startDate: new Date("2026-01-20"),
      notes: "Social skill development; focus on respectful interactions with peers.",
    });

    // Seed daily reports for plan 1
    const dprData1 = [
      { planId: cicoPlan1.id, studentId: s1.id, reportDate: new Date("2026-01-13"), checkedIn: true, checkedOut: true, period1Score: 2, period2Score: 1, period3Score: 2, period4Score: 3, period5Score: 2, period6Score: 1 },
      { planId: cicoPlan1.id, studentId: s1.id, reportDate: new Date("2026-01-14"), checkedIn: true, checkedOut: true, period1Score: 2, period2Score: 2, period3Score: 2, period4Score: 2, period5Score: 3, period6Score: 2 },
      { planId: cicoPlan1.id, studentId: s1.id, reportDate: new Date("2026-01-15"), checkedIn: true, checkedOut: false, period1Score: 1, period2Score: 1, period3Score: 2, period4Score: 1, period5Score: 2, period6Score: 1 },
      { planId: cicoPlan1.id, studentId: s1.id, reportDate: new Date("2026-01-16"), checkedIn: true, checkedOut: true, period1Score: 3, period2Score: 2, period3Score: 3, period4Score: 2, period5Score: 3, period6Score: 2 },
      { planId: cicoPlan1.id, studentId: s1.id, reportDate: new Date("2026-01-20"), checkedIn: true, checkedOut: true, period1Score: 2, period2Score: 3, period3Score: 2, period4Score: 3, period5Score: 2, period6Score: 3 },
      { planId: cicoPlan1.id, studentId: s1.id, reportDate: new Date("2026-01-21"), checkedIn: true, checkedOut: true, period1Score: 3, period2Score: 2, period3Score: 3, period4Score: 3, period5Score: 3, period6Score: 2 },
    ];
    for (const data of dprData1) {
      await storage.createCicoDailyReport(data);
    }

    // Seed daily reports for plan 2
    const dprData2 = [
      { planId: cicoPlan2.id, studentId: s3.id, reportDate: new Date("2026-01-20"), checkedIn: true, checkedOut: true, period1Score: 1, period2Score: 2, period3Score: 1, period4Score: 2, period5Score: 1, period6Score: 2 },
      { planId: cicoPlan2.id, studentId: s3.id, reportDate: new Date("2026-01-21"), checkedIn: true, checkedOut: true, period1Score: 2, period2Score: 2, period3Score: 2, period4Score: 1, period5Score: 2, period6Score: 2 },
      { planId: cicoPlan2.id, studentId: s3.id, reportDate: new Date("2026-01-22"), checkedIn: false, checkedOut: true, period1Score: 2, period2Score: 1, period3Score: 2, period4Score: 2, period5Score: 3, period6Score: 1 },
    ];
    for (const data of dprData2) {
      await storage.createCicoDailyReport(data);
    }

    console.log("ODR demo seeding complete: 8 students, 18 incidents, 15 positive behaviors, 2 CICO plans.");
  }
}
