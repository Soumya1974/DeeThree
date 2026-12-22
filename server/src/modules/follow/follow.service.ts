import {
    followUser,
    getFollowersList,
    getFollowingList,
    unfollowUser
} from "./follow.repository";
import type { FollowListResponse } from "./follow.types";

export const handleFollowUser = async (
    followerId: string,
    followingId: string
): Promise<{ followed: boolean; message: string }> => {
    const followed = await followUser(followerId, followingId);

    return {
        followed,
        message: followed
            ? "User followed successfully"
            : "Already following this user"
    };
};

export const handleUnfollowUser = async (
    followerId: string,
    followingId: string
): Promise<{ unfollowed: boolean; message: string }> => {
    const unfollowed = await unfollowUser(followerId, followingId);

    return {
        unfollowed,
        message: unfollowed
            ? "User unfollowed successfully"
            : "You are not following this user"
    };
};

export const handleGetFollowers = async (
    userId: string,
    page: number,
    limit: number
): Promise<FollowListResponse> => {
    const offset = (page - 1) * limit;
    const { items, hasMore } = await getFollowersList(userId, limit, offset);

    return {
        items,
        page,
        limit,
        hasMore
    };
};

export const handleGetFollowing = async (
    userId: string,
    page: number,
    limit: number
): Promise<FollowListResponse> => {
    const offset = (page - 1) * limit;
    const { items, hasMore } = await getFollowingList(userId, limit, offset);

    return {
        items,
        page,
        limit,
        hasMore
    };
};
