import { pool } from "../../shared/db/pool";
import { Profile } from "./profile.types";

export const findProfileByUserId = async (
    userId: string
): Promise<Profile | null> => {
    const result = await pool.query<Profile>(
        `SELECT user_id, username, avatar_key, banner_key, bio, follower_count, following_count, website_url, created_at, updated_at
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
        user_id, username, avatar_key, banner_key, bio, website_url, follower_count, following_count, created_at, updated_at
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

export const updateUserProfile = async (
    user_id: string,
    username?: string,
    bio?: string,
    website_url?: []
): Promise<void> => {
    // if(username !== undefined && bio !== undefined && website_url !== undefined )
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        await client.query(
            `UPDATE profiles
            SET 
                username = $1,
                bio = $2,
            WHERE user_id = $3`,
            [username, bio, user_id]
        )

        await client.query(
            `UPDATE profiles
    SET links = links || $1::jsonb
    WHERE user_id = $2
        AND jsonb_array_length(links) < 3`,
            [JSON.stringify(website_url), user_id]
        )

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}