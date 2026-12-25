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
  follower_count: number;
  following_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface UpdateProfileInput {
  username?: string;
  bio?: string | null;
  website_url?: websiteLink[];
}

export interface UploadAvatarInput {
  filename: string;
  contentType: string;
  size: number;
}

export interface UploadBannerInput {
  filename: string;
  contentType: string;
  size: number;
}

export interface ConfirmAvatarUploadInput {
    key: string;
}

export interface ConfirmBannerUploadInput {
    key: string;
}