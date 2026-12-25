import { pool } from "../../shared/db/pool";
import type { Profile, UpdateProfileInput } from "./profile.types";

const PROFILE_COLUMNS =
    "user_id, username, avatar_key, banner_key, bio, website_url, follower_count, following_count, created_at, updated_at";

export const findProfileByUserId = async (
    userId: string
): Promise<Profile | null> => {
    const result = await pool.query<Profile>(
        `SELECT ${PROFILE_COLUMNS}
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
        `SELECT ${PROFILE_COLUMNS}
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
    const result = await pool.query<{ available: boolean }>(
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
    userId: string,
    updates: UpdateProfileInput
): Promise<Profile | null> => {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (updates.username !== undefined) {
        fields.push(`username = $${paramIndex++}`);
        values.push(updates.username);
    }

    if (updates.bio !== undefined) {
        fields.push(`bio = $${paramIndex++}`);
        values.push(updates.bio);
    }

    if (updates.website_url !== undefined) {
        fields.push(`website_url = $${paramIndex++}::jsonb`);
        values.push(JSON.stringify(updates.website_url));
    }

    if (fields.length === 0) {
        return await findProfileByUserId(userId);
    }

    fields.push("updated_at = NOW()");
    values.push(userId);

    const result = await pool.query<Profile>(
        `UPDATE profiles
         SET ${fields.join(", ")}
         WHERE user_id = $${paramIndex}
         RETURNING ${PROFILE_COLUMNS}`,
        values
    );

    return result.rows[0] ?? null;
};

export const findAvatarKeyByUserId = async (
    userId: string
): Promise<string | null> => {

    const result = await pool.query<{ avatar_key: string | null }>(
        `SELECT avatar_key
         FROM profiles
         WHERE user_id = $1`,
        [userId]
    );

    return result.rows[0]?.avatar_key ?? null;
}

export const removeAvatarKeyByUserId = async (
    userId: string
): Promise<void> => {

    await pool.query(
        `UPDATE profiles
         SET avatar_key = NULL,
            updated_at = NOW()
         WHERE user_id = $1`,
        [userId]
    );
};

export const updateAvatarKeyByUserId = async (
    userId: string,
    key: string
): Promise<string | null> => {
    const result = await pool.query<{ avatar_key: string }>(
        `UPDATE profiles
         SET avatar_key = $2,
             updated_at = NOW()
         WHERE user_id = $1
         RETURNING avatar_key`,
        [userId, key]
    );

    return result.rows[0]?.avatar_key ?? null;
};

export const findBannerKeyByUserId = async (
    userId: string
): Promise<string | null> => {

    const result = await pool.query<{ banner_key: string | null }>(
        `SELECT banner_key
         FROM profiles
         WHERE user_id = $1`,
        [userId]
    );

    return result.rows[0]?.banner_key ?? null;
}

export const removeBannerKeyByUserId = async (
    userId: string
): Promise<void> => {

    await pool.query(
        `UPDATE profiles
         SET banner_key = NULL,
            updated_at = NOW()
         WHERE user_id = $1`,
        [userId]
    );
};

export const updateBannerKeyByUserId = async (
    userId: string,
    key: string
): Promise<string | null> => {
    const result = await pool.query<{ banner_key: string }>(
        `UPDATE profiles
         SET banner_key = $2,
             updated_at = NOW()
         WHERE user_id = $1
         RETURNING banner_key`,
        [userId, key]
    );

    return result.rows[0]?.banner_key ?? null;
};