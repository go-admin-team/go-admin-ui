export default {
  subtitle: 'Log in to the console with an administrator account',
  // The field is 账号 in Chinese but binds to `username`, and Username is what
  // a browser password manager expects to see next to it.
  username: 'Username',
  usernamePlaceholder: 'Enter username',
  password: 'Password',
  passwordPlaceholder: 'Enter password',
  captcha: 'Captcha',
  captchaPlaceholder: 'Enter captcha',
  captchaRefresh: 'Click to refresh the captcha',
  submit: 'Login',
  submitting: 'Logging in',
  forgotPassword: 'Contact the system administrator to reset your password',
  terminalAlt: 'go-admin startup sequence',
  twoFactor: {
    subtitle: 'Two-factor authentication',
    code: 'Verification code',
    codePlaceholder: 'Enter the 6-digit code',
    backupCode: 'Backup code',
    backupPlaceholder: 'Enter a backup code',
    required: 'The code is required',
    submit: 'Verify',
    back: 'Back to login',
    useBackup: 'Use a backup code',
    useApp: 'Use the app',
    lost: 'If you cannot complete this step, ask the system administrator to reset two-factor authentication'
  },
  rules: {
    username: 'Username is required',
    password: 'Password is required',
    captcha: 'Captcha is required'
  }
}
