<template>
  <svg
    class="qr-code"
    :viewBox="`0 0 ${size} ${size}`"
    role="img"
    :aria-label="$t('components.twoFactor.qrAlt')"
    shape-rendering="crispEdges"
  >
    <rect width="100%" height="100%" fill="#fff" />
    <path :d="path" fill="#000" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import qrcode from 'qrcode-generator'

/**
 * A QR code drawn in the browser.
 *
 * What it carries is a secret, so it must not be sent anywhere to be turned
 * into a picture. Black on white in both themes: several scanners cannot read
 * an inverted code.
 */
const props = defineProps<{ value: string }>()

/** Blank modules around the code. The standard asks for four. */
const QUIET = 4

const modules = computed(() => {
  // 0 picks the smallest version that fits
  const code = qrcode(0, 'M')
  code.addData(props.value)
  code.make()
  return code
})

const size = computed(() => modules.value.getModuleCount() + QUIET * 2)

const path = computed(() => {
  const count = modules.value.getModuleCount()
  let d = ''
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (modules.value.isDark(row, col)) d += `M${col + QUIET} ${row + QUIET}h1v1h-1z`
    }
  }
  return d
})
</script>

<style lang="scss" scoped>
.qr-code {
  display: block;
  width: 180px;
  height: 180px;
  border-radius: var(--ga-radius-sm);
}
</style>
