import { z } from "zod";

/** Decimal aggregate form budget, not a provider delivery guarantee. */
export const PROJECT_ATTACHMENT_LIMIT_BYTES = 25_000_000;
export const attachmentTotalBytes = (files: ReadonlyArray<{ size: number }>) => files.reduce((total, file) => total + file.size, 0);
export const attachmentsWithinFormLimit = (files: ReadonlyArray<{ size: number }>) => attachmentTotalBytes(files) <= PROJECT_ATTACHMENT_LIMIT_BYTES;

const contactFields = z.object({
  company: z.string().trim().min(1, "Bitte geben Sie Ihre Firma an."),
  contactName: z.string().trim().min(1, "Bitte geben Sie einen Ansprechpartner an."),
  email: z.string().trim().min(1, "Bitte geben Sie Ihre E-Mail-Adresse an.")
    .email("Bitte geben Sie eine gültige E-Mail-Adresse an."),
  phone: z.string().optional(),
  callback: z.boolean().optional(),
});

const requireCallbackPhone = (values: { callback?: boolean; phone?: string }, ctx: z.RefinementCtx) => {
  if (values.callback && !values.phone?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["phone"], message: "Bitte geben Sie für den gewünschten Rückruf Ihre Telefonnummer an." });
};
export const projectContactSchema = contactFields.superRefine(requireCallbackPhone);

const projectRoomSchema = z.object({
  roomType: z.enum(["boardroom", "konferenz", "schulung", "huddle", "hybrid", "other"], {
    errorMap: () => ({ message: "Bitte wählen Sie einen Raumtyp aus." }),
  }),
});
const projectConsentSchema = z.object({
  dsgvo: z.literal(true, { errorMap: () => ({ message: "Bitte stimmen Sie der Verarbeitung Ihrer Daten zu." }) }),
});

export const projectRequestSchema = contactFields.merge(projectRoomSchema).merge(projectConsentSchema).superRefine(requireCallbackPhone);
export type ProjectValidationField = "company" | "contactName" | "email" | "phone" | "roomType" | "dsgvo";
export type ProjectValidationErrors = Partial<Record<ProjectValidationField, string>>;
export const projectFieldSteps: Record<ProjectValidationField, number> = {
  company: 1, contactName: 1, email: 1, phone: 1, roomType: 2, dsgvo: 5,
};

export function validateProjectRequest(values: unknown, step?: number): ProjectValidationErrors {
  const schema = step === 1 ? projectContactSchema : step === 2 ? projectRoomSchema
    : step === 5 ? projectConsentSchema : step === undefined ? projectRequestSchema : null;
  if (!schema) return {};
  const result = schema.safeParse(values);
  if (result.success) return {};
  const errors: ProjectValidationErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as ProjectValidationField;
    if (!errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** The existing email function confirms acceptance with an explicit success flag. */
export function projectResponseAccepted(data: unknown): boolean {
  return typeof data === "object" && data !== null && "success" in data && data.success === true;
}