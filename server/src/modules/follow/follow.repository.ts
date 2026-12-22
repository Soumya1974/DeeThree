import { Pool } from "pg";
import { AppError } from "../../shared/errors/AppError";

export const followUser = async (
    // followerId is requested users id
    pool: Pool,
    followerId: string,
    followingId: string,
    
): Promise<boolean> => {
    if (followerId === followerId) {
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
        )

        //Already following
        if (result.rowCount === 0) {
            await client.query("COMMIT");
            return false;
        }

        const followersUpdate = await client.query(
            `UPDATE profiles SET total_following = total_following + 1
            WHERE user_id = $1`,
            [followerId]
        )

        const followingUpdate = await client.query(
            `UPDATE profiles SET total_followers = total_followers + 1
            WHERE users_id = $1`,
            [followingId]
        )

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
}