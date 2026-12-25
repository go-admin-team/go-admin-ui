import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { authenticate, installApiMocks, userInfo } from './fixtures'

/**
 * The front end and the backend are released separately. The settings for the
 * second factor are offered only where the backend says it has one.
 */
const openRoleForm = async(page: Page) => {
  await page.goto('/#/admin/sys-role')
  await page.getByRole('row', { name: /普通角色/ }).getByRole('button', { name: '修改' }).click()
  const dialog = page.getByRole('dialog').filter({ hasText: '修改角色' })
  await expect(dialog).toBeVisible()
  return dialog
}

test.describe('two-factor settings follow the backend', () => {
  test.beforeEach(async({ context }) => {
    await authenticate(context)
  })

  test('offered by a backend that has them', async({ page }) => {
    await installApiMocks(page)
    await page.goto('/#/profile')
    await expect(page.getByRole('tab', { name: '两步验证' })).toBeVisible()

    const dialog = await openRoleForm(page)
    await expect(dialog.getByText('强制两步验证')).toBeVisible()
    await expect(dialog.getByText('下次登录时生效')).toBeVisible()
  })

  test('absent with an earlier backend, which still works', async({ page }) => {
    const { calls } = await installApiMocks(page)
    const data = { ...userInfo.data, capabilities: undefined }
    await page.route('**/api/v1/getinfo*', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 200, data })
    }))
    const asked: string[] = []
    page.on('request', request => {
      if (request.url().includes('/api/v1/user/two-factor')) asked.push(request.url())
    })

    await page.goto('/#/profile')
    await expect(page.getByRole('tab', { name: '修改密码' })).toBeVisible()
    await expect(page.getByRole('tab', { name: '两步验证' })).toHaveCount(0)

    const dialog = await openRoleForm(page)
    await expect(dialog.getByText('强制两步验证')).toHaveCount(0)
    await dialog.getByRole('button', { name: '确 定' }).click()
    await expect.poll(() => calls.role.update).toBe(1)
    expect(asked).toEqual([])
  })
})
