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

        // Lock both profile rows in deterministic order to prevent deadlocks
        const lockResult = await client.query(
            `SELECT user_id
             FROM profiles
             WHERE user_id IN ($1, $2)
             ORDER BY user_id
             FOR UPDATE`,
            [followerId, followingId]
        );

        if (lockResult.rowCount !== 2) {
            throw new AppError(404, "Profile not found");
        }

        await client.query(
            `UPDATE profiles
             SET
                 following_count = CASE
                     WHEN user_id = $1 THEN following_count + 1
                     ELSE following_count
                 END,
                 follower_count = CASE
                     WHEN user_id = $2 THEN follower_count + 1
                     ELSE follower_count
                 END,
                 updated_at = NOW()
             WHERE user_id IN ($1, $2)`,
            [followerId, followingId]
        );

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

        // Lock both profile rows in deterministic order to prevent deadlocks
        const lockResult = await client.query(
            `SELECT user_id
             FROM profiles
             WHERE user_id IN ($1, $2)
             ORDER BY user_id
             FOR UPDATE`,
            [followerId, followingId]
        );

        if (lockResult.rowCount !== 2) {
            throw new AppError(404, "Profile not found");
        }

        await client.query(
            `UPDATE profiles
             SET
                 following_count = CASE
                     WHEN user_id = $1 THEN GREATEST(following_count - 1, 0)
                     ELSE following_count
                 END,
                 follower_count = CASE
                     WHEN user_id = $2 THEN GREATEST(follower_count - 1, 0)
                     ELSE follower_count
                 END,
                 updated_at = NOW()
             WHERE user_id IN ($1, $2)`,
            [followerId, followingId]
        );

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
): Promise<{ items: FollowUserSummary[]; hasMore: boolean }> => {
    const result = await pool.query<FollowUserSummary>(
        `SELECT p.user_id, p.username, p.avatar_key, f.created_at AS followed_at
         FROM follows f
         INNER JOIN profiles p ON p.user_id = f.follower_id
         WHERE f.following_id = $1
         ORDER BY f.created_at DESC
         LIMIT $2 OFFSET $3`,
        [userId, limit + 1, offset]
    );

    const hasMore = result.rows.length > limit;

    return {
        items: hasMore ? result.rows.slice(0, limit) : result.rows,
        hasMore
    };
};

export const getFollowingList = async (
    userId: string,
    limit: number,
    offset: number
): Promise<{ items: FollowUserSummary[]; hasMore: boolean }> => {
    const result = await pool.query<FollowUserSummary>(
        `SELECT p.user_id, p.username, p.avatar_key, f.created_at AS followed_at
         FROM follows f
         INNER JOIN profiles p ON p.user_id = f.following_id
         WHERE f.follower_id = $1
         ORDER BY f.created_at DESC
         LIMIT $2 OFFSET $3`,
        [userId, limit + 1, offset]
    );

    const hasMore = result.rows.length > limit;

    return {
        items: hasMore ? result.rows.slice(0, limit) : result.rows,
        hasMore
    };
};
