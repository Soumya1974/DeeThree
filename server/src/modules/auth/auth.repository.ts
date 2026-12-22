import crypto from "crypto";
import { pool } from "../../shared/db/pool";
import type { PoolClient } from "pg";
import type { User, GetUser, VerifiedUser } from "./auth.types";

const sanitizeUsernameBase = (raw: string): string => {
    const cleaned = raw
        .trim()
        .replace(/[^a-zA-Z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "");

    if (cleaned.length >= 3) {
        return cleaned.slice(0, 30);
    }

    return `${cleaned || "user"}_${crypto.randomBytes(2).toString("hex")}`.slice(0, 30);
};

const generateUniqueUsername = async (
    client: PoolClient,
    rawBase: string
): Promise<string> => {
    const base = sanitizeUsernameBase(rawBase);

    const existingBase = await client.query(
        `SELECT 1 FROM profiles WHERE LOWER(username) = LOWER($1) LIMIT 1`,
        [base]
    );

    if (existingBase.rowCount === 0) {
        return base;
    }

    for (let i = 0; i < 5; i++) {
        const suffix = `_${crypto.randomBytes(2).toString("hex")}`;
        const candidate = `${base.slice(0, 30 - suffix.length)}${suffix}`;

        const exists = await client.query(
            `SELECT 1 FROM profiles WHERE LOWER(username) = LOWER($1) LIMIT 1`,
            [candidate]
        );

        if (exists.rowCount === 0) {
            return candidate;
        }
    }

    return `user_${crypto.randomBytes(4).toString("hex")}`;
};

export const findUserByEmail = async (email: string): Promise<User | null> => {
    const result = await pool.query<User>(
        `SELECT u.id, u.email, p.username, u.password_hash, u.google_id,
                u.email_verified_at, u.is_active, u.created_at, u.updated_at
         FROM users u
         INNER JOIN profiles p ON p.user_id = u.id
         WHERE u.email = $1`,
        [email]
    );

    return result.rows[0] ?? null;
};

export const findUserById = async (id: string): Promise<User | null> => {
    const result = await pool.query<User>(
        `SELECT u.id, u.email, p.username, u.password_hash, u.google_id,
                u.email_verified_at, u.is_active, u.created_at, u.updated_at
         FROM users u
         INNER JOIN profiles p ON p.user_id = u.id
         WHERE u.id = $1`,
        [id]
    );

    return result.rows[0] ?? null;
};

export const isUsernameTaken = async (username: string): Promise<boolean> => {
    const result = await pool.query(
        `SELECT 1 FROM profiles WHERE LOWER(username) = LOWER($1) LIMIT 1`,
        [username]
    );

    return (result.rowCount ?? 0) > 0;
};

export const createUserWithProfile = async (
    username: string,
    email: string,
    passwordHash: string
): Promise<GetUser> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const userResult = await client.query<{ id: string; email: string }>(
            `INSERT INTO users (email, password_hash)
             VALUES ($1, $2)
             RETURNING id, email`,
            [email, passwordHash]
        );

        const user = userResult.rows[0];

        const profileResult = await client.query<{ username: string }>(
            `INSERT INTO profiles (user_id, username)
             VALUES ($1, $2)
             RETURNING username`,
            [user.id, username]
        );

        await client.query("COMMIT");

        return {
            id: user.id,
            username: profileResult.rows[0].username,
            email: user.email,
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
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
        `UPDATE users u
         SET email_verified_at = NOW(),
             updated_at = NOW()
         FROM profiles p
         WHERE u.id = $1
           AND p.user_id = u.id
           AND u.email_verified_at IS NULL
         RETURNING u.id, u.email, p.username, u.email_verified_at`,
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
    usernameBase: string,
    email: string,
    googleId: string
): Promise<User> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const userResult = await client.query<Omit<User, "username">>(
            `INSERT INTO users (email, google_id, email_verified_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (email) DO UPDATE
             SET google_id = COALESCE(users.google_id, EXCLUDED.google_id),
                 email_verified_at = COALESCE(users.email_verified_at, NOW()),
                 updated_at = NOW()
             RETURNING id, email, password_hash, google_id, email_verified_at, is_active, created_at, updated_at`,
            [email, googleId]
        );

        const user = userResult.rows[0];

        const existingProfile = await client.query<{ username: string }>(
            `SELECT username FROM profiles WHERE user_id = $1`,
            [user.id]
        );

        let username: string;

        if (existingProfile.rows[0]) {
            username = existingProfile.rows[0].username;
        } else {
            const uniqueUsername = await generateUniqueUsername(client, usernameBase);
            const createdProfile = await client.query<{ username: string }>(
                `INSERT INTO profiles (user_id, username)
                 VALUES ($1, $2)
                 RETURNING username`,
                [user.id, uniqueUsername]
            );
            username = createdProfile.rows[0].username;
        }

        await client.query("COMMIT");

        return {
            ...user,
            username
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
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

export const findActiveRefreshTokensByUserId = async (
    userId: string
): Promise<Array<{ id: string; token_hash: string }>> => {
    const result = await pool.query<{ id: string; token_hash: string }>(
        `SELECT id, token_hash
         FROM refresh_tokens
         WHERE user_id = $1
           AND revoked_at IS NULL
           AND expires_at > NOW()
         ORDER BY created_at DESC`,
        [userId]
    );

    return result.rows;
};

export const rotateRefreshToken = async (
    oldTokenId: string,
    userId: string,
    newTokenHash: string,
    newExpiresAt: Date
): Promise<boolean> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const revokeResult = await client.query(
            `UPDATE refresh_tokens
             SET revoked_at = NOW()
             WHERE id = $1
               AND revoked_at IS NULL
             RETURNING id`,
            [oldTokenId]
        );

        if (revokeResult.rowCount === 0) {
            await client.query("ROLLBACK");
            return false;
        }

        await client.query(
            `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
             VALUES ($1, $2, $3)`,
            [userId, newTokenHash, newExpiresAt]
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

export const deleteAllUserRefreshTokens = async (
    userId: string
): Promise<void> => {
    await pool.query(
        `DELETE FROM refresh_tokens
         WHERE user_id = $1`,
        [userId]
    );
};
