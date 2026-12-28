import type { Request, Response } from "express";
import type { } from "../../middlewares/auth.middleware";
import { AppError } from "../../shared/errors/AppError";
import {
    handleFollowUser,
    handleGetFollowers,
    handleGetFollowing,
    handleUnfollowUser
} from "./follow.service";
import type { FollowParamsInput } from "./follow.validation";

export const followUserController = async (
    req: Request<FollowParamsInput>,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    const data = await handleFollowUser(req.user.id, req.params.userId);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const unfollowUserController = async (
    req: Request<FollowParamsInput>,
    res: Response
) => {
    if (!req.user) {
        throw new AppError(401, "Authentication required");
    }

    const data = await handleUnfollowUser(req.user.id, req.params.userId);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const getFollowersController = async (
    req: Request<FollowParamsInput>,
    res: Response
) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const data = await handleGetFollowers(req.params.userId, page, limit);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const getFollowingController = async (
    req: Request<FollowParamsInput>,
    res: Response
) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const data = await handleGetFollowing(req.params.userId, page, limit);

    return res.status(200).json({
        success: true,
        ...data
    });
};
