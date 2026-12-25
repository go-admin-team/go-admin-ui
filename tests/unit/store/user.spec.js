import { setActivePinia, createPinia } from 'pinia'

/**
 * Ported from the Vuex version together with the store itself.
 *
 * Two intentional differences from the Vuex behaviour, both asserted below:
 *   - getInfo resolves with the profile instead of the raw `{ code, data }`
 *     envelope, so the router guard's `const { roles } = ...` finally works
 *   - changeRoles is gone; it was an unreferenced vue-element-admin demo
 *
 * The store reads the token at creation time, so the auth mock must be hoisted
 * above the import — vi.mock does that.
 */

const api = {
  login: vi.fn(),
  logout: vi.fn(),
  getInfo: vi.fn(),
  verifyLogin: vi.fn()
}
const auth = {
  getToken: vi.fn(() => ''),
  setToken: vi.fn(),
  removeToken: vi.fn()
}
const storage = { clear: vi.fn() }

vi.mock('@/api/user', () => ({
  login: (...args) => api.login(...args),
  logout: (...args) => api.logout(...args),
  getInfo: (...args) => api.getInfo(...args)
}))
vi.mock('@/api/two-factor', () => ({
  verifyLogin: (...args) => api.verifyLogin(...args)
}))
vi.mock('@/utils/auth', () => ({
  getToken: (...args) => auth.getToken(...args),
  setToken: (...args) => auth.setToken(...args),
  removeToken: (...args) => auth.removeToken(...args)
}))
vi.mock('@/utils/storage', () => ({
  default: { clear: (...args) => storage.clear(...args) }
}))

const { useUserStore, StaleSignIn } = await import('@/stores/user')

/** A request the test answers when it wants to. */
const pending = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const profile = (over = {}) => ({
  roles: ['admin'],
  name: 'Admin',
  avatar: 'http://cdn/a.png',
  introduction: 'hello',
  permissions: ['admin:sysUser:add'],
  ...over
})

