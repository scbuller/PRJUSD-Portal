
import { z } from 'zod';
import { 
  insertStudentSchema, 
  insertIncidentSchema, 
  insertInterventionSchema, 
  insertProfileSchema,
  insertAeriesConfigSchema,
  students,
  incidents,
  interventions,
  profiles,
  aeriesConfig,
  incidentTypeEnum,
  interventionTypeEnum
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
