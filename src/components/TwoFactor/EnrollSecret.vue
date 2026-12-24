<template>
  <div class="enroll-secret">
    <p class="enroll-secret__text">{{ $t('components.twoFactor.scan') }}</p>
    <QrCode :value="secret.uri" class="enroll-secret__qr" />
    <p class="enroll-secret__text">{{ $t('components.twoFactor.manual') }}</p>
    <code class="enroll-secret__key">{{ grouped }}</code>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import QrCode from './QrCode.vue'
import type { TwoFactorSecret } from '@/api/two-factor'

const props = defineProps<{ secret: TwoFactorSecret }>()

/** In fours, because it is read off one screen and typed into another. */
const grouped = computed(() => props.secret.secret.match(/.{1,4}/g)?.join(' ') ?? '')
</script>

<style lang="scss" scoped>
.enroll-secret__text {
  margin: 0 0 10px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ga-text-2);
}

.enroll-secret__qr {
  margin-bottom: 12px;
}

.enroll-secret__key {
  display: block;
  margin-bottom: 18px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ga-text-1);
}
</style>
