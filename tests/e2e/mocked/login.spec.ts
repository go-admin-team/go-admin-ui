import { test, expect, type Page } from '@playwright/test'
import { installLoginMocks, ADMIN_TOKEN, BACKUP_CODES, CAPTCHA_ANSWER, TOTP_ANSWER } from './fixtures'

/**
 * Signing in.
 *
 * 91% of the people who open this deployment land here, and until now nothing
 * executed it: every other spec starts by planting a cookie, which skips the
 * page entirely. The gap was invisible because the suite was green -- it was
 * green about everything except the one screen most visitors see.
 *
 * These tests deliberately do NOT call authenticate(). A token in the jar sends
 * the guard straight to '/', so a signed-in fixture cannot reach this page.
 */
test.describe('signing in', () => {
  test.beforeEach(async({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
  })

  test('the form arrives filled in, with a captcha to solve', async({ page }) => {
    const calls = await installLoginMocks(page)
    await page.goto('/#/login')

    // Demo credentials are pre-filled on purpose; the captcha is the only field
    // a visitor has to supply.
    await expect(page.locator('input[name=username]')).toHaveValue('admin')
    await expect(page.locator('input[name=password]')).toHaveValue('123456')
    await expect(page.locator('input[name=code]')).toHaveValue('')

    // Rendered, not merely requested: the page binds the payload to <img src>,
    // so a broken response leaves an element that exists but shows nothing.
    const image = page.locator('.captcha-img')
    await expect(image).toBeVisible()
    expect(await image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
    expect(calls.captcha).toBe(1)
  })

  test('clicking the captcha issues a new challenge', async({ page }) => {
    const calls = await installLoginMocks(page)
    await page.goto('/#/login')
    await expect(page.locator('.captcha-img')).toBeVisible()

    await page.locator('.captcha-wrap').click()
    await expect.poll(() => calls.captcha).toBe(2)

    // A refresh that reuses the previous id would look identical on screen and
    // fail on the server, so the id is what this checks.
    await page.locator('input[name=code]').fill(CAPTCHA_ANSWER)
    await page.locator('.submit-btn').click()
    await expect.poll(() => calls.lastLogin?.uuid).toBe('e2e-captcha-2')
  })

  test('the attempt carries the captcha id the image was issued under', async({ page }) => {
    const calls = await installLoginMocks(page)
    await page.goto('/#/login')
    await expect(page.locator('.captcha-img')).toBeVisible()

    await page.locator('input[name=code]').fill(CAPTCHA_ANSWER)
    await page.locator('.submit-btn').click()

    await expect.poll(() => calls.login).toBe(1)
    // Dropping uuid is the classic way this breaks: the request still looks
    // well-formed and the server rejects every attempt.
    expect(calls.lastLogin).toMatchObject({
      username: 'admin',
      password: '123456',
      code: CAPTCHA_ANSWER,
      uuid: 'e2e-captcha-1'
    })
  })

  test('a good attempt lands on the dashboard', async({ page }) => {
    const calls = await installLoginMocks(page)
    await page.goto('/#/login')
    await expect(page.locator('.captcha-img')).toBeVisible()

    await page.locator('input[name=code]').fill(CAPTCHA_ANSWER)
    await page.locator('.submit-btn').click()

    // Through the guard, which fetches the profile and builds the routes.
    await expect(page).toHaveURL(/#\/(dashboard)?$/)
    await expect(page.locator('.sidebar-container')).toBeVisible()

    // Exactly once each: the guard reads roles off the store after the first
    // call, so a second fetch would mean the session was rebuilt -- the shape
    // the 502 loop took, where a token survived a failed profile lookup.
    expect(calls.getinfo, 'profile fetched once').toBe(1)
    expect(calls.menurole, 'routes built once').toBe(1)
  })

  test('a redirect is honoured after signing in', async({ page }) => {
    await installLoginMocks(page)
    // The shape the guard produces when an unauthenticated visitor asks for a
    // page: next(`/login?redirect=${to.path}`).
    await page.goto('/#/login?redirect=/admin/sys-user')
    await expect(page.locator('.captcha-img')).toBeVisible()

    await page.locator('input[name=code]').fill(CAPTCHA_ANSWER)
    await page.locator('.submit-btn').click()

    await expect(page).toHaveURL(/#\/admin\/sys-user/)
  })

  test('a rejected attempt stays put and re-issues the captcha', async({ page }) => {
    const calls = await installLoginMocks(page)
    await page.goto('/#/login')
    await expect(page.locator('.captcha-img')).toBeVisible()

    await page.locator('input[name=code]').fill('0000')
    await page.locator('.submit-btn').click()

    await expect.poll(() => calls.login).toBe(1)
    // A spent captcha cannot be retried, so the page must fetch another one --
    // otherwise the second attempt fails for a reason the user cannot see.
    await expect.poll(() => calls.captcha).toBe(2)
    await expect(page).toHaveURL(/#\/login/)

    // And the button has to come back, or the form is dead after one mistake.
    await expect(page.locator('.submit-btn')).toBeEnabled()
    await expect(page.locator('.submit-btn')).toHaveText('登录')
  })
})

/**
 * The step after the password, for an account with two-factor authentication.
 */
test.describe('signing in with a second factor', () => {
  const passPassword = async(page: Page) => {
    await page.goto('/#/login?redirect=/admin/sys-user')
    await expect(page.locator('.captcha-img')).toBeVisible()
    await page.locator('input[name=code]').fill(CAPTCHA_ANSWER)
    await page.locator('.submit-btn').click()
    await expect(page.locator('input[name=otp]')).toBeVisible()
  }

  const enterCode = async(page: Page, code: string) => {
    await page.locator('input[name=otp]').fill(code)
    await page.locator('input[name=otp]').press('Enter')
  }

  test('the password alone does not sign in', async({ page, context }) => {
    const calls = await installLoginMocks(page, 'code')
    await passPassword(page)

    await expect(page).toHaveURL(/#\/login/)
    await expect(page.locator('input[name=password]')).toHaveCount(0)
    expect(calls.getinfo).toBe(0)
    expect((await context.cookies()).map(cookie => cookie.value)).not.toContain(ADMIN_TOKEN)
  })

  test('the code finishes it, and the redirect survives the extra step', async({ page }) => {
    const calls = await installLoginMocks(page, 'code')
    await passPassword(page)
    await enterCode(page, TOTP_ANSWER)

    await expect(page).toHaveURL(/#\/admin\/sys-user/)
    expect(calls.verify).toEqual([{ challenge: 'e2e-challenge-1', code: TOTP_ANSWER }])
  })

  test('a wrong code can be corrected without the password', async({ page }) => {
    const calls = await installLoginMocks(page, 'code')
    await passPassword(page)

    // Nothing typed: refused here, without spending one of the attempts
    await enterCode(page, '')
    await expect(page.locator('.el-form-item__error')).toBeVisible()
    expect(calls.verify).toEqual([])

    await enterCode(page, '000000')
    await expect(page.locator('input[name=otp]')).toHaveValue('')
    await expect(page.locator('input[name=otp]')).toBeFocused()

    await enterCode(page, TOTP_ANSWER)
    await expect(page).toHaveURL(/#\/admin\/sys-user/)
    expect(calls.login).toBe(1)
  })

  test('a backup code works in place of the app', async({ page }) => {
    const calls = await installLoginMocks(page, 'code')
    await passPassword(page)

    await page.locator('.step-switch').click()
    // Longer than six characters, which is where the app's code stops
    await enterCode(page, BACKUP_CODES[0])

    await expect(page).toHaveURL(/#\/admin\/sys-user/)
    expect(calls.verify[0].code).toBe(BACKUP_CODES[0])
  })

  test('a challenge that ran out goes back to the password, with a new captcha', async({ page }) => {
    const calls = await installLoginMocks(page, 'code')
    await passPassword(page)

    calls.challengeGone = true
    await enterCode(page, TOTP_ANSWER)

    await expect(page.locator('input[name=password]')).toBeVisible()
    await expect(page.locator('input[name=code]')).toHaveValue('')
    await expect(page.locator('.submit-btn')).toBeEnabled()
    await expect.poll(() => calls.captcha).toBe(2)
  })

  test('going back while the code is checked does not sign in later', async({ page, context }) => {
    const calls = await installLoginMocks(page, 'code')
    await passPassword(page)
    calls.holdVerify = true
    await enterCode(page, TOTP_ANSWER)
    await expect.poll(() => calls.verify.length).toBe(1)

    await page.locator('.step-links button').first().click()
    await expect(page.locator('input[name=password]')).toBeVisible()

    // Another attempt has got as far as its own second step when the first
    // one's token arrives
    await page.locator('input[name=code]').fill(CAPTCHA_ANSWER)
    await page.locator('.submit-btn').click()
    await expect(page.locator('input[name=otp]')).toBeVisible()
    const late = page.waitForResponse('**/api/v1/login/verify')
    calls.releaseVerify()
    await (await late).finished()

    expect((await context.cookies()).map(cookie => cookie.value)).not.toContain(ADMIN_TOKEN)
    await expect(page).toHaveURL(/#\/login/)
    expect(calls.getinfo).toBe(0)

    await enterCode(page, TOTP_ANSWER)
    await expect(page).toHaveURL(/#\/admin\/sys-user/)
    expect(calls.verify.at(-1)?.challenge).toBe('e2e-challenge-2')
  })

  test('recovers when the answer to a right code is lost', async({ page }) => {
    const calls = await installLoginMocks(page, 'code')
    await passPassword(page)
    calls.dropVerify = true
    await enterCode(page, TOTP_ANSWER)

    // Nobody can tell it from a code that never arrived, so it can be retried;
    // the server says the challenge is spent, and the password is next.
    await expect(page.locator('input[name=otp]')).toHaveValue('')
    await enterCode(page, TOTP_ANSWER)
    await expect(page.locator('input[name=password]')).toBeVisible()

    calls.challengeGone = false
    await page.locator('input[name=code]').fill(CAPTCHA_ANSWER)
    await page.locator('.submit-btn').click()
    await enterCode(page, TOTP_ANSWER)
    await expect(page).toHaveURL(/#\/admin\/sys-user/)
  })

  test('the page cannot be left while the backup codes are on their way', async({ page }) => {
    const calls = await installLoginMocks(page, 'setup')
    await passPassword(page)
    calls.holdVerify = true
    await enterCode(page, TOTP_ANSWER)

    await expect.poll(() => calls.verify.length).toBe(1)
    await expect(page.locator('.step-links button').first()).toBeDisabled()
    calls.releaseVerify()
    await expect(page.getByText(BACKUP_CODES[1])).toBeVisible()
  })

  test('a role that requires it sets it up on the way in', async({ page }) => {
    await installLoginMocks(page, 'setup')
    await passPassword(page)

    await expect(page.locator('.qr-code path')).toBeVisible()
    await expect(page.getByText('JBSW Y3DP EHPK 3PXP')).toBeVisible()
    // There are no backup codes to offer yet
    await expect(page.locator('.step-switch')).toHaveCount(0)

    await enterCode(page, TOTP_ANSWER)

    // Shown once, so nothing moves on until they are acknowledged
    await expect(page.getByText(BACKUP_CODES[1])).toBeVisible()
    await expect(page).toHaveURL(/#\/login/)
    await page.locator('.backup-codes__done').click()
    await expect(page).toHaveURL(/#\/admin\/sys-user/)
  })

  test('setting it up is reachable from top to bottom on a small phone', async({ page }) => {
    await installLoginMocks(page, 'setup')
    await page.setViewportSize({ width: 320, height: 568 })
    await passPassword(page)
    await expect(page.locator('.qr-code path')).toBeVisible()

    for (const part of ['.panel-title', '.qr-code', '.panel-tip']) {
      await page.locator(part).scrollIntoViewIfNeeded()
      await expect(page.locator(part)).toBeInViewport({ ratio: 1 })
    }
  })
})

/**
 * The same page on a phone.
 *
 * Its layout is two halves side by side: a terminal animation and the form.
 * Stacked, the terminal keeps its natural height -- eight lines of code, 493px
 * of a 812px screen -- and pushes the form, which is the only part with a job,
 * into the bottom third.
 */
test.describe('signing in on a phone', () => {
  const PHONE = { width: 375, height: 812 }

  test('the screen is the form', async({ page }) => {
    await installLoginMocks(page)
    await page.setViewportSize(PHONE)
    await page.goto('/#/login')
    await expect(page.locator('.captcha-img')).toBeVisible()

    // The decorative half is gone, and with it the second copy of the product
    // name -- the form already opens with it.
    await expect(page.locator('.stage')).toBeHidden()
    await expect(page.locator('.panel-title')).toBeVisible()

    const submit = (await page.locator('.submit-btn').boundingBox())!
    // Reachable rather than merely present: it sat 110px from the bottom edge
    // with the terminal above it, which on a real phone is under the browser's
    // own chrome.
    expect(submit.y + submit.height, 'the submit button sits too low')
      .toBeLessThan(PHONE.height - 180)

    // And the form still fits without scrolling.
    const scrolls = await page.evaluate(() =>
      document.documentElement.scrollHeight > document.documentElement.clientHeight
    )
    expect(scrolls, 'the login form scrolls').toBe(false)
  })

  test('the terminal is still there on a desktop', async({ page }) => {
    await installLoginMocks(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#/login')
    await expect(page.locator('.captcha-img')).toBeVisible()

    // It is the page's main visual where there is room for it.
    await expect(page.locator('.stage')).toBeVisible()
    await expect(page.locator('.term')).toBeVisible()
  })
})
