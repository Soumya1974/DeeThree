import { randomUUID } from "node:crypto";
import { ConfirmAnimationUploadInput, UploadAnimationInput } from "./animation.types";
import { generateUploadUrl, verifyAnimationObject, verifyAvatarObject } from "../../utils/s3/s3.utils";
import { insertAnimationDetails } from "./animation.repository";

const UPLOAD_SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes

export const handleUploadAnimationUrl = async (
    userId: string,
    input: UploadAnimationInput
): Promise<{ uploadUrl: string; animationId: string; expiresAt: Date }> => {
    const animationId = randomUUID();
    const key = `users/${userId}/animations/${animationId}/source.blend`;
    const uploadExpiresAt = new Date(Date.now() + UPLOAD_SESSION_TTL_MS);

    await insertAnimationDetails(
        animationId,
        userId,
        key,
        input.size,
        uploadExpiresAt
    );

    const uploadUrl = await generateUploadUrl(
        key,
        input.contentType,
        input.size
    );

    return {
        uploadUrl,
        animationId,
        expiresAt: uploadExpiresAt
    };
};

export const handleConfirmAnimationUpload = async (
    userId: string,
    animationId: string
): Promise<void> => {

    await verifyAnimationObject(animationId, userId);

};