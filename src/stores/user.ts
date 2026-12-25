import { defineStore } from 'pinia'
import { login, logout, getInfo } from '@/api/user'
import { verifyLogin } from '@/api/two-factor'
import type { LoginChallenge } from '@/api/two-factor'
import { getToken, setToken, removeToken } from '@/utils/auth'
import storage from '@/utils/storage'

export interface LoginPayload {
  username: string
  password: string
  code?: string
  uuid?: string
}

/** Profile payload returned by GET /api/v1/getinfo */
export interface UserInfo {
  roles: string[]
  name: string
  avatar: string
  introduction: string
  permissions: string[]
  /** What the backend can do. An earlier release does not send it. */
  capabilities?: string[]
}

/**
 * What a sign-in rejects with when it was cancelled, or another one started,
 * before its answer arrived. Whoever is on the page now did not ask for it, so
 * there is nothing to show and nothing to undo.
 */
export class StaleSignIn extends Error {}

/**
 * Counts sign-ins, so that an answer can tell whether it is still wanted. Not
 * part of the state: nothing renders it.
 */
let currentSignIn = 0

/** Runs one request of a sign-in, and drops its outcome if that has moved on. */
const whileCurrent = async<T>(signIn: number, request: Promise<T>): Promise<T> => {
  const outcome = await request.then(value => ({ value }), (error: unknown) => ({ error }))
  if (signIn !== currentSignIn) throw new StaleSignIn()
  if ('error' in outcome) throw outcome.error
  return outcome.value
}

/**
 * Session, profile and permission identifiers.
 *
 * Ported from src/store/modules/user.js. Behaviour is covered by
 * tests/unit/store/user.spec.js.
 *
 * The Vuex module also carried a `changeRoles` action, a vue-element-admin
 * demo that minted a fake `<role>-token`. Nothing referenced it, and it was the
 * only dependency this store had on the permission module, so it is dropped
 * here rather than ported.
 */
export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken() || '',
    name: '',
    avatar: '',
    introduction: '',
    roles: [] as string[],
    /**
     * Permission identifiers such as 'admin:sysUser:add', read by the
     * v-permisaction directive.
     *
     * Named `permisaction`, not `permissions`: the API field is `permissions`
     * but the directive and every template read `permisaction`. Renaming either
     * side silently hides every permission-guarded control.
     */
    permisaction: [] as string[],
    /** Features this backend has and an earlier one may not. */
    capabilities: [] as string[]
  }),

  getters: {
    /** Whether the backend has the second factor, and so any page to set it up. */
    supportsTwoFactor: state => state.capabilities.includes('twoFactor')
  },

  actions: {
    /**
     * Resolves with nothing once signed in, or with a challenge when the
     * account needs a second step. No token is stored in that case.
     *
     * Starting one cancels the one before it, see cancelSignIn().
     */
    async login(userInfo: LoginPayload): Promise<LoginChallenge | undefined> {
      const response = await whileCurrent(++currentSignIn, login(userInfo))
      if (!response.token && response.data?.challenge) return response.data
      this.acceptToken(response.token as string)
    },

    /**
     * The second step. Resolves with the backup codes when this sign-in is the
     * one that turned the second factor on, and with an empty list otherwise.
     */
    async verifyLogin(challenge: string, code: string): Promise<string[]> {
      const response = await whileCurrent(currentSignIn, verifyLogin(challenge, code))
      this.acceptToken(response.token)
      return response.backupCodes ?? []
    },

    /**
     * Gives up the sign-in in progress. An answer still on its way no longer
     * signs anybody in; the call waiting for it rejects with StaleSignIn.
     */
    cancelSignIn() {
      currentSignIn++
    },

    acceptToken(token: string) {
      this.token = token
      setToken(token)
    },

    /**
     * Returns the profile itself rather than the raw envelope. The Vuex version
     * resolved with the full `{ code, data }` response while the router guard
     * destructured `{ roles }` straight off it, so `roles` was always
     * undefined. It went unnoticed because generateRoutes ignores the argument.
     */
    async getInfo(): Promise<UserInfo | undefined> {
      const response = await getInfo()

      if (!response || !response.data) {
        this.token = ''
        removeToken()
        return undefined
      }

      const { roles, name, avatar, introduction, permissions, capabilities } = response.data as UserInfo

      // roles must be a non-empty array
      if (!roles || roles.length <= 0) {
        return Promise.reject(new Error('getInfo: roles must be a non-null array!'))
      }

      this.permisaction = permissions
      this.capabilities = capabilities ?? []
      this.roles = roles
      this.name = name
      this.setAvatar(avatar)
      this.introduction = introduction

      return response.data
    },

    /** Relative paths are resolved against the API base url; absolute ones pass through. */
    setAvatar(avatar: string) {
      this.avatar = avatar && avatar.indexOf('http') !== -1
        ? avatar
        : process.env.VUE_APP_BASE_API + avatar
    },

    async LogOut() {
      await logout()
      this.cancelSignIn()
      this.token = ''
      this.roles = []
      this.permisaction = []
      this.capabilities = []
      removeToken()
      storage.clear()
    },

    /**
     * Ends the session locally, without telling the server.
     *
     * Used where the session cannot be continued but there is nobody to log out
     * from -- the router guard calls it when the profile lookup fails, which is
     * exactly when a request to /logout would fail too.
     *
     * It clears the profile as well as the token. A caller reaching this has a
     * session it could not finish building, and leaving half of one behind means
     * the next guard pass reads `roles.length > 0` and lets the user through to
     * a page with no permissions loaded.
     */
    resetToken() {
      this.cancelSignIn()
      this.token = ''
      this.roles = []
      this.permisaction = []
      this.capabilities = []
      this.name = ''
      removeToken()
    }
  }
})
