import type { Request, Response } from "express";
import type { } from "../../middlewares/auth.middleware";
import { AppError } from "../../shared/errors/AppError";
import { handleUploadAnimationUrl } from "./animation.service";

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