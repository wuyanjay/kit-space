export interface ScrollRailProps {
  progress: number
}

export type ScrollRailEmits = {
  'scroll-to': [progress: number]
}
