export interface NavigationItem {
  id: string
  label: string
  icon: string
  to: string
  badge?: number
}

export interface SideNavigationProps {
  isOpen: boolean
  items: NavigationItem[]
}

export type SideNavigationEmits = {
  close: []
}
