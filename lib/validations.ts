/**
 * Validation schemas using Zod
 * Centralized validation for all API endpoints
 */

import { z } from 'zod'

// Email validation
export const emailSchema = z.string().email('Email invalide').min(1, 'Email requis')

// Password validation (min 8 chars)
export const passwordSchema = z
  .string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .max(100, 'Le mot de passe est trop long')

// Login schema
export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

// Chat request schema
// SECURITY: studentId is injected server-side from JWT, not from client
export const chatRequestSchema = z.object({
  studentId: z.number().int().positive('ID étudiant invalide'), // Injected server-side from JWT
  question: z
    .string()
    .min(1, 'Question requise')
    .max(2000, 'La question est trop longue (max 2000 caractères)')
    .trim(),
  userType: z.enum(['student', 'teacher', 'staff']).optional(),
})

// Attestation request schema
export const attestationRequestSchema = z.object({
  studentId: z.number().int().positive('ID étudiant invalide'),
})

// Attestation ID schema
export const attestationIdSchema = z
  .string()
  .regex(/^\d+$/, 'ID d\'attestation invalide')
  .transform((val) => parseInt(val, 10))
  .pipe(z.number().int().positive())

// Student ID schema
export const studentIdSchema = z
  .string()
  .regex(/^\d+$/, 'ID étudiant invalide')
  .transform((val) => parseInt(val, 10))
  .pipe(z.number().int().positive())

// Type exports
export type LoginInput = z.infer<typeof loginSchema>
export type ChatRequestInput = z.infer<typeof chatRequestSchema>
export type AttestationRequestInput = z.infer<typeof attestationRequestSchema>

