export type BrandMarkAlignment = 'start' | 'center'

export interface BrandMarkProps {
  to?: string
  align?: BrandMarkAlignment
}

export type BrandMarkEmits = {
  click: []
}
