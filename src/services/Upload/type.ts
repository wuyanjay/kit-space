export type UploadImageType = 'avatar' | 'post'

export interface UploadImageOptions {
  type?: UploadImageType
  onProgress?: (percent: number) => void
}

export interface UploadImageResponse {
  url: string
  key: string
  filename: string
}
