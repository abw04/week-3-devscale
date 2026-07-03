import z from "zod"

export const ResearchRequestSchema = z.object({
    university: z.string().min(1),
    major: z.string().min(1),
    career: z.string().min(1),
    additionalInfo: z.string().optional()
})