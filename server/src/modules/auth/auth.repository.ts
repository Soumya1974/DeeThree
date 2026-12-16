import { pool } from "../../shared/db/pool";
import type { User, GetUser } from "./auth.types";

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
