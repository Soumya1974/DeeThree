-- Up Migration
ALTER TABLE profiles
    ADD COLUMN IF NOT EXISTS follower_count BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS following_count BIGINT NOT NULL DEFAULT 0;

ALTER TABLE profiles
    DROP CONSTRAINT IF EXISTS profiles_follower_count_check,
    DROP CONSTRAINT IF EXISTS profiles_following_count_check,
    ADD CONSTRAINT profiles_follower_count_check CHECK (follower_count >= 0),
    ADD CONSTRAINT profiles_following_count_check CHECK (following_count >= 0);

WITH follower_totals AS (
    SELECT following_id AS user_id, COUNT(*)::bigint AS cnt
    FROM follows
    GROUP BY following_id
),
following_totals AS (
    SELECT follower_id AS user_id, COUNT(*)::bigint AS cnt
    FROM follows
    GROUP BY follower_id
)
UPDATE profiles p
SET
    follower_count = COALESCE(fr.cnt, 0),
    following_count = COALESCE(fg.cnt, 0),
    updated_at = NOW()
FROM (SELECT user_id FROM profiles) base
LEFT JOIN follower_totals fr ON fr.user_id = base.user_id
LEFT JOIN following_totals fg ON fg.user_id = base.user_id
WHERE p.user_id = base.user_id;

-- Down Migration
ALTER TABLE profiles
    DROP CONSTRAINT IF EXISTS profiles_follower_count_check,
    DROP CONSTRAINT IF EXISTS profiles_following_count_check,
    DROP COLUMN IF EXISTS follower_count,
    DROP COLUMN IF EXISTS following_count;
