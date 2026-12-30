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
  file_size_bytes: string;
  upload_expires_at: string;
  status: string;
}