describe('stores/user', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    store = useUserStore()
  })

  describe('login', () => {
    it('stores the token in both state and the cookie', async() => {
      api.login.mockResolvedValue({ token: 'tok-1' })

      await store.login({ username: 'admin', password: 'x' })

      expect(store.token).toBe('tok-1')
      expect(auth.setToken).toHaveBeenCalledWith('tok-1')
    })

    it('propagates the rejection and leaves the token empty', async() => {
      api.login.mockRejectedValue(new Error('bad credentials'))

      await expect(store.login({})).rejects.toThrow('bad credentials')
      expect(store.token).toBe('')
      expect(auth.setToken).not.toHaveBeenCalled()
    })

    it('hands back a challenge without signing anybody in', async() => {
      const challenge = { challenge: 'c-1', methods: ['totp'], setupRequired: false, expiresIn: 300 }
      api.login.mockResolvedValue({ code: 200, data: challenge })

      await expect(store.login({ username: 'admin', password: 'x' })).resolves.toEqual(challenge)

      expect(store.token).toBe('')
      expect(auth.setToken).not.toHaveBeenCalled()
    })

    it('resolves with nothing once signed in', async() => {
      api.login.mockResolvedValue({ token: 'tok-1', data: null })

      await expect(store.login({})).resolves.toBeUndefined()
    })
  })

  describe('verifyLogin', () => {
    it('stores the token the second step returns', async() => {
      api.verifyLogin.mockResolvedValue({ token: 'tok-2' })

      await expect(store.verifyLogin('c-1', '123456')).resolves.toEqual([])

      expect(api.verifyLogin).toHaveBeenCalledWith('c-1', '123456')
      expect(store.token).toBe('tok-2')
      expect(auth.setToken).toHaveBeenCalledWith('tok-2')
    })

    it('resolves with the backup codes of a sign-in that turned it on', async() => {
      api.verifyLogin.mockResolvedValue({ token: 'tok-2', backupCodes: ['aaaaa-bbbbb'] })

      await expect(store.verifyLogin('c-1', '123456')).resolves.toEqual(['aaaaa-bbbbb'])
    })

    it('leaves the token empty when the code is refused', async() => {
      api.verifyLogin.mockRejectedValue(new Error('wrong code'))

      await expect(store.verifyLogin('c-1', '000000')).rejects.toThrow('wrong code')
      expect(store.token).toBe('')
      expect(auth.setToken).not.toHaveBeenCalled()
    })
  })

  /**
   * The answer to a sign-in can arrive after the user went back, left the page
   * or typed another account's password. It must not sign anybody in then.
   */
  describe('a sign-in that is no longer wanted', () => {
    const expectUntouched = () => {
      expect(store.token).toBe('')
      expect(auth.setToken).not.toHaveBeenCalled()
    }

    it.each([
      ['login', () => store.login({})],
      ['verifyLogin', () => store.verifyLogin('c-1', '123456')]
    ])('%s drops its token once cancelled', async(name, start) => {
      const request = pending()
      api[name].mockReturnValue(request.promise)
      const result = start()

      store.cancelSignIn()
      request.resolve({ token: 'late' })

      await expect(result).rejects.toBeInstanceOf(StaleSignIn)
      expectUntouched()
    })

    it('drops a failure too, so that nobody reacts to it', async() => {
      const request = pending()
      api.verifyLogin.mockReturnValue(request.promise)
      const result = store.verifyLogin('c-1', '123456')

      store.cancelSignIn()
      request.reject(new Error('wrong code'))

      await expect(result).rejects.toBeInstanceOf(StaleSignIn)
    })

    it('does not overwrite the sign-in that came after it', async() => {
      const first = pending()
      api.verifyLogin.mockReturnValue(first.promise)
      const stale = store.verifyLogin('c-1', '123456')

      api.login.mockResolvedValue({ token: 'newer' })
      await store.login({ username: 'other', password: 'x' })
      first.resolve({ token: 'late' })

      await expect(stale).rejects.toBeInstanceOf(StaleSignIn)
      expect(store.token).toBe('newer')
      expect(auth.setToken.mock.calls).toEqual([['newer']])
    })

    it('keeps the later of two logins, whichever is answered first', async() => {
      const [first, second] = [pending(), pending()]
      api.login.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      const stale = store.login({ username: 'a' })
      const wanted = store.login({ username: 'b' })

      second.resolve({ token: 'tok-b' })
      await wanted
      first.resolve({ token: 'tok-a' })

      await expect(stale).rejects.toBeInstanceOf(StaleSignIn)
      expect(store.token).toBe('tok-b')
    })

    it.each(['LogOut', 'resetToken'])('%s cancels it', async(end) => {
      const request = pending()
      api.verifyLogin.mockReturnValue(request.promise)
      const result = store.verifyLogin('c-1', '123456')

      await store[end]()
      request.resolve({ token: 'late' })

      await expect(result).rejects.toBeInstanceOf(StaleSignIn)
      expectUntouched()
    })
  })

  describe('supportsTwoFactor', () => {
    it.each([
      ['a backend that says so', ['twoFactor'], true],
      ['one that has other features', ['somethingElse'], false],
      ['an earlier release, which says nothing', undefined, false]
    ])('with %s', async(_, capabilities, expected) => {
      api.getInfo.mockResolvedValue({ data: profile({ capabilities }) })
      await store.getInfo()
      expect(store.supportsTwoFactor).toBe(expected)
    })

    it('is forgotten with the session', async() => {
      api.getInfo.mockResolvedValue({ data: profile({ capabilities: ['twoFactor'] }) })
      await store.getInfo()
      store.resetToken()
      expect(store.supportsTwoFactor).toBe(false)
    })
  })

  describe('getInfo', () => {
    it('populates profile, roles and permissions', async() => {
      api.getInfo.mockResolvedValue({ data: profile() })

      await store.getInfo()

      expect(store.roles).toEqual(['admin'])
      expect(store.name).toBe('Admin')
      expect(store.introduction).toBe('hello')
    })

    /**
     * Resolving with the profile rather than the envelope is what makes the
     * router guard's `const { roles } = await getInfo()` work; under Vuex it
     * silently produced undefined.
     */
    it('resolves with the profile itself', async() => {
      api.getInfo.mockResolvedValue({ code: 200, data: profile() })

      const result = await store.getInfo()

      expect(result.roles).toEqual(['admin'])
    })

    /**
     * SET_PERMISSIONS wrote to `permisaction`, not to `permissions`. The
     * v-permisaction directive reads the former, so the naming is load-bearing.
     */
    it('writes permissions into the permisaction field', async() => {
      api.getInfo.mockResolvedValue({ data: profile({ permissions: ['p1'] }) })

      await store.getInfo()

      expect(store.permisaction).toEqual(['p1'])
    })

    it('prefixes a relative avatar with the API base url', async() => {
      api.getInfo.mockResolvedValue({ data: profile({ avatar: '/pic/a.png' }) })

      await store.getInfo()

      // VUE_APP_BASE_API is defined as '' under test, so the value passes through
      expect(store.avatar).toBe('/pic/a.png')
    })

    it('keeps an absolute avatar url untouched', async() => {
      api.getInfo.mockResolvedValue({ data: profile({ avatar: 'http://cdn/a.png' }) })

      await store.getInfo()

      expect(store.avatar).toBe('http://cdn/a.png')
    })

    it('rejects when roles come back empty', async() => {
      api.getInfo.mockResolvedValue({ data: profile({ roles: [] }) })

      await expect(store.getInfo()).rejects.toThrow('roles must be a non-null array')
    })

    it('clears the token and resolves when the response carries no data', async() => {
      store.token = 'stale'
      api.getInfo.mockResolvedValue({})

      const result = await store.getInfo()

      expect(result).toBeUndefined()
      expect(store.token).toBe('')
      expect(auth.removeToken).toHaveBeenCalled()
    })
  })

  describe('LogOut', () => {
    it('clears token, roles, permissions, cookie and local storage', async() => {
      api.logout.mockResolvedValue({})
      store.token = 'tok'
      store.roles = ['admin']
      store.permisaction = ['p1']

      await store.LogOut()

      expect(store.token).toBe('')
      expect(store.roles).toEqual([])
      expect(store.permisaction).toEqual([])
      expect(auth.removeToken).toHaveBeenCalled()
      expect(storage.clear).toHaveBeenCalled()
    })

    it('keeps state intact when the logout request fails', async() => {
      api.logout.mockRejectedValue(new Error('network'))
      store.token = 'tok'

      await expect(store.LogOut()).rejects.toThrow('network')
      expect(store.token).toBe('tok')
      expect(storage.clear).not.toHaveBeenCalled()
    })
  })

  describe('resetToken', () => {
    it('clears the token without calling the api', () => {
      store.token = 'tok'

      store.resetToken()

      expect(store.token).toBe('')
      expect(auth.removeToken).toHaveBeenCalled()
      expect(api.logout).not.toHaveBeenCalled()
    })
  })
})
