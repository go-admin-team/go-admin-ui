import request from '@/utils/request'
import type { ApiResponse } from '@/types/api'

/**
 * Two-factor authentication: the second step of a sign-in, and a user's own
 * settings for it. Resetting somebody else's is in api/admin/sys-user.ts.
 */

/** What /login answers instead of a token when the account needs a second step. */
export interface LoginChallenge {
  /** Good for one sign-in, within `expiresIn` seconds. Not a token. */
  challenge: string
  methods: string[]
  /** The role requires a second factor and the account has none yet. */
  setupRequired: boolean
  expiresIn: number
}

export interface TwoFactorSecret {
  /** Base32, for whoever cannot scan. */
  secret: string
  /** The otpauth:// URI the QR code carries. */
  uri: string
}

/** A secret issued from the profile page, and what its confirmation must carry. */
export interface TwoFactorSetup extends TwoFactorSecret {
  /** Ties the code to this setup: nobody else's secret can be confirmed with it. */
  challenge: string
  expiresIn: number
}

export interface TwoFactorStatus {
  enabled: boolean
  /** The user's role requires it. */
  required: boolean
  backupCodesLeft: number
}

/**
 * The backend's answer when the challenge itself is no longer good: expired,
 * already used, or the account has changed since the password was typed. A new
 * code does not help, only starting again from the password does.
 */
export const CHALLENGE_GONE = 410

/** Issues the secret for a sign-in whose challenge says `setupRequired`. */
export function enrollLogin(challenge: string) {
  return request<ApiResponse<TwoFactorSecret>>({
    url: '/api/v1/login/enroll',
    method: 'post',
    data: { challenge }
  })
}

/**
 * Exchanges the challenge and a code for a token.
 *
 * Both fields are at the top of the envelope, as in login(). `backupCodes` is
 * there only when this sign-in is the one that turned the second factor on, and
 * is never sent again.
 */
export function verifyLogin(challenge: string, code: string) {
  return request<ApiResponse<null> & { token: string, backupCodes?: string[] }>({
    url: '/api/v1/login/verify',
    method: 'post',
    data: { challenge, code }
  })
}

export function getTwoFactor() {
  return request<ApiResponse<TwoFactorStatus>>({
    url: '/api/v1/user/two-factor',
    method: 'get'
  })
}

/** Issues a secret. Nothing is on until enableTwoFactor() confirms a code. */
export function setupTwoFactor(password: string) {
  return request<ApiResponse<TwoFactorSetup>>({
    url: '/api/v1/user/two-factor/setup',
    method: 'post',
    data: { password }
  })
}

export function enableTwoFactor(challenge: string, code: string) {
  return request<ApiResponse<{ backupCodes: string[] }>>({
    url: '/api/v1/user/two-factor/enable',
    method: 'post',
    data: { challenge, code }
  })
}

export function disableTwoFactor(code: string) {
  return request<ApiResponse<null>>({
    url: '/api/v1/user/two-factor/disable',
    method: 'post',
    data: { code }
  })
}
