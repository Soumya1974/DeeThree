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

export const verifyAvatarObject = async (
    key: string,
    userId: string
): Promise<void> => {
    if (!key.startsWith(`users/${userId}/avatars/`)) {
        throw new AppError(403, "Invalid avatar upload key");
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
        const errorName =
            error instanceof Error ? error.name : undefined;

        if (statusCode === 404 || errorName === "NotFound") {
            throw new AppError(400, "Uploaded avatar file not found in storage");
        }

        throw error;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!metadata.ContentLength || metadata.ContentLength > 5 * 1024 * 1024) {
        throw new AppError(400, "Avatar file exceeds the maximum size");
    }

    if (!metadata.ContentType || !allowedTypes.includes(metadata.ContentType)) {
        throw new AppError(400, "Unsupported avatar file type");
    }
};

export const verifyBannerObject = async (
    key: string,
    userId: string
): Promise<void> => {

    if (!key.startsWith(`users/${userId}/banners`)) {
        throw new AppError(403, "Invalid avatar upload key");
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
        const errorName =
            error instanceof Error ? error.name : undefined;

        if (statusCode === 404 || errorName === "NotFound") {
            throw new AppError(400, "Uploaded avatar file not found in storage");
        }

        throw error;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!metadata.ContentLength || metadata.ContentLength > 5 * 1024 * 1024) {
        throw new AppError(400, "Banner file exceeds the maximum size");
    }

    if (!metadata.ContentType || !allowedTypes.includes(metadata.ContentType)) {
        throw new AppError(400, "Unsupported banner file type");
    }
};