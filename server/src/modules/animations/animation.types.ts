export interface UploadAnimationInput {
  filename: string;
  contentType: string;
  size: number;
}

export interface ConfirmAnimationUploadInput {
  animationId: string;
}

export interface GetAnimation {
    blend_file_key: string;
    file_size_bytes: string; // PostgreSQL BIGINT is returned as string by pg
    upload_expires_at: Date;
    status: "pending" | "processing" | "published" | "rejected";
}
