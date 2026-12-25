<template>
  <BackupCodes v-if="backupCodes.length" :codes="backupCodes" @done="$emit('done')" />

  <el-form
    v-else
    ref="formRef"
    v-loading="loadingSecret"
    :model="form"
    :rules="rules"
    label-position="top"
    @submit.prevent="submit"
  >
    <EnrollSecret v-if="secret" :secret="secret" />

    <el-form-item :label="$t(useBackup ? 'login.twoFactor.backupCode' : 'login.twoFactor.code')" prop="code">
      <el-input
        ref="codeRef"
        v-model="form.code"
        name="otp"
        size="large"
        autocomplete="one-time-code"
        :inputmode="useBackup ? 'text' : 'numeric'"
        :maxlength="useBackup ? 20 : 6"
        :placeholder="$t(useBackup ? 'login.twoFactor.backupPlaceholder' : 'login.twoFactor.codePlaceholder')"
        :prefix-icon="Key"
      />
    </el-form-item>

    <el-button native-type="submit" :loading="submitting" size="large" class="submit-btn">
      {{ submitting ? $t('login.submitting') : $t('login.twoFactor.submit') }}
    </el-button>

    <div class="step-links">
      <!-- A code that sets it up is answered with the backup codes, once. Leaving
           while it is being checked could lose them. -->
      <el-button link :disabled="submitting && challenge.setupRequired" @click="$emit('back')">{{ $t('login.twoFactor.back') }}</el-button>
      <!-- An account being enrolled has no backup codes yet -->
      <el-button v-if="!challenge.setupRequired" link class="step-switch" @click="toggleBackup">
        {{ $t(useBackup ? 'login.twoFactor.useApp' : 'login.twoFactor.useBackup') }}
      </el-button>
    </div>
  </el-form>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Key } from '@element-plus/icons-vue'
import type { FormInstance, FormRules, InputInstance } from 'element-plus'

import BackupCodes from '@/components/TwoFactor/BackupCodes.vue'
import EnrollSecret from '@/components/TwoFactor/EnrollSecret.vue'
import { CHALLENGE_GONE, enrollLogin } from '@/api/two-factor'
import type { LoginChallenge, TwoFactorSecret } from '@/api/two-factor'
import { StaleSignIn, useUserStore } from '@/stores/user'
import { asReportedError } from '@/utils/request'

/**
 * The second step of signing in, after the password was accepted.
 *
 * `done` means a token is in the store. `back` means this challenge is finished
 * with, by choice or because the server no longer accepts it, and the password
 * has to be typed again.
 */
const props = defineProps<{ challenge: LoginChallenge }>()
const emit = defineEmits<{ done: [], back: [] }>()

const { t } = useI18n()

const formRef = ref<FormInstance>()
const codeRef = ref<InputInstance>()
const form = reactive({ code: '' })
const useBackup = ref(false)
const submitting = ref(false)

const rules = computed<FormRules>(() => ({
  code: [{ required: true, trigger: 'submit', message: t('login.twoFactor.required') }]
}))

const clearCode = async() => {
  form.code = ''
  await nextTick()
  codeRef.value?.focus()
}

const toggleBackup = () => {
  useBackup.value = !useBackup.value
  formRef.value?.clearValidate()
  void clearCode()
}

// ── Setting it up, when the role requires it ──────────────────────
const secret = ref<TwoFactorSecret>()
const loadingSecret = ref(props.challenge.setupRequired)
const backupCodes = ref<string[]>([])

onMounted(async() => {
  if (props.challenge.setupRequired) {
    try {
      secret.value = (await enrollLogin(props.challenge.challenge)).data
    } catch {
      // Already reported, and without a secret there is nothing to do here
      emit('back')
      return
    }
    loadingSecret.value = false
  }
  codeRef.value?.focus()
})

const submit = async() => {
  if (submitting.value || !await formRef.value?.validate().catch(() => false)) return

  submitting.value = true
  try {
    backupCodes.value = await useUserStore().verifyLogin(props.challenge.challenge, form.code.trim())
    // They are shown this once, so the page waits for the user to save them
    if (!backupCodes.value.length) emit('done')
  } catch(error) {
    submitting.value = false
    if (error instanceof StaleSignIn) return
    if (asReportedError(error).code === CHALLENGE_GONE) emit('back')
    else void clearCode()
  }
}
</script>

<style lang="scss" scoped>
.step-links {
  display: flex;
  justify-content: space-between;
  margin-top: 16px;
}
</style>
