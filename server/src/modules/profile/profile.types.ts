export interface websiteLink {
    name: string;
    url: string;
}

export interface Profile {
  user_id: string;
  username: string;
  avatar_key: string | null;
  banner_key: string | null;
  bio: string | null;
  website_url: websiteLink[];
  total_followers: number;
  total_following: number;
  created_at: Date;
  updated_at: Date;
}

export interface UpdateProfileInput {
  username?: string;
  bio?: string | null;
  website_url?: websiteLink[];
}