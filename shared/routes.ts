
import { z } from 'zod';
import { 
  insertStudentSchema, 
  insertIncidentSchema, 
  insertInterventionSchema, 
  insertProfileSchema,
  insertAeriesConfigSchema,
  insertPositiveBehaviorSchema,
  insertCicoPlanSchema,
  insertCicoDailyReportSchema,
  insertHallPassSchema,
  insertNoContactPairSchema,
  insertRewardsCatalogSchema,
  insertRewardsRedemptionSchema,
  insertSelCheckinSchema,
  insertSchoolCalendarSchema,
  insertTaskSchema,
  insertAttendanceRecordSchema,
  insertAnnouncementSchema,
  insertEventSchema,
  insertEventCheckinSchema,
  students,
  incidents,
  interventions,
  profiles,
  aeriesConfig,
  positiveBehaviors,
  cicoPlans,
  cicoDailyReports,
  hallPasses,
  noContactPairs,
  noContactAlerts,
  rewardsCatalog,
  rewardsRedemptions,
  selCheckins,
  schoolCalendar,
  tasks,
  attendanceRecords,
  announcements,
  events,
  eventCheckins,
  moduleConfig,
  incidentTypeEnum,
  interventionTypeEnum,
  pbisExpectationEnum,
  cicoStatusEnum,
  consequenceStatusEnum,
  passStatusEnum,
  passDestinationEnum,
  moodScaleEnum,
  attendanceStatusEnum,
  announcementPriorityEnum,
  eventTypeEnum,
  calendarDayTypeEnum,
  taskTypeEnum,
  taskStatusEnum
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  // Profiles
  profile: {
    get: {
      method: 'GET' as const,
      path: '/api/profile' as const,
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: z.null(), // Profile might not exist yet
      },
    },
    update: {
      method: 'POST' as const, // Upsert
      path: '/api/profile' as const,
      input: insertProfileSchema.omit({ userId: true }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
      },
    },
  },

  // Students
  students: {
    list: {
      method: 'GET' as const,
      path: '/api/students' as const,
      responses: {
        200: z.array(z.custom<typeof students.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/students/:id' as const,
      responses: {
        200: z.custom<typeof students.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/students' as const,
      input: insertStudentSchema,
      responses: {
        201: z.custom<typeof students.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },

  // Incidents
  incidents: {
    list: {
      method: 'GET' as const,
      path: '/api/incidents' as const,
      input: z.object({
        studentId: z.coerce.number().optional(),
        type: z.enum(incidentTypeEnum.enumValues).optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof incidents.$inferSelect & { student: typeof students.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/incidents' as const,
      input: insertIncidentSchema,
      responses: {
        201: z.custom<typeof incidents.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/incidents/:id' as const,
      responses: {
        200: z.custom<typeof incidents.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    updateConsequence: {
      method: 'PATCH' as const,
      path: '/api/incidents/:id/consequence' as const,
      input: z.object({
        consequenceStatus: z.enum(consequenceStatusEnum.enumValues).optional(),
        consequenceNotes: z.string().optional(),
        adminAction: z.string().optional(),
        followUpDate: z.string().optional(),
        teacherNotified: z.boolean().optional(),
      }),
      responses: {
        200: z.custom<typeof incidents.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },

  // Interventions
  interventions: {
    list: {
      method: 'GET' as const,
      path: '/api/interventions' as const,
      input: z.object({
        studentId: z.coerce.number().optional(),
        incidentId: z.coerce.number().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof interventions.$inferSelect & { student: typeof students.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/interventions' as const,
      input: insertInterventionSchema,
      responses: {
        201: z.custom<typeof interventions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },

  // Analytics
  analytics: {
    dashboard: {
      method: 'GET' as const,
      path: '/api/analytics/dashboard' as const,
      responses: {
        200: z.object({
          incidentsByType: z.array(z.object({ type: z.string(), count: z.number() })),
          incidentsByGrade: z.array(z.object({ grade: z.number(), count: z.number() })),
          recentActivity: z.array(z.any()), // Simplified for MVP
        }),
      },
    },
  },

  // ODR Analytics
  odr: {
    analytics: {
      method: 'GET' as const,
      path: '/api/analytics/odr' as const,
      responses: {
        200: z.object({
          byBehavior: z.array(z.object({ type: z.string(), count: z.number() })),
          byLocation: z.array(z.object({ location: z.string(), count: z.number() })),
          byTimeOfDay: z.array(z.object({ timeOfDay: z.string(), count: z.number() })),
          byDayOfWeek: z.array(z.object({ dayOfWeek: z.number(), dayName: z.string(), count: z.number() })),
          byMotivation: z.array(z.object({ motivation: z.string(), count: z.number() })),
          byMonth: z.array(z.object({ month: z.string(), count: z.number() })),
          topStudents: z.array(z.object({
            studentId: z.number(),
            firstName: z.string(),
            lastName: z.string(),
            grade: z.number(),
            count: z.number(),
          })),
          totalReferrals: z.number(),
          avgPerSchoolDay: z.number(),
        }),
      },
    },
    equity: {
      method: 'GET' as const,
      path: '/api/analytics/equity' as const,
      responses: {
        200: z.object({
          byEthnicity: z.array(z.object({ ethnicity: z.string(), referralCount: z.number(), studentCount: z.number(), rate: z.number() })),
          byGender: z.array(z.object({ gender: z.string(), referralCount: z.number(), studentCount: z.number(), rate: z.number() })),
          byIep: z.array(z.object({ iepStatus: z.boolean(), referralCount: z.number(), studentCount: z.number(), rate: z.number() })),
          byGrade: z.array(z.object({ grade: z.number(), referralCount: z.number(), studentCount: z.number(), rate: z.number() })),
        }),
      },
    },
  },

  // Heatmap
  heatmap: {
    data: {
      method: 'GET' as const,
      path: '/api/analytics/heatmap' as const,
      responses: {
        200: z.array(z.object({
          location: z.string(),
          timeOfDay: z.string(),
          count: z.number(),
        })),
      },
    },
  },

  // Positive Behaviors (PBIS)
  positiveBehaviors: {
    list: {
      method: 'GET' as const,
      path: '/api/positive-behaviors' as const,
      responses: {
        200: z.array(z.custom<typeof positiveBehaviors.$inferSelect & { student: typeof students.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/positive-behaviors' as const,
      input: insertPositiveBehaviorSchema,
      responses: {
        201: z.custom<typeof positiveBehaviors.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    leaderboard: {
      method: 'GET' as const,
      path: '/api/positive-behaviors/leaderboard' as const,
      responses: {
        200: z.array(z.object({
          studentId: z.number(),
          firstName: z.string(),
          lastName: z.string(),
          grade: z.number(),
          totalPoints: z.number(),
        })),
      },
    },
  },

  // CICO (Check-In/Check-Out) Tier 2
  cico: {
    plans: {
      list: {
        method: 'GET' as const,
        path: '/api/cico/plans' as const,
        responses: {
          200: z.array(z.custom<typeof cicoPlans.$inferSelect & { student: typeof students.$inferSelect }>()),
        },
      },
      get: {
        method: 'GET' as const,
        path: '/api/cico/plans/:id' as const,
        responses: {
          200: z.custom<typeof cicoPlans.$inferSelect & { student: typeof students.$inferSelect }>(),
          404: errorSchemas.notFound,
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/cico/plans' as const,
        input: insertCicoPlanSchema,
        responses: {
          201: z.custom<typeof cicoPlans.$inferSelect>(),
          400: errorSchemas.validation,
        },
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/cico/plans/:id' as const,
        input: z.object({
          status: z.enum(cicoStatusEnum.enumValues).optional(),
          goalPercent: z.number().min(1).max(100).optional(),
          endDate: z.string().optional(),
          notes: z.string().optional(),
        }),
        responses: {
          200: z.custom<typeof cicoPlans.$inferSelect>(),
          404: errorSchemas.notFound,
        },
      },
    },
    dailyReports: {
      list: {
        method: 'GET' as const,
        path: '/api/cico/plans/:planId/reports' as const,
        responses: {
          200: z.array(z.custom<typeof cicoDailyReports.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/cico/plans/:planId/reports' as const,
        input: insertCicoDailyReportSchema.omit({ planId: true }),
        responses: {
          201: z.custom<typeof cicoDailyReports.$inferSelect>(),
          400: errorSchemas.validation,
        },
      },
    },
  },

  // At-Risk Alerts
  alerts: {
    atRisk: {
      method: 'GET' as const,
      path: '/api/alerts/at-risk' as const,
      responses: {
        200: z.array(z.object({
          studentId: z.number(),
          firstName: z.string(),
          lastName: z.string(),
          grade: z.number(),
          totalReferrals: z.number(),
          majorReferrals: z.number(),
          last30Days: z.number(),
          last7Days: z.number(),
          riskLevel: z.enum(['high', 'moderate', 'watch']),
          triggers: z.array(z.string()),
          hasCicoPlan: z.boolean(),
          hasIntervention: z.boolean(),
        })),
      },
    },
  },

  // Hall Passes
  hallPasses: {
    list: {
      method: 'GET' as const,
      path: '/api/hall-passes' as const,
      responses: { 200: z.array(z.any()) },
    },
    active: {
      method: 'GET' as const,
      path: '/api/hall-passes/active' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/hall-passes' as const,
      input: insertHallPassSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    return: {
      method: 'PATCH' as const,
      path: '/api/hall-passes/:id/return' as const,
      responses: { 200: z.any() },
    },
  },

  // No-Contact Safety
  noContact: {
    list: {
      method: 'GET' as const,
      path: '/api/no-contact' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/no-contact' as const,
      input: insertNoContactPairSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    deactivate: {
      method: 'PATCH' as const,
      path: '/api/no-contact/:id/deactivate' as const,
      responses: { 200: z.any() },
    },
    alerts: {
      method: 'GET' as const,
      path: '/api/no-contact/alerts' as const,
      responses: { 200: z.array(z.any()) },
    },
    acknowledgeAlert: {
      method: 'PATCH' as const,
      path: '/api/no-contact/alerts/:id/acknowledge' as const,
      responses: { 200: z.any() },
    },
  },

  // Rewards Store
  rewards: {
    catalog: {
      method: 'GET' as const,
      path: '/api/rewards/catalog' as const,
      responses: { 200: z.array(z.any()) },
    },
    createItem: {
      method: 'POST' as const,
      path: '/api/rewards/catalog' as const,
      input: insertRewardsCatalogSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    updateItem: {
      method: 'PATCH' as const,
      path: '/api/rewards/catalog/:id' as const,
      responses: { 200: z.any() },
    },
    redemptions: {
      method: 'GET' as const,
      path: '/api/rewards/redemptions' as const,
      responses: { 200: z.array(z.any()) },
    },
    redeem: {
      method: 'POST' as const,
      path: '/api/rewards/redemptions' as const,
      input: insertRewardsRedemptionSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    balance: {
      method: 'GET' as const,
      path: '/api/rewards/balance/:studentId' as const,
      responses: { 200: z.object({ balance: z.number() }) },
    },
  },

  // SEL Check-Ins
  sel: {
    list: {
      method: 'GET' as const,
      path: '/api/sel-checkins' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/sel-checkins' as const,
      input: insertSelCheckinSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/sel-checkins/:id' as const,
      responses: { 200: z.any() },
    },
  },

  // Attendance
  attendance: {
    list: {
      method: 'GET' as const,
      path: '/api/attendance' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/attendance' as const,
      input: insertAttendanceRecordSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    summary: {
      method: 'GET' as const,
      path: '/api/attendance/summary' as const,
      responses: { 200: z.array(z.any()) },
    },
  },

  // Announcements
  announcements: {
    list: {
      method: 'GET' as const,
      path: '/api/announcements' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/announcements' as const,
      input: insertAnnouncementSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/announcements/:id' as const,
      responses: { 200: z.any() },
    },
  },

  // Events
  events: {
    list: {
      method: 'GET' as const,
      path: '/api/events' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/events' as const,
      input: insertEventSchema,
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
    checkins: {
      method: 'GET' as const,
      path: '/api/events/:eventId/checkins' as const,
      responses: { 200: z.array(z.any()) },
    },
    checkin: {
      method: 'POST' as const,
      path: '/api/events/:eventId/checkins' as const,
      input: insertEventCheckinSchema.omit({ eventId: true }),
      responses: { 201: z.any(), 400: errorSchemas.validation },
    },
  },

  // Aeries Integration
  aeries: {
    getConfig: {
      method: 'GET' as const,
      path: '/api/aeries/config' as const,
      responses: {
        200: z.custom<typeof aeriesConfig.$inferSelect>(),
        404: z.null(),
      },
    },
    updateConfig: {
      method: 'POST' as const,
      path: '/api/aeries/config' as const,
      input: insertAeriesConfigSchema,
      responses: {
        200: z.custom<typeof aeriesConfig.$inferSelect>(),
      },
    },
    syncStudents: {
      method: 'POST' as const,
      path: '/api/aeries/sync/students' as const,
      responses: {
        200: z.object({ count: z.number() }),
      },
    },
    exportIncidents: {
      method: 'POST' as const,
      path: '/api/aeries/sync/incidents' as const,
      responses: {
        200: z.object({ count: z.number() }),
      },
    },
  },

  staff: {
    list: {
      method: 'GET' as const,
      path: '/api/staff' as const,
      responses: {
        200: z.array(z.any()),
      },
    },
    updateRole: {
      method: 'PATCH' as const,
      path: '/api/staff/:userId/role' as const,
      input: z.object({
        role: z.enum(['teacher', 'site_leader', 'district_admin', 'student', 'site_clerical', 'site_security', 'site_sel']),
      }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
      },
    },
  },

  modules: {
    list: {
      method: 'GET' as const,
      path: '/api/modules' as const,
      responses: {
        200: z.array(z.custom<typeof moduleConfig.$inferSelect>()),
      },
    },
    upsert: {
      method: 'PUT' as const,
      path: '/api/modules/:moduleKey' as const,
      input: z.object({
        moduleName: z.string(),
        description: z.string().optional(),
        enabled: z.boolean(),
        visibleToRoles: z.array(z.string()).optional(),
      }),
      responses: {
        200: z.custom<typeof moduleConfig.$inferSelect>(),
      },
    },
  },

  // Academic Calendar
  calendar: {
    list: {
      method: 'GET' as const,
      path: '/api/calendar' as const,
      responses: {
        200: z.array(z.custom<typeof schoolCalendar.$inferSelect>()),
      },
    },
    upsert: {
      method: 'POST' as const,
      path: '/api/calendar' as const,
      input: insertSchoolCalendarSchema,
      responses: {
        200: z.custom<typeof schoolCalendar.$inferSelect>(),
      },
    },
    bulkUpsert: {
      method: 'POST' as const,
      path: '/api/calendar/bulk' as const,
      input: z.object({
        days: z.array(insertSchoolCalendarSchema),
      }),
      responses: {
        200: z.array(z.custom<typeof schoolCalendar.$inferSelect>()),
      },
    },
    checkSchoolDay: {
      method: 'GET' as const,
      path: '/api/calendar/check/:date' as const,
      responses: {
        200: z.object({ isSchoolDay: z.boolean() }),
      },
    },
  },

  // Universal Tasks
  tasks: {
    myTasks: {
      method: 'GET' as const,
      path: '/api/tasks/my-tasks' as const,
      responses: {
        200: z.array(z.custom<any>()),
      },
    },
    siteTasks: {
      method: 'GET' as const,
      path: '/api/tasks/site-tasks' as const,
      responses: {
        200: z.array(z.custom<any>()),
      },
    },
    allTasks: {
      method: 'GET' as const,
      path: '/api/tasks/all' as const,
      responses: {
        200: z.array(z.custom<any>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tasks' as const,
      input: insertTaskSchema.omit({ createdBy: true }),
      responses: {
        201: z.custom<typeof tasks.$inferSelect>(),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/tasks/:id' as const,
      input: z.object({
        status: z.enum(['open', 'in_progress', 'completed', 'cancelled']).optional(),
        notes: z.string().optional(),
        priority: z.number().optional(),
        dueDate: z.string().optional(),
        dueDateChangeReason: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof tasks.$inferSelect>(),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
