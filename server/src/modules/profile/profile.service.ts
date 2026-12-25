import { AppError } from "../../shared/errors/AppError";
import { randomUUID } from "node:crypto";
import {
    findAvatarKeyByUserId,
    findBannerKeyByUserId,
    findProfileByUserId,
    findProfileByUsername,
    isUsernameAvailable,
    removeAvatarKeyByUserId,
    removeBannerKeyByUserId,
    updateAvatarKeyByUserId,
    updateBannerKeyByUserId,
    updateUserProfile
} from "./profile.repository";
import type { ConfirmAvatarUploadInput, ConfirmBannerUploadInput, Profile, UpdateProfileInput, UploadAvatarInput } from "./profile.types";
import { deleteS3Object, generateUploadUrl, verifyAvatarObject, verifyBannerObject } from "../../utils/s3/s3.utils";

export const handleGetMyProfile = async (userId: string): Promise<Profile> => {
    const profile = await findProfileByUserId(userId);

    if (!profile) {
        throw new AppError(404, "Profile not found");
    }

    return profile;
};

export const handleGetProfileByUsername = async (
    username: string
): Promise<Profile> => {
    const profile = await findProfileByUsername(username);

    if (!profile) {
        throw new AppError(404, "Profile not found");
    }

    return profile;
};

export const handleUpdateProfile = async (
    userId: string,
    input: UpdateProfileInput
): Promise<Profile> => {
    if (input.username !== undefined) {
        const available = await isUsernameAvailable(input.username, userId);
        if (!available) {
            throw new AppError(409, "Username is already taken");
        }
    }

    const updatedProfile = await updateUserProfile(userId, input);

    if (!updatedProfile) {
        throw new AppError(404, "Profile not found");
    }

    return updatedProfile;
};

export const handleUploadAvatarUrl = async (
    userId: string,
    input: UploadAvatarInput
): Promise<{ uploadUrl: string, key: string }> => {

    const extension = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
    }[input.contentType];

    const key = `users/${userId}/avatars/${randomUUID()}.${extension}`;

    const uploadUrl = await generateUploadUrl(
        key,
        input.contentType,
        input.size
    );

    return {
        uploadUrl,
        key,
    };
}

export const handleDeleteAvatar = async (
    userId: string,
): Promise<void> => {
    const key = await findAvatarKeyByUserId(userId);

    if (!key) {
        throw new AppError(404, "Profile avatar not found");
    }

    await removeAvatarKeyByUserId(userId);
    await deleteS3Object(key);
}

export const handleConfirmAvatarUpload = async (
    userId: string,
    input: ConfirmAvatarUploadInput
): Promise<void> => {
    await verifyAvatarObject(input.key, userId);

    const oldKey = await findAvatarKeyByUserId(userId);

    await updateAvatarKeyByUserId(userId, input.key);

    if (oldKey && oldKey !== input.key) {
        try {
            await deleteS3Object(oldKey);
        } catch (error) {
            console.warn("Failed to delete old avatar from S3:", oldKey, error);
        }
    }
};

export const handleUploadBannerUrl = async (
    userId: string,
    input: UploadAvatarInput
): Promise<{ uploadUrl: string, key: string }> => {

    const extension = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
    }[input.contentType];

    const key = `users/${userId}/banner/${randomUUID()}.${extension}`;

    const uploadUrl = await generateUploadUrl(
        key,
        input.contentType,
        input.size
    );

    return {
        uploadUrl,
        key,
    };
}

export const handleDeleteBanner = async (
    userId: string,
): Promise<void> => {
    const key = await findBannerKeyByUserId(userId);

    if (!key) {
        throw new AppError(404, "Profile avatar not found");
    }

    await removeBannerKeyByUserId(userId);
    await deleteS3Object(key);
}

export const handleConfirmBannerUpload = async (
    userId: string,
    input: ConfirmBannerUploadInput
): Promise<void> => {
    await verifyBannerObject(input.key, userId);

    const oldKey = await findBannerKeyByUserId(userId);

    await updateBannerKeyByUserId(userId, input.key);

    if (oldKey && oldKey !== input.key) {
        try {
            await deleteS3Object(oldKey);
        } catch (error) {
            console.warn("Failed to delete old avatar from S3:", oldKey, error);
        }
    }
};