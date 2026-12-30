import type { Request, Response } from "express";
import type { } from "../../middlewares/auth.middleware";
import { AppError } from "../../shared/errors/AppError";
import { handleConfirmAnimationUpload, handleUploadAnimationUrl } from "./animation.service";
import { ConfirmAnimationUploadBody } from "./animation.validation";

export const getAnimationUploadPresignedUrlController = async (
    req: Request,
    res: Response
) => {

    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    if (!req.body) {
        throw new AppError(400, "Upload Metadata required");
    }

    const url = await handleUploadAnimationUrl(
        req.user.id,
        req.body
    );

    res.status(200).json({
        success: true,
        data: url
    });
};

export const confirmAnimationUpload = async (
    req: Request<unknown, unknown, ConfirmAnimationUploadBody>,
    res: Response
) => {

    const animationId: string = req.body.animationId;

    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    await handleConfirmAnimationUpload(req.user.id, animationId);

    return res.status(202).json({
        success: true,
        message: "Your Upload is being processed. You can safely leave this page.",
        data: {
            animationId,
            status: "processing"
        }
    });
}