-- Up Migration

CREATE TABLE profiles (
    user_id UUID PRIMARY KEY
        REFERENCES users(id) ON DELETE CASCADE,

    username VARCHAR(30) NOT NULL,

    avatar_key TEXT,
    banner_key TEXT,
    
    bio VARCHAR(300),

    website_url JSONB NOT NULL DEFAULT '[]'
        CHECK (jsonb_array_length(website_url) <= 3),

    follower_count BIGINT NOT NULL DEFAULT 0
        CHECK (follower_count >= 0),

    following_count BIGINT NOT NULL DEFAULT 0
        CHECK (following_count >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT username_format
        CHECK (username ~ '^[a-zA-Z0-9_]{3,30}$')
);

CREATE UNIQUE INDEX unique_profiles_username_lower
ON profiles (LOWER(username));


-- Down Migration

DROP TABLE profiles;