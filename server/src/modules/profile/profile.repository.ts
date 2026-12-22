import { pool } from "../../shared/db/pool";
import { Profile } from "./profile.types";

export const findProfileByUserId = async (
    userId: string
): Promise<Profile | null> => {
    const result = await pool.query<Profile>(
        `SELECT user_id, username, avatar_key, banner_key, bio, total_followers, total_following, website_url, created_at, updated_at
     FROM profiles
     WHERE user_id = $1`,
        [userId]
    );

    return result.rows[0] ?? null;
};

export const findProfileByUsername = async (
    username: string
): Promise<Profile | null> => {
    const result = await pool.query<Profile>(
        `SELECT 
        user_id, username, avatar_key, banner_key, bio, website_url, total_followers, total_following created_at, updated_at
     FROM profiles
     WHERE LOWER(username) = LOWER($1)`,
        [username]
    );

    return result.rows[0] ?? null;
};

export const isUsernameAvailable = async (
    username: string,
    userId: string
): Promise<boolean> => {
    const result = await pool.query(
        `SELECT NOT EXISTS (
        SELECT 1
        FROM profiles
        WHERE LOWER(username) = LOWER($1)
        AND user_id != $2
    ) AS available`,
        [username, userId]
    );

    return result.rows[0].available;
};