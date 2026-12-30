-- Up Migration
CREATE TABLE animations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    title VARCHAR(150),
    description TEXT,

    -- character_id SMALLINT NOT NULL
    --     CHECK (character_id BETWEEN 1 AND 4),

    blend_file_key TEXT NOT NULL UNIQUE,
    preview_file_key TEXT UNIQUE,
    -- thumbnail_key TEXT,

   file_size_bytes BIGINT NOT NULL
    CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800),

    file_checksum VARCHAR(64),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'published', 'rejected')),

    visibility VARCHAR(20) NOT NULL DEFAULT 'public'
        CHECK (visibility IN ('public', 'private')),

    rejection_reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ,
    upload_expires_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);

-- Public animation feed (newest first)
CREATE INDEX idx_animations_public_feed
ON animations (created_at DESC)
WHERE status = 'published'
  AND visibility = 'public'
  AND deleted_at IS NULL;

-- A creator's animations (newest first)
CREATE INDEX idx_animations_user_created
ON animations (user_id, created_at DESC)
WHERE deleted_at IS NULL;

-- Admin/moderation: animations awaiting processing or review
CREATE INDEX idx_animations_status_created
ON animations (status, created_at ASC)
WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX idx_one_active_animation_per_user
ON animations (user_id)
WHERE status IN ('pending', 'processing')
  AND deleted_at IS NULL;

-- Down Migration
DROP INDEX IF EXISTS idx_animations_public_feed;
DROP INDEX IF EXISTS idx_animations_user_created;
DROP INDEX IF EXISTS idx_animations_status_created;
DROP INDEX IF EXISTS idx_one_active_animation_per_user;

DROP TABLE animations;