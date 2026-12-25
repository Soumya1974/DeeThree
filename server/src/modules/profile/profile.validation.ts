import { z } from "zod";

const usernameField = z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(
        /^[a-zA-Z0-9_]{3,30}$/,
        "Username must be 3-30 characters and contain only letters, numbers, and underscores"
    );

export const checkUsernameSchema = z.object({
    params: z.object({
        username: usernameField
    })
});

const websiteLinkSchema = z.object({
    name: z.string().trim().min(1).max(50),
    url: z
        .string()
        .trim()
        .url()
        .regex(/^https?:\/\//i, "URL must start with http:// or https://")
});

export const updateProfileSchema = z.object({
    body: z
        .object({
            username: usernameField.optional(),
            bio: z.string().trim().max(300).nullable().optional(),
            website_url: z
                .array(websiteLinkSchema)
                .max(3, "You can add up to 3 links")
                .optional()
        })
        .refine(
            (data) =>
                data.username !== undefined ||
                data.bio !== undefined ||
                data.website_url !== undefined,
            {
                message:
                    "At least one field (username, bio, or website_url) must be provided"
            }
        )
});

export const avatarUploadSchema = z.object({
    body: z
        .object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
            size: z.number().int().positive().max(5 * 1024 * 1024)
        })
        .strict()
});

export const confirmAvatarUploadSchema = z.object({
    body: z
        .object({
            key: z.string().trim().min(1)
        })
        .strict()
});

export const bannerUploadSchema = z.object({
    body: z
        .object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
            size: z.number().int().positive().max(5 * 1024 * 1024)
        })
        .strict()
});

export const confirmBannerUploadSchema = z.object({
    body: z
        .object({
            key: z.string().trim().min(1)
        })
        .strict()
});

export type UpdateProfileBody = z.infer<typeof updateProfileSchema>["body"];
export type ConfirmAvatarUploadBody = z.infer<typeof confirmAvatarUploadSchema>["body"];
export type ConfirmBannerUploadBody = z.infer<typeof confirmBannerUploadSchema>["body"];
