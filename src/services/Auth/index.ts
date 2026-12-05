import { http, refreshSession } from '../instance'

import type { ApiResponse } from '../instance'
import type {
  AuthSessionResponse,
  ForgotPasswordRequest,
  LoginAccountRequest,
  RegisterAccountRequest,
  RegisterAccountResponse,
  ResendVerificationEmailRequest,
  ResetPasswordRequest,
  VerifyEmailResponse,
} from './type'

export function registerAccountAction(
  payload: RegisterAccountRequest,
): Promise<ApiResponse<RegisterAccountResponse>> {
  return http.post<
    ApiResponse<RegisterAccountResponse>,
    ApiResponse<RegisterAccountResponse>,
    RegisterAccountRequest
  >('/auth/register', payload)
}

export function loginAccountAction(
  payload: LoginAccountRequest,
): Promise<ApiResponse<AuthSessionResponse>> {
  return http.post<
    ApiResponse<AuthSessionResponse>,
    ApiResponse<AuthSessionResponse>,
    LoginAccountRequest
  >('/auth/login', payload)
}

export async function refreshSessionAction(): Promise<
  ApiResponse<AuthSessionResponse>
> {
  return refreshSession()
}

export function logoutAccountAction(): Promise<ApiResponse<null>> {
  return http.post<ApiResponse<null>, ApiResponse<null>, Record<string, never>>(
    '/auth/logout',
    {},
  )
}

export function resendVerificationEmailAction(
  payload: ResendVerificationEmailRequest,
): Promise<ApiResponse<null>> {
  return http.post<
    ApiResponse<null>,
    ApiResponse<null>,
    ResendVerificationEmailRequest
  >('/auth/resend-verification', payload)
}

export function verifyEmailAction(
  token: string,
): Promise<ApiResponse<VerifyEmailResponse>> {
  return http.get<
    ApiResponse<VerifyEmailResponse>,
    ApiResponse<VerifyEmailResponse>
  >('/auth/verify-email', {
    params: { token },
  })
}

export function forgotPasswordAction(
  payload: ForgotPasswordRequest,
): Promise<ApiResponse<null>> {
  return http.post<
    ApiResponse<null>,
    ApiResponse<null>,
    ForgotPasswordRequest
  >('/auth/forgot-password', payload)
}

export function resetPasswordAction(
  payload: ResetPasswordRequest,
): Promise<ApiResponse<null>> {
  return http.post<
    ApiResponse<null>,
    ApiResponse<null>,
    ResetPasswordRequest
  >('/auth/reset-password', payload)
}

export type {
  AuthSessionResponse,
  AuthUser,
  ForgotPasswordRequest,
  LoginAccountRequest,
  RegisterAccountRequest,
  RegisterAccountResponse,
  ResendVerificationEmailRequest,
  ResetPasswordRequest,
  VerifyEmailResponse,
} from './type'
