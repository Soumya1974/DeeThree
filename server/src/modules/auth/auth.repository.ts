import { pool } from "../../shared/db/pool";
import type { User, GetUser, VerifiedUser } from "./auth.types";

export const findUserByEmail = async (email: string): Promise<User | null> => {
    const result = await pool.query<User>(
        `SELECT id, name, email, password_hash, google_id, email_verified_at, is_active, created_at, updated_at
         FROM users
         WHERE email = $1`,
        [email]
    );

    return result.rows[0] ?? null;
};

export const createUser = async (
    name: string,
    email: string,
    passwordHash: string,
): Promise<GetUser> => {
    const result = await pool.query<GetUser>(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        [name, email, passwordHash]
    );

    return result.rows[0];
};

export const reactivateUser = async (userId: string): Promise<void> => {
    await pool.query(
        `UPDATE users
         SET is_active = TRUE, updated_at = NOW()
         WHERE id = $1`,
        [userId]
    );
};

export const verifyUserEmail = async (
    id: string
): Promise<VerifiedUser | null> => {
    const result = await pool.query<VerifiedUser>(
        `UPDATE users
         SET email_verified_at = NOW(),
            updated_at = NOW()
         WHERE id = $1
           AND email_verified_at IS NULL
         RETURNING id, name, email, email_verified_at`,
        [id]
    );

    return result.rows[0] ?? null;
};

export const resetUserPasswordAndRevokeTokens = async (
    userId: string,
    passwordHash: string
): Promise<void> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        await client.query(
            `UPDATE users
             SET password_hash = $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [passwordHash, userId]
        );

        await client.query(
            `UPDATE refresh_tokens
             SET revoked_at = NOW()
             WHERE user_id = $1
               AND revoked_at IS NULL`,
            [userId]
        );

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const findOrCreateGoogleUser = async (
    name: string,
    email: string,
    googleId: string
): Promise<User> => {
    const result = await pool.query<User>(
        `INSERT INTO users (name, email, google_id, email_verified_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (email) DO UPDATE
         SET google_id = COALESCE(users.google_id, EXCLUDED.google_id),
             email_verified_at = COALESCE(users.email_verified_at, NOW()),
             updated_at = NOW()
         RETURNING id, name, email, password_hash, google_id, email_verified_at, is_active, created_at, updated_at`,
        [name, email, googleId]
    );

    return result.rows[0];
};

export const saveRefreshToken = async (
    userId: string,
    tokenHash: string,
    expiresAt: Date
): Promise<void> => {
    await pool.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [userId, tokenHash, expiresAt]
    );
};

export const deleteAllUserRefreshTokens = async (
    userId: string
): Promise<void> => {
    await pool.query(
        `DELETE FROM refresh_tokens
         WHERE user_id = $1`,
        [userId]
    );
};
