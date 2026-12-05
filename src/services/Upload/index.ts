import { http } from '../instance'

import type { ApiResponse } from '../instance'
import type { UploadImageOptions, UploadImageResponse } from './type'

export function uploadImageAction(
  file: File,
  options: UploadImageOptions = {},
): Promise<ApiResponse<UploadImageResponse>> {
  const formData = new FormData()
  formData.append('image', file)

  return http.post<
    ApiResponse<UploadImageResponse>,
    ApiResponse<UploadImageResponse>,
    FormData
  >('/upload/image', formData, {
    params: { type: options.type ?? 'post' },
    onUploadProgress: options.onProgress
      ? (event) => {
          const percent = event.total
            ? Math.round((event.loaded * 100) / event.total)
            : 0
          options.onProgress?.(percent)
        }
      : undefined,
  })
}

export type {
  UploadImageOptions,
  UploadImageResponse,
  UploadImageType,
} from './type'
