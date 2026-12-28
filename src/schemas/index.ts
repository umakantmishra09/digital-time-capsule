import { z } from 'zod';
import { MEMORY_CATEGORIES } from '@/lib/constants';

export const authSignInSchema = z.object({
  email: z.string().trim().min(1, 'Please enter your email').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const authSignUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Please share your name').max(80),
  email: z.string().trim().min(1, 'Please enter your email').email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters for a secure password'),
});

export const createCapsuleSchema = z.object({
  ownerName: z.string().trim().min(1, 'Your name is required').max(80),
  title: z.string().trim().min(2, 'Give your capsule a title').max(120),
  themePreset: z.enum(['midnight_gold', 'warm_ivory', 'autumn_amber', 'twilight_rose']),
  invitationMessage: z
    .string()
    .trim()
    .min(10, 'Write a brief invitation message for the people you invite')
    .max(1200, 'Keep your invitation under 1,200 characters'),
});

export const contributorIdentitySchema = z.object({
  realName: z.string().trim().min(1, 'Please share your real name').max(80),
  displayMode: z.enum(['real', 'anonymous']),
  email: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v),
      'Enter a valid email or leave blank'
    ),
  relationshipNote: z.string().trim().max(80).optional(),
});

export const memoryEditorSchema = z.object({
  title: z.string().trim().max(120).optional(),
  category: z.enum(MEMORY_CATEGORIES as [string, ...string[]]),
  body: z.string().max(8000).optional(),
  punchline: z.string().max(600).optional(),
  promiseDate: z.string().max(60).optional(),
  memoryDate: z.string().optional(),
  promptUsed: z.string().optional(),
});
