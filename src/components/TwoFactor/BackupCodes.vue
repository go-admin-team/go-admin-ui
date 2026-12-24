<template>
  <div class="backup-codes">
    <p class="backup-codes__text">{{ $t('components.twoFactor.backupHint') }}</p>
    <ul class="backup-codes__list">
      <li v-for="code in codes" :key="code"><code>{{ code }}</code></li>
    </ul>
    <div class="backup-codes__actions">
      <el-button @click="download">{{ $t('components.twoFactor.download') }}</el-button>
      <el-button type="primary" class="backup-codes__done" @click="$emit('done')">
        {{ $t('components.twoFactor.saved') }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ codes: string[] }>()
defineEmits<{ done: [] }>()

/**
 * A file rather than the clipboard: navigator.clipboard does not exist on a
 * page served over plain http, which is how many intranet deployments run.
 */
const download = () => {
  const url = URL.createObjectURL(new Blob([props.codes.join('\n') + '\n'], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'go-admin-backup-codes.txt'
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<style lang="scss" scoped>
.backup-codes__text {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ga-text-2);
}

.backup-codes__list {
  display: grid;
  grid-template-columns: repeat(2, max-content);
  gap: 8px 28px;
  margin: 0 0 18px;
  padding: 14px 16px;
  list-style: none;
  border: 1px solid var(--ga-border-light);
  border-radius: var(--ga-radius-sm);
  color: var(--ga-text-1);
}
</style>
