import {
    PutObjectCommand,
    HeadObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../../shared/config/s3";
import { S3_BUCKET } from "../../shared/config/s3.constants";
import { AppError } from "../../shared/errors/AppError";

const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MAX_BLEND_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
const ALLOWED_BLEND_TYPES = ["application/octet-stream"];

export const generateUploadUrl = async (
    key: string,
    contentType: string,
    contentLength?: number
): Promise<string> => {
    const command = new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        ContentType: contentType,
        ...(contentLength !== undefined ? { ContentLength: contentLength } : {})
    });

    return getSignedUrl(s3Client, command, {
        expiresIn: 300,
    });
};

export const getObjectMetadata = async (key: string) => {
    const command = new HeadObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
    });

    return s3Client.send(command);
};

export const deleteS3Object = async (key: string): Promise<void> => {
    const command = new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
    });

    await s3Client.send(command);
};

export const getS3Object = async (key: string) => {
    const command = new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
    });

    return s3Client.send(command);
};

const verifyProfileImageObject = async (
    key: string,
    userId: string,
    folder: "avatars" | "banners",
    label: "Avatar" | "Banner"
): Promise<void> => {
    if (!key.startsWith(`users/${userId}/${folder}/`)) {
        throw new AppError(403, `Invalid ${label.toLowerCase()} upload key`);
    }

    let metadata;
    try {
        metadata = await getObjectMetadata(key);
    } catch (error: unknown) {
        const statusCode =
            typeof error === "object" &&
                error !== null &&
                "$metadata" in error
                ? (error as { $metadata?: { httpStatusCode?: number } })
                    .$metadata?.httpStatusCode
                : undefined;
        const errorName = error instanceof Error ? error.name : undefined;

        if (statusCode === 404 || errorName === "NotFound") {
            throw new AppError(
                400,
                `Uploaded ${label.toLowerCase()} file not found in storage`
            );
        }

        throw error;
    }

    if (!metadata.ContentLength || metadata.ContentLength > MAX_PROFILE_IMAGE_BYTES) {
        throw new AppError(400, `${label} file exceeds the maximum size`);
    }

    if (!metadata.ContentType || !ALLOWED_IMAGE_TYPES.includes(metadata.ContentType)) {
        throw new AppError(400, `Unsupported ${label.toLowerCase()} file type`);
    }
};

export const verifyAvatarObject = async (
    key: string,
    userId: string
): Promise<void> => {
    return verifyProfileImageObject(key, userId, "avatars", "Avatar");
};

export const verifyBannerObject = async (
    key: string,
    userId: string
): Promise<void> => {
    return verifyProfileImageObject(key, userId, "banners", "Banner");
};

const verifyAnimationUploadObject = async (
    animationId: string,
    userId: string
): Promise<void> => {

    const key = `users/${userId}/animations/${animationId}/source.blend`;

    let metadata;

    try {
        metadata = await getObjectMetadata(key);
    } catch (error: unknown) {
        const statusCode =
            typeof error === "object" &&
                error !== null &&
                "$metadata" in error
                ? (error as { $metadata?: { httpStatusCode?: number } })
                    .$metadata?.httpStatusCode
                : undefined;

        const errorName = error instanceof Error ? error.name : undefined;

        if (statusCode === 404 || errorName === "NotFound") {
            throw new AppError(400, "Uploaded animation file not found in storage");
        }

        throw error;
    }

    if (
        metadata.ContentLength == null ||
        metadata.ContentLength <= 0 ||
        metadata.ContentLength > MAX_BLEND_FILE_SIZE
    ) {
        throw new AppError(400, "Animation file must not exceed 50 MB");
    }

    if (
        !metadata.ContentType ||
        !ALLOWED_BLEND_TYPES.includes(metadata.ContentType)
    ) {
        throw new AppError(400, "Unsupported animation file type");
    }
};

export const verifyAnimationObject = async (
    animationId: string,
    userId: string
): Promise<void> => {
    return verifyAnimationUploadObject(animationId, userId);
};
