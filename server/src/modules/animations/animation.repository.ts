import { pool } from "../../shared/db/pool";
import { GetAnimation } from "./animation.types";

export const insertAnimationDetails = async (
    animationId: string,
    userId: string,
    key: string,
    fileSize: number,
    uploadExpiresAt: Date
): Promise<void> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Remove expired pending uploads so abandoned presigned URLs don't block new uploads.
        await client.query(
            `DELETE FROM animations
             WHERE user_id = $1
               AND status = 'pending'
               AND upload_expires_at IS NOT NULL
               AND upload_expires_at <= NOW()
               AND deleted_at IS NULL`,
            [userId]
        );

        await client.query(
            `INSERT INTO animations (id, user_id, blend_file_key, file_size_bytes, upload_expires_at)
             VALUES ($1, $2, $3, $4, $5)`,
            [animationId, userId, key, fileSize, uploadExpiresAt]
        );

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const getAnimationDetails = async (
    userId: string,
    animationId: string
): Promise<GetAnimation | null> => {
    const result = await pool.query(
        `SELECT blend_file_key, file_size_bytes, upload_expires_at, status
         FROM animations
         WHERE user_id = $1
           AND id = $2
           AND deleted_at IS NULL`,
        [userId, animationId]
    );

    return result.rows[0] ?? null;
};
