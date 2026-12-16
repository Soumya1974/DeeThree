import { z } from "zod";

export const registerSchema = z.object({
    body: z.object({
        name: z.string().trim().min(3).max(100),

        email: z.string().trim().toLowerCase().email().max(255),

        password: z.string().min(8).max(72)
    })
});

export const loginSchema = z.object({
    body: z.object({
        email: z.string().trim().toLowerCase().email().max(255),

        password: z.string().min(8).max(72)
    })
});

export type RegisterInput = z.infer<typeof registerSchema>["body"];
export type LoginInput = z.infer<typeof loginSchema>["body"];
