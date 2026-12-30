import { z } from "zod";

const MAX_BLEND_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

const blendFileUploadBodySchema = z
    .object({
        filename: z.string().trim().min(1).max(255)
            .regex(/\.blend$/i, "Only .blend files are allowed"),

        contentType: z.literal("application/octet-stream"),

        size: z.number().int().positive().max(MAX_BLEND_FILE_SIZE)
    })
    .strict();

export const animationUploadSchema = z.object({
    body: blendFileUploadBodySchema
});

export const confirmAnimationUploadSchema = z.object({
    body: z
        .object({
            animationId: z.string().uuid()
        })
        .strict()
});

export type ConfirmAnimationUploadBody = z.infer<typeof confirmAnimationUploadSchema>["body"];