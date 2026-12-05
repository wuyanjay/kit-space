export function createPendingImageId(): string {
  return `image-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function validateEditorImage(file: File): string | null {
  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
    return '仅支持 JPG、PNG、GIF 或 WEBP 图片。'
  }
  if (file.size > 5 * 1024 * 1024) {
    return '图片不能超过 5 MB。'
  }
  return null
}

export function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => reject(new Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}
