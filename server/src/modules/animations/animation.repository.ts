import { pool } from "../../shared/db/pool";

export const insertAnimationDetails = async (
    animationId: string,
    userId: string,
    key: string,
    fileSize: number
): Promise<void> => {

    //animation id same as s3 key for .blend file
    await pool.query(
    `INSERT INTO animations (id, user_id, blend_file_key, file_size_bytes)
     VALUES ($1, $2, $3, $4)`,
    [animationId, userId, key, fileSize]
);
}