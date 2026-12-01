import { z } from "zod";
import {
  ARTICLE_STATUSES,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  USER_ROLES,
} from "@/types/domain";

// ==============================================================================
// 1. Auth Validation Schemas
// ==============================================================================
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Bitte geben Sie Ihre E-Mail-Adresse ein.")
    .email("Bitte geben Sie eine gültige geschäftliche E-Mail-Adresse ein."),
  password: z
    .string()
    .min(6, "Das Passwort muss mindestens 6 Zeichen lang sein."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Bitte geben Sie Ihren vollständigen Namen ein.")
    .max(100, "Der Name darf maximal 100 Zeichen lang sein."),
  email: z
    .string()
    .trim()
    .email("Bitte geben Sie eine gültige E-Mail-Adresse ein."),
  department: z
    .string()
    .trim()
    .min(2, "Bitte geben Sie Ihre Abteilung an.")
    .max(80, "Abteilungsname zu lang."),
  password: z
    .string()
    .min(8, "Das Passwort muss mindestens 8 Zeichen umfassen."),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Bitte geben Sie eine gültige E-Mail-Adresse ein."),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Das neue Passwort muss mindestens 8 Zeichen lang sein."),
});

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

// ==============================================================================
// 2. Ticket Validation Schemas
// ==============================================================================
export const createTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Der Betreff muss mindestens 5 Zeichen enthalten.")
    .max(160, "Der Betreff darf maximal 160 Zeichen lang sein."),
  description: z
    .string()
    .trim()
    .min(15, "Bitte beschreiben Sie das Problem ausführlicher (mind. 15 Zeichen).")
    .max(5000, "Die Beschreibung darf maximal 5000 Zeichen umfassen."),
  category: z.enum(TICKET_CATEGORIES),
  priority: z.enum(TICKET_PRIORITIES),
  affected_device: z
    .string()
    .trim()
    .max(120, "Gerätebezeichnung darf maximal 120 Zeichen lang sein.")
    .optional()
    .nullable(),
  requester_id: z.string().uuid().optional(),
  assigned_agent_id: z.string().uuid().optional().nullable(),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;

export const updateTicketSchema = z.object({
  title: z.string().trim().min(5).max(160).optional(),
  description: z.string().trim().min(15).max(5000).optional(),
  category: z.enum(TICKET_CATEGORIES).optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
  status: z.enum(TICKET_STATUSES).optional(),
  assigned_agent_id: z.string().uuid().nullable().optional(),
  affected_device: z.string().trim().max(120).nullable().optional(),
});

export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, "Bitte geben Sie eine Nachricht ein.")
    .max(4000, "Die Nachricht darf maximal 4000 Zeichen lang sein."),
  is_internal: z.boolean().default(false),
  is_ai_assisted: z.boolean().default(false),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

// ==============================================================================
// 3. Knowledge Base Validation Schemas
// ==============================================================================
export const knowledgeArticleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Der Titel muss mindestens 5 Zeichen enthalten.")
    .max(180, "Der Titel darf maximal 180 Zeichen lang sein."),
  excerpt: z
    .string()
    .trim()
    .min(10, "Bitte geben Sie eine kurze Zusammenfassung ein (mind. 10 Zeichen).")
    .max(350, "Die Zusammenfassung darf maximal 350 Zeichen lang sein."),
  content: z
    .string()
    .trim()
    .min(30, "Der Artikelinhalt muss mindestens 30 Zeichen umfassen.")
    .max(15000, "Der Artikelinhalt ist zu lang."),
  category: z.enum(TICKET_CATEGORIES),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  status: z.enum(ARTICLE_STATUSES).default("Published"),
});

export type KnowledgeArticleInput = z.infer<typeof knowledgeArticleSchema>;

// ==============================================================================
// 4. User Management & Settings Schemas
// ==============================================================================
export const updateUserRoleSchema = z.object({
  userId: z.string().uuid("Ungültige Benutzer-ID."),
  role: z.enum(USER_ROLES).optional(),
  is_active: z.boolean().optional(),
  department: z.string().trim().min(2).max(80).optional(),
  job_title: z.string().trim().min(2).max(80).optional(),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, "Name zu kurz.").max(100),
  department: z.string().trim().min(2, "Abteilung zu kurz.").max(80),
  job_title: z.string().trim().min(2, "Position zu kurz.").max(80),
  phone: z.string().trim().max(40).nullable().optional(),
  location: z.string().trim().max(80).nullable().optional(),
});

// ==============================================================================
// 5. AI Service Request & Response Validation Schemas
// ==============================================================================
export const aiActionRequestSchema = z.object({
  actionType: z.enum([
    "analyze",
    "summarize",
    "classify",
    "troubleshoot",
    "draft_reply",
    "escalation",
    "workspace_query",
  ]),
  ticketId: z.string().uuid().optional(),
  customQuery: z.string().trim().min(5).max(3000).optional(),
  ticketContext: z
    .object({
      ticket_number: z.string().optional(),
      title: z.string(),
      description: z.string(),
      category: z.string().optional(),
      priority: z.string().optional(),
      status: z.string().optional(),
      requester_name: z.string().optional(),
      affected_device: z.string().nullable().optional(),
    })
    .optional(),
});

export type AIActionRequestInput = z.infer<typeof aiActionRequestSchema>;

export const aiStructuredOutputSchema = z.object({
  problemSummary: z.string(),
  suggestedCategory: z.enum(TICKET_CATEGORIES),
  suggestedPriority: z.enum(TICKET_PRIORITIES),
  classificationConfidence: z.number().min(0).max(1),
  rootCauses: z.array(z.string()).min(1),
  missingInformation: z.array(z.string()),
  troubleshootingSteps: z
    .array(
      z.object({
        stepNumber: z.number().int().min(1),
        title: z.string(),
        instruction: z.string(),
        technicalCommandOrPath: z.string().nullable(),
        riskLevel: z.enum([
          "Niedrig",
          "Mittel",
          "Hoch — Manuelle Freigabe erforderlich",
        ]),
        requiresVerification: z.boolean(),
        verificationNote: z.string().nullable(),
      })
    )
    .min(1),
  draftReplyGerman: z.string(),
  escalationRecommendation: z.object({
    shouldEscalate: z.boolean(),
    targetTeam: z.string(),
    urgencyReason: z.string(),
    handoverChecklist: z.array(z.string()),
  }),
  safetyNotice: z.string().nullable(),
});
