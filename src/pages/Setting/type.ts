import type { Component } from 'vue'

import type {
  AccountProfile,
  AccountProfileUpdate,
} from '@/stores/AccountStore'

export type {
  AccountProfile,
  AccountProfileUpdate,
} from '@/stores/AccountStore'

export type ThemeMode = 'dark' | 'light' | 'auto'
export type SettingCardMode = 'preview' | 'expanded'

export interface SettingCardContentProps {
  mode?: SettingCardMode
}

export interface AccountSettingsProps extends SettingCardContentProps {
  profile?: AccountProfile
  isLoading?: boolean
  isSaving?: boolean
  saveError?: string
  saveSucceeded?: boolean
  uploadProgress?: number | null
}

export interface SettingCardConfig {
  id: string
  index: string
  icon: string
  title: string
  description: string
  component: Component
  enabled: boolean
  expansionEnabled: boolean
  invertedIcon?: boolean
}

export interface SettingPanelProps {
  id: string
  index: string
  icon: string
  title: string
  description: string
  invertedIcon?: boolean
  expandable?: boolean
}

export type SettingPanelEmits = {
  activate: [id: string]
}

export type AccountSettingsEmits = {
  retry: []
  save: [profile: AccountProfileUpdate]
}

export type SettingPageEmits = {
  'toggle-navigation': []
}
