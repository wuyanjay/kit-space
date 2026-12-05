export interface AuthUser {
  _id: string
  username: string
  email: string
  nickname: string
  avatar: string
  bio: string
  emailVerified: boolean
  followersCount: number
  followingCount: number
  postsCount: number
  totalLikes: number
  createdAt: string
  updatedAt: string
}

export interface RegisterAccountRequest {
  username: string
  email: string
  password: string
}

export interface RegisterAccountResponse {
  user: AuthUser
}

export interface LoginAccountRequest {
  email: string
  password: string
  rememberMe?: boolean
}

export interface AuthSessionResponse {
  accessToken: string
  user: AuthUser
  expiresInDays: number
}

export interface ResendVerificationEmailRequest {
  email: string
}

export interface VerifyEmailResponse {
  user: AuthUser
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  password: string
}
