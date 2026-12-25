import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { flushPromises } from '../support/async'

/**
 * A user's own two-factor settings: password, then code, then the backup codes
 * that are shown once.
 */
const api = vi.hoisted(() => ({
  getTwoFactor: vi.fn(),
  setupTwoFactor: vi.fn(),
  enableTwoFactor: vi.fn(),
  disableTwoFactor: vi.fn()
}))
vi.mock('@/api/two-factor', () => ({ ...api, CHALLENGE_GONE: 410 }))
vi.mock('@/utils/message', () => ({ msgSuccess: vi.fn() }))

import TwoFactor from '@/views/profile/twoFactor.vue'

const status = (over = {}) => ({ data: { enabled: false, required: false, backupCodesLeft: 0, ...over }})

const render = async() => {
  const wrapper = mount(TwoFactor, { global: { plugins: [ElementPlus] }})
  await flushPromises()
  return wrapper
}

const setup = (n = 1) => ({
  data: { secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/a?secret=JBSWY3DPEHPK3PXP', challenge: `c-${n}`, expiresIn: 300 }
})

const submit = async(wrapper: Awaited<ReturnType<typeof render>>, value: string) => {
  await wrapper.find('input').setValue(value)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('profile/twoFactor', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.getTwoFactor.mockResolvedValue(status())
  })

  it('goes from the password to the code to the backup codes', async() => {
    api.setupTwoFactor.mockResolvedValue(setup())
    api.enableTwoFactor.mockResolvedValue({ data: { backupCodes: ['aaaaa-11111', 'bbbbb-22222'] }})
    const wrapper = await render()

    expect(wrapper.find('input').attributes('type')).toBe('password')
    await submit(wrapper, 'secret-password')
    expect(api.setupTwoFactor).toHaveBeenCalledWith('secret-password')

    expect(wrapper.find('.qr-code').exists()).toBe(true)
    expect(wrapper.text()).toContain('JBSW Y3DP EHPK 3PXP')
    // The password must not be sitting in the box the code goes into
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('')

    await submit(wrapper, '123456')
    expect(api.enableTwoFactor).toHaveBeenCalledWith('c-1', '123456')
    expect(wrapper.text()).toContain('bbbbb-22222')

    api.getTwoFactor.mockResolvedValue(status({ enabled: true, backupCodesLeft: 2 }))
    await wrapper.find('.backup-codes__done').trigger('click')
    await flushPromises()
    expect(wrapper.text()).not.toContain('bbbbb-22222')
    expect(wrapper.find('.el-tag').classes()).toContain('el-tag--success')
  })

  it('keeps the secret on screen when the code is refused', async() => {
    api.setupTwoFactor.mockResolvedValue(setup())
    api.enableTwoFactor.mockRejectedValue(new Error('wrong code'))
    const wrapper = await render()

    await submit(wrapper, 'secret-password')
    await submit(wrapper, '000000')

    expect(wrapper.find('.qr-code').exists()).toBe(true)
    expect(wrapper.find('.backup-codes').exists()).toBe(false)
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('')
  })

  it('starts over from the password when the setup has expired', async() => {
    api.setupTwoFactor.mockResolvedValueOnce(setup(1)).mockResolvedValueOnce(setup(2))
    api.enableTwoFactor.mockRejectedValueOnce(Object.assign(new Error('expired'), { code: 410 }))
      .mockResolvedValueOnce({ data: { backupCodes: ['aaaaa-11111'] }})
    const wrapper = await render()
    await submit(wrapper, 'secret-password')
    await submit(wrapper, '123456')

    expect(wrapper.find('.qr-code').exists()).toBe(false)
    expect(wrapper.find('input').attributes('type')).toBe('password')

    await submit(wrapper, 'secret-password')
    await submit(wrapper, '123456')
    expect(api.enableTwoFactor).toHaveBeenLastCalledWith('c-2', '123456')
    expect(wrapper.text()).toContain('aaaaa-11111')
  })

  it('shows it as on when another session finished first', async() => {
    api.setupTwoFactor.mockResolvedValue(setup())
    api.enableTwoFactor.mockRejectedValue(Object.assign(new Error('gone'), { code: 410 }))
    const wrapper = await render()
    await submit(wrapper, 'secret-password')
    api.getTwoFactor.mockResolvedValue(status({ enabled: true, backupCodesLeft: 10 }))
    await submit(wrapper, '123456')

    expect(wrapper.find('.el-tag').classes()).toContain('el-tag--success')
    expect(wrapper.find('.qr-code').exists()).toBe(false)
  })

  it('asks for a code to turn it off, and shows the result', async() => {
    api.getTwoFactor.mockResolvedValueOnce(status({ enabled: true, backupCodesLeft: 9 }))
    api.disableTwoFactor.mockResolvedValue({})
    const wrapper = await render()
    expect(wrapper.text()).toContain('9')

    await submit(wrapper, 'aaaaa-11111')

    expect(api.disableTwoFactor).toHaveBeenCalledWith('aaaaa-11111')
    expect(wrapper.find('.el-tag').classes()).toContain('el-tag--info')
  })

  // "Off" would be a claim about an account nobody managed to read.
  it('says nothing about the account when the status could not be read', async() => {
    api.getTwoFactor.mockRejectedValue(new Error('network'))
    const wrapper = await render()
    expect(wrapper.find('.el-tag').exists()).toBe(false)
    expect(wrapper.find('form').exists()).toBe(false)
  })
})
