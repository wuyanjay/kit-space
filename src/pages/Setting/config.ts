import AccountSettingsCard from './cpns/cards/AccountSettingsCard.vue'
import AboutSettingsCard from './cpns/cards/AboutSettingsCard.vue'
import PrivacySettingsCard from './cpns/cards/PrivacySettingsCard.vue'
import ThemeSettingsCard from './cpns/cards/ThemeSettingsCard.vue'

import type { SettingCardConfig } from './type'

export const settingCardConfigs: SettingCardConfig[] = [
  {
    id: 'account',
    index: '01',
    icon: 'manage_accounts',
    title: '账号设置',
    description: '管理您的个人资料信息、电子邮箱地址，以及第三方平台关联授权。',
    component: AccountSettingsCard,
    enabled: true,
    expansionEnabled: true,
    invertedIcon: true,
  },
  {
    id: 'theme',
    index: '02',
    icon: 'palette',
    title: '主题切换',
    description: '自定义外观。当前已启用：极简暗色。支持系统跟随或强制切换白模。',
    component: ThemeSettingsCard,
    enabled: true,
    expansionEnabled: false,
  },
  {
    id: 'privacy',
    index: '03',
    icon: 'verified_user',
    title: '隐私设置',
    description: '控制谁可以查看您的内容。管理 Cookie、数据收集偏好以及屏蔽名单。',
    component: PrivacySettingsCard,
    enabled: true,
    expansionEnabled: false,
  },
  {
    id: 'about',
    index: '04',
    icon: 'info',
    title: '关于我们',
    description: '了解「无言」背后的哲学。查看版本信息：v2.4.0（Manifesto Build）。',
    component: AboutSettingsCard,
    enabled: true,
    expansionEnabled: false,
    invertedIcon: true,
  },
]
