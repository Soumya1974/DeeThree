import { pool } from "../../shared/db/pool";
import { AppError } from "../../shared/errors/AppError";
import type { FollowUserSummary } from "./follow.types";

export const followUser = async (
    followerId: string,
    followingId: string
): Promise<boolean> => {
    if (followerId === followingId) {
        throw new AppError(400, "You cannot follow yourself");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query(
            `INSERT INTO follows (follower_id, following_id)
             VALUES ($1, $2)
             ON CONFLICT (follower_id, following_id)
             DO NOTHING
             RETURNING follower_id`,
            [followerId, followingId]
        );

        // Already following
        if (result.rowCount === 0) {
            await client.query("COMMIT");
            return false;
        }

        const followingUpdate = await client.query(
            `UPDATE profiles
             SET total_following = total_following + 1
             WHERE user_id = $1`,
            [followerId]
        );

        const followersUpdate = await client.query(
            `UPDATE profiles
             SET total_followers = total_followers + 1
             WHERE user_id = $1`,
            [followingId]
        );

        if (
            followingUpdate.rowCount !== 1 ||
            followersUpdate.rowCount !== 1
        ) {
            throw new AppError(404, "Profile not found");
        }

        await client.query("COMMIT");
        return true;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const unfollowUser = async (
    followerId: string,
    followingId: string
): Promise<boolean> => {
    if (followerId === followingId) {
        throw new AppError(400, "You cannot unfollow yourself");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query(
            `DELETE FROM follows
             WHERE follower_id = $1
               AND following_id = $2
             RETURNING follower_id`,
            [followerId, followingId]
        );

        // Relationship didn't exist
        if (result.rowCount === 0) {
            await client.query("COMMIT");
            return false;
        }

        const followingUpdate = await client.query(
            `UPDATE profiles
             SET total_following = GREATEST(total_following - 1, 0)
             WHERE user_id = $1`,
            [followerId]
        );

        const followersUpdate = await client.query(
            `UPDATE profiles
             SET total_followers = GREATEST(total_followers - 1, 0)
             WHERE user_id = $1`,
            [followingId]
        );

        if (
            followingUpdate.rowCount !== 1 ||
            followersUpdate.rowCount !== 1
        ) {
            throw new AppError(404, "Profile not found");
        }

        await client.query("COMMIT");
        return true;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const getFollowersList = async (
    userId: string,
    limit: number,
    offset: number
): Promise<{ items: FollowUserSummary[]; total: number }> => {
    const [itemsResult, countResult] = await Promise.all([
        pool.query<FollowUserSummary>(
            `SELECT p.user_id, p.username, p.avatar_key, f.created_at AS followed_at
             FROM follows f
             INNER JOIN profiles p ON p.user_id = f.follower_id
             WHERE f.following_id = $1
             ORDER BY f.created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        ),
        
        pool.query<{ total: number }>(
            `SELECT COUNT(*)::int AS total
             FROM follows
             WHERE following_id = $1`,
            [userId]
        )
    ]);

    return {
        items: itemsResult.rows,
        total: countResult.rows[0]?.total ?? 0
    };
};

export const getFollowingList = async (
    userId: string,
    limit: number,
    offset: number
): Promise<{ items: FollowUserSummary[]; total: number }> => {
    const [itemsResult, countResult] = await Promise.all([
        pool.query<FollowUserSummary>(
            `SELECT p.user_id, p.username, p.avatar_key, f.created_at AS followed_at
             FROM follows f
             INNER JOIN profiles p ON p.user_id = f.following_id
             WHERE f.follower_id = $1
             ORDER BY f.created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        ),
        pool.query<{ total: number }>(
            `SELECT COUNT(*)::int AS total
             FROM follows
             WHERE follower_id = $1`,
            [userId]
        )
    ]);

    return {
        items: itemsResult.rows,
        total: countResult.rows[0]?.total ?? 0
    };
};
