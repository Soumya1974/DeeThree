import type { Request, Response } from "express";
import type { } from "../../middlewares/auth.middleware";
import { AppError } from "../../shared/errors/AppError";
import {
    handleConfirmAvatarUpload,
    handleDeleteAvatar,
    handleDeleteBanner,
    handleGetMyProfile,
    handleGetProfileByUsername,
    handleUpdateProfile,
    handleUploadAvatarUrl,
    handleUploadBannerUrl
} from "./profile.service";
import type { ConfirmAvatarUploadBody, ConfirmBannerUploadBody, UpdateProfileBody } from "./profile.validation";

export const getMyProfileController = async (req: Request, res: Response) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    const profile = await handleGetMyProfile(req.user.id);

    return res.status(200).json({
        success: true,
        profile
    });
};

export const getProfileByUsernameController = async (
    req: Request<{ username: string }>,
    res: Response
) => {
    const profile = await handleGetProfileByUsername(req.params.username);

    return res.status(200).json({
        success: true,
        profile
    });
};

export const updateProfileController = async (
    req: Request<unknown, unknown, UpdateProfileBody>,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    const profile = await handleUpdateProfile(req.user.id, req.body);

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        profile
    });
};

export const getAvatarUploadPresignedUrlController = async (
    req: Request,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    if (!req.body) {
        throw new AppError(400, "Upload Metadata required");
    }

    const url = await handleUploadAvatarUrl(req.user.id, req.body);

    return res.status(200).json({
        success: true,
        message: "Url generated successfully",
        url
    });
}

export const deleteAvatarContoller = async (
    req: Request,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    await handleDeleteAvatar(req.user.id);

    return res.status(200).json({
        success: true,
        message: "Avatar deleted successfully",
    });
}

export const confirmAvatarUpload = async (
    req: Request<unknown, unknown, ConfirmAvatarUploadBody>,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    await handleConfirmAvatarUpload(req.user.id, req.body);

    return res.status(200).json({
        success: true,
        message: "Avatar updated successfully"
    });
};

export const getBannerUploadPresignedUrlController = async (
    req: Request,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    if (!req.body) {
        throw new AppError(400, "Upload Metadata required");
    }

    const url = await handleUploadBannerUrl(req.user.id, req.body);

    return res.status(200).json({
        success: true,
        message: "Url generated successfully",
        url
    });
}

export const deleteBannerContoller = async (
    req: Request,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    await handleDeleteBanner(req.user.id);

    return res.status(200).json({
        success: true,
        message: "Banner deleted successfully",
    });
}

export const confirmBannerUpload = async (
    req: Request<unknown, unknown, ConfirmBannerUploadBody>,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    await handleConfirmAvatarUpload(req.user.id, req.body);

    return res.status(200).json({
        success: true,
        message: "Banner updated successfully"
    });
};