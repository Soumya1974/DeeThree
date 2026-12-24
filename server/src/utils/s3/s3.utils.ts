import {
    PutObjectCommand,
    HeadObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../../shared/config/s3";
import { S3_BUCKET } from "../../shared/config/s3.constants";

export const generateUploadUrl = async (
    key: string,
    contentType: string
): Promise<string> => {
    const command = new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        ContentType: contentType,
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