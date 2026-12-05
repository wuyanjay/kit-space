export type AuthMode =
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'

export interface LoginPageProps {
  mode?: AuthMode
}

export interface LoginCredentials {
  account?: string
  username?: string
  email?: string
  password: string
  confirmPassword?: string
  keepSignedIn: boolean
  rememberPassword: boolean
  agreeToTerms: boolean
}

export interface LoginFormProps {
  mode?: AuthMode
  isSubmitting?: boolean
  submitError?: string
}

export type LoginFormEmits = {
  submit: [credentials: LoginCredentials]
  'forgot-password': []
}

export interface RegistrationSuccessProps {
  email: string
  resendCooldown?: number
  isResending?: boolean
  resendError?: string
}

export type RegistrationSuccessEmits = {
  resend: []
  restart: []
}

export interface ForgotPasswordFormProps {
  isSubmitting?: boolean
  submitError?: string
  emailSent?: boolean
  sentEmail?: string
}

export type ForgotPasswordFormEmits = {
  submit: [email: string]
  restart: []
}

export interface ResetPasswordFormProps {
  isSubmitting?: boolean
  submitError?: string
  hasToken?: boolean
  isComplete?: boolean
}

export interface ResetPasswordPayload {
  password: string
  confirmPassword: string
}

export type ResetPasswordFormEmits = {
  submit: [payload: ResetPasswordPayload]
}

export interface LoginBrandPanelProps {
  mode?: AuthMode
}

export interface LoginModeNavItem {
  mode: AuthMode
  to: string
  label: string
  icon: string
}

export interface LoginFeatureItem {
  index: string
  title: string
  description: string
}

