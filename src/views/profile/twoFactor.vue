<template>
  <div v-loading="loading" class="two-factor">
    <BackupCodes v-if="backupCodes.length" :codes="backupCodes" @done="finish" />

    <template v-else-if="status">
      <p class="two-factor__status">
        <el-tag :type="status.enabled ? 'success' : 'info'">
          {{ $t(status.enabled ? 'profile.twoFactor.on' : 'profile.twoFactor.off') }}
        </el-tag>
        <span v-if="status.enabled">{{ $t('profile.twoFactor.codesLeft', { count: status.backupCodesLeft }, status.backupCodesLeft) }}</span>
      </p>
      <p class="two-factor__hint">{{ $t(status.enabled ? 'profile.twoFactor.onHint' : 'profile.twoFactor.offHint') }}</p>
      <p v-if="status.required" class="two-factor__hint">{{ $t('profile.twoFactor.required') }}</p>

      <EnrollSecret v-if="secret" :secret="secret" />

      <el-form ref="formRef" :model="form" :rules="rules" label-width="auto" @submit.prevent="submit">
        <!-- The password first, then the code. Two items and not one with a
             changing type, so that a browser does not offer the password for
             the code. -->
        <el-form-item v-if="step === 'password'" key="password" :label="$t('profile.twoFactor.password')" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            autocomplete="current-password"
            :placeholder="$t('profile.twoFactor.passwordPlaceholder')"
          />
        </el-form-item>
        <el-form-item v-else key="code" :label="$t('profile.twoFactor.code')" prop="code">
          <el-input
            v-model="form.code"
            name="otp"
            autocomplete="one-time-code"
            :maxlength="step === 'enable' ? 6 : 20"
            :placeholder="$t(step === 'enable' ? 'profile.twoFactor.codePlaceholder' : 'profile.twoFactor.anyCodePlaceholder')"
          />
        </el-form-item>
        <el-form-item>
          <el-button v-if="step === 'disable'" type="danger" native-type="submit" :loading="submitting">
            {{ $t('profile.twoFactor.disable') }}
          </el-button>
          <el-button v-else type="primary" native-type="submit" :loading="submitting">
            {{ $t(step === 'enable' ? 'profile.twoFactor.enable' : 'profile.twoFactor.setup') }}
          </el-button>
          <el-button v-if="step === 'enable'" :disabled="submitting" @click="secret = undefined">{{ $t('common.cancel') }}</el-button>
        </el-form-item>
      </el-form>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { FormInstance, FormRules } from 'element-plus'

import BackupCodes from '@/components/TwoFactor/BackupCodes.vue'
import EnrollSecret from '@/components/TwoFactor/EnrollSecret.vue'
import { CHALLENGE_GONE, disableTwoFactor, enableTwoFactor, getTwoFactor, setupTwoFactor } from '@/api/two-factor'
import type { TwoFactorSetup, TwoFactorStatus } from '@/api/two-factor'
import { msgSuccess } from '@/utils/message'
import { asReportedError } from '@/utils/request'

const { t } = useI18n()

const status = ref<TwoFactorStatus>()
const loading = ref(false)

const load = async() => {
  loading.value = true
  try {
    status.value = (await getTwoFactor()).data
  } catch {
    // Already reported; the tab stays empty rather than claiming "off"
  } finally {
    loading.value = false
  }
}
onMounted(load)

const formRef = ref<FormInstance>()
const form = reactive({ password: '', code: '' })
const submitting = ref(false)
const secret = ref<TwoFactorSetup>()
const backupCodes = ref<string[]>([])

const step = computed(() => {
  if (status.value?.enabled) return 'disable'
  return secret.value ? 'enable' : 'password'
})

const rules = computed<FormRules>(() => ({
  password: [{ required: true, trigger: 'submit', message: t('profile.twoFactor.rules.password') }],
  code: [{ required: true, trigger: 'submit', message: t('profile.twoFactor.rules.code') }]
}))

const steps = {
  password: async() => {
    secret.value = (await setupTwoFactor(form.password)).data
  },
  enable: async() => {
    if (!secret.value) return
    backupCodes.value = (await enableTwoFactor(secret.value.challenge, form.code.trim())).data?.backupCodes ?? []
    secret.value = undefined
    msgSuccess(t('profile.twoFactor.enabled'))
  },
  disable: async() => {
    await disableTwoFactor(form.code.trim())
    msgSuccess(t('profile.twoFactor.disabled'))
    await load()
  }
}

const submit = async() => {
  if (submitting.value || !await formRef.value?.validate().catch(() => false)) return

  submitting.value = true
  try {
    await steps[step.value]()
  } catch(error) {
    // Already reported. This secret can no longer be confirmed, or somebody
    // turned the second factor on meanwhile: read which, and start over.
    if (asReportedError(error).code === CHALLENGE_GONE) {
      secret.value = undefined
      await load()
    }
  } finally {
    form.password = ''
    form.code = ''
    submitting.value = false
  }
}

const finish = () => {
  backupCodes.value = []
  void load()
}
</script>

<style lang="scss" scoped>
.two-factor {
  max-width: 460px;
  min-height: 120px;
}

.two-factor__status {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 12px;
  color: var(--ga-text-2);
}

.two-factor__hint {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ga-text-2);
}
</style>
