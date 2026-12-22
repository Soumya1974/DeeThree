-- Up Migration
CREATE TABLE follows (
    follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (follower_id, following_id),

    CHECK (follower_id <> following_id)
);

CREATE INDEX idx_follows_following_created
ON follows (following_id, created_at DESC);

CREATE INDEX idx_follows_follower_created
ON follows (follower_id, created_at DESC);

-- Down Migration
DROP TABLE follows;