import type { JSONContent } from '@tiptap/core'

import type { PostEditorSnapshot } from '@/stores/PostStore'

export function cloneContentJson(content: JSONContent | null): JSONContent | null {
  return content
    ? (JSON.parse(JSON.stringify(content)) as JSONContent)
    : null
}

export function cloneEditorSnapshot(
  value: PostEditorSnapshot,
): PostEditorSnapshot {
  return {
    ...value,
    tags: [...value.tags],
    contentJson: cloneContentJson(value.contentJson),
  }
}

export function getSnapshotFingerprint(value: PostEditorSnapshot): string {
  return JSON.stringify({
    ...value,
    contentJson: value.contentJson ?? null,
  })
}

export function getSnapshotMetadataFingerprint(
  value: PostEditorSnapshot,
): string {
  return JSON.stringify({
    title: value.title,
    summary: value.summary,
    visibility: value.visibility,
    categoryId: value.categoryId,
    tags: value.tags,
    cover: value.cover,
  })
}
