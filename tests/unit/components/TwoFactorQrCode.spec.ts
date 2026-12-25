import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import qrcode from 'qrcode-generator'
import QrCode from '@/components/TwoFactor/QrCode.vue'

/**
 * The code is drawn from a list of modules, so what can go wrong is the
 * drawing: a transposed axis or a missing margin still looks like a QR code and
 * does not scan.
 */
const uri = 'otpauth://totp/go-admin:admin?secret=JBSWY3DPEHPK3PXP&issuer=go-admin'

describe('TwoFactor/QrCode', () => {
  it('draws every dark module at its own place, inside a four-module margin', () => {
    const expected = qrcode(0, 'M')
    expected.addData(uri)
    expected.make()
    const count = expected.getModuleCount()

    const wrapper = mount(QrCode, { props: { value: uri }})
    const drawn = new Set(
      [...wrapper.find('path').attributes('d')!.matchAll(/M(\d+) (\d+)h1v1h-1z/g)]
        .map(([, x, y]) => `${Number(y) - 4},${Number(x) - 4}`)
    )

    expect(wrapper.attributes('viewBox')).toBe(`0 0 ${count + 8} ${count + 8}`)
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        expect(drawn.has(`${row},${col}`), `row ${row}, column ${col}`).toBe(expected.isDark(row, col))
      }
    }
  })
})
