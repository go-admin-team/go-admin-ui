/**
 * The sign-in page.
 *
 * Every Chinese value is byte-for-byte what the interface renders today (PRD
 * R5), down to the punctuation -- the e2e suite asserts on these strings and is
 * not being touched.
 *
 * The ICP filing number in the page footer is deliberately absent: it is a legal
 * registration identifier, not interface copy, so it stays in the template.
 */
export default {
  subtitle: '使用管理员账号登录控制台',
  username: '账号',
  usernamePlaceholder: '请输入账号',
  password: '密码',
  passwordPlaceholder: '请输入密码',
  captcha: '验证码',
  captchaPlaceholder: '请输入验证码',
  captchaRefresh: '点击刷新验证码',
  submit: '登录',
  submitting: '登录中',
  forgotPassword: '忘记密码请联系系统管理员重置',
  /** Alt text for the terminal illustration that carries the left half. */
  terminalAlt: 'go-admin 启动过程示意',
  /** The step after the password, for accounts with two-factor authentication. */
  twoFactor: {
    subtitle: '两步验证',
    code: '验证码',
    codePlaceholder: '请输入 6 位验证码',
    backupCode: '备用码',
    backupPlaceholder: '请输入备用码',
    required: '验证码不能为空',
    submit: '验证',
    back: '返回登录',
    useBackup: '使用备用码',
    useApp: '使用验证码',
    lost: '无法完成验证请联系系统管理员解除两步验证'
  },
  rules: {
    username: '用户名不能为空',
    password: '密码不能为空',
    captcha: '验证码不能为空'
  }
}
