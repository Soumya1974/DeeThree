import { z } from "zod";

export const checkUsernameSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/),
});

const websiteLinkSchema = z.object({
  name: z.string().trim().min(1).max(50),
  url: z
    .string()
    .url()
    .regex(/^https?:\/\//i, "URL must start with http:// or https://"),
});

export const updateProfileSchema = z.object({
  username: z.string().trim().min(3).max(30).optional(),
  bio: z.string().max(500).nullable().optional(),
  website_url: z
    .array(websiteLinkSchema)
    .max(3, "You can add up to 3 links")
    .nullable()
    .optional(),
});