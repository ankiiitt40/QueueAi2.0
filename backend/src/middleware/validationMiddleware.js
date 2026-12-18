import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

export const validate = (schema) => (req, res, next) => {
  try {
    schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    next();
  } catch (err) {
    const message = err.errors?.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ') || err.message;
    next(new AppError(`Validation Failed: ${message}`, 400));
  }
};

// --- SCHEMAS ---

export const accountSchemas = {
  updateScheduling: z.object({
    body: z.object({
      timezone: z.string().min(1, "Timezone is required"),
      schedulingMode: z.enum(['auto', 'manual']),
      preferredSlots: z.array(z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:mm)"))
    })
  }),
  updateContext: z.object({
    body: z.object({
      niche: z.string().optional(),
      tone: z.string().optional(),
      style: z.string().optional(),
      interests: z.array(z.string()).optional(),
      keywords: z.array(z.string()).optional(),
    })
  })
};

export const postSchemas = {
  generate: z.object({
    body: z.object({
      accountId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Account ID")
    })
  }),
  deploy: z.object({
    params: z.object({
      id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Post ID")
    })
  })
};

export const authSchemas = {
  login: z.object({
    body: z.object({
      email: z.string().email("Invalid email format"),
      password: z.string().min(6, "Password must be at least 6 characters")
    })
  }),
  register: z.object({
    body: z.object({
      name: z.string().min(3, "Name must be at least 3 characters"),
      email: z.string().email("Invalid email format"),
      password: z.string().min(6, "Password must be at least 6 characters")
    })
  })
};

export const jobSchemas = {
  generate: z.object({
    body: z.object({
      accountId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Account ID"),
      topic: z.string().optional()
    })
  }),
  schedule: z.object({
    body: z.object({
      accountId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Account ID"),
      tweet: z.string().min(1, "Tweet content is required"),
      scheduledTime: z.string().datetime()
    })
  })
};
