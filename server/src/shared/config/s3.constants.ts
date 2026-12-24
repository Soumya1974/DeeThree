export const S3_BUCKET = process.env.AWS_S3_BUCKET_NAME!;

export const S3_AVATAR_PREFIX = "users";

export const AVATAR_MAX_SIZE = 5 * 1024 * 1024;

export const ALLOWED_AVATAR_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
] as const;