export interface FollowUserSummary {
    user_id: string;
    username: string;
    avatar_key: string | null;
    followed_at: Date;
}

export interface FollowListResponse {
    items: FollowUserSummary[];
    page: number;
    limit: number;
    hasMore: boolean;
}
