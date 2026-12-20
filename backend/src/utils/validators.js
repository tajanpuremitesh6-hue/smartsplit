import { z } from 'zod';
import {
  EXPENSE_CATEGORIES,
  GROUP_CATEGORIES,
  SETTLEMENT_METHODS,
  SPLIT_TYPES,
} from './constants.js';

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier format');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  preferences: z
    .object({
      emailNotifications: z.boolean().optional(),
      inAppNotifications: z.boolean().optional(),
      budgetLimitPaise: z.number().int().nonnegative().nullable().optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name must be at least 2 characters').max(100),
  description: z.string().trim().max(500).optional().default(''),
  category: z.enum(GROUP_CATEGORIES).optional().default('other'),
  simplifyDebts: z.boolean().optional().default(true),
});

export const updateGroupSchema = createGroupSchema.partial();

export const addMemberSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
});

const participantInputSchema = z.object({
  user: objectIdSchema,
  sharePaise: z.number().int().nonnegative().optional(),
  percentageBps: z.number().int().min(0).max(10000).optional(),
  weight: z.number().nonnegative().optional(),
});

export const createExpenseSchema = z.object({
  group: objectIdSchema,
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(120),
  description: z.string().trim().max(1000).optional().default(''),
  amountPaise: z.number().int().positive('Amount must be a positive integer in paise'),
  category: z.enum(EXPENSE_CATEGORIES).optional().default('other'),
  date: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
  payer: objectIdSchema,
  splitType: z.enum(SPLIT_TYPES),
  participants: z.array(participantInputSchema).min(1, 'Select at least one participant'),
  aiAssisted: z.boolean().optional().default(false),
});

export const updateExpenseSchema = createExpenseSchema.omit({ group: true }).partial();

export const createSettlementSchema = z
  .object({
    group: objectIdSchema,
    fromUser: objectIdSchema,
    toUser: objectIdSchema,
    amountPaise: z.number().int().positive('Settlement amount must be positive integer paise'),
    method: z.enum(SETTLEMENT_METHODS).optional().default('upi'),
    note: z.string().trim().max(300).optional().default(''),
    settledAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
  })
  .refine((data) => data.fromUser !== data.toUser, {
    message: 'Payer and recipient must be different users.',
    path: ['toUser'],
  });

export const aiParseExpenseSchema = z.object({
  text: z.string().trim().min(3, 'Describe your expense in a few words').max(500),
  groupId: objectIdSchema,
});

export const aiSuggestCategorySchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().default(''),
});

export const aiInsightsSchema = z.object({
  range: z.enum(['1m', '3m', '6m', '12m', 'all']).optional().default('6m'),
  groupId: objectIdSchema.optional(),
});
