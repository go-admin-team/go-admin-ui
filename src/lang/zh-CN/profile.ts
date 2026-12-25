/**
 * The account pages: the summary card, the two tabs, and the avatar cropper.
 *
 * Every Chinese value is byte-for-byte what the interface renders today, except
 * one that was not: the email rule used to read `'请输入正确的邮箱地址`, with a
 * stray leading apostrophe that reached the screen. It was carried across as-is
 * during the migration and corrected afterwards, so that the change to the
 * wording and the change to where the wording lives stayed separate.
 */
export default {
  title: '个人信息',
  username: '用户名称',
  phone: '手机号码',
  email: '用户邮箱',
  dept: '所属部门',
  role: '所属角色',
  createdAt: '创建日期',
  noRole: '暂无',

  basic: '基本资料',
  tabs: {
    info: '基本资料',
    password: '修改密码',
    twoFactor: '两步验证'
  },

  info: {
    nickName: '用户昵称',
    phone: '手机号码',
    email: '邮箱',
    sex: '性别',
    male: '男',
    female: '女',
    rules: {
      nickName: '用户昵称不能为空',
      emailRequired: '邮箱地址不能为空',
      emailFormat: '请输入正确的邮箱地址',
      phoneRequired: '手机号码不能为空',
      phoneFormat: '请输入正确的手机号码'
    }
  },

  password: {
    old: '旧密码',
    oldPlaceholder: '请输入旧密码',
    new: '新密码',
    newPlaceholder: '请输入新密码',
    confirm: '确认密码',
    confirmPlaceholder: '请确认密码',
    rules: {
      oldRequired: '旧密码不能为空',
      newRequired: '新密码不能为空',
      length: '长度在 6 到 20 个字符',
      confirmRequired: '确认密码不能为空',
      mismatch: '两次输入的密码不一致'
    }
  },

  twoFactor: {
    on: '已启用',
    off: '未启用',
    codesLeft: '剩余 {count} 个备用码',
    onHint: '登录时除密码外还需输入身份验证器 App 中的验证码。更换手机时，请先停用再重新设置。',
    offHint: '启用后，登录时除密码外还需输入手机身份验证器 App 中的 6 位验证码。',
    required: '您的角色要求使用两步验证，未启用时将在下次登录时设置。',
    password: '登录密码',
    passwordPlaceholder: '请输入登录密码',
    code: '验证码',
    codePlaceholder: '请输入 6 位验证码',
    anyCodePlaceholder: '请输入验证码或备用码',
    setup: '开始设置',
    enable: '启用',
    disable: '停用',
    enabled: '两步验证已启用',
    disabled: '两步验证已停用',
    rules: {
      password: '登录密码不能为空',
      code: '验证码不能为空'
    }
  },

  avatar: {
    hint: '点击上传头像',
    upload: '上传',
    submit: '提 交',
    dialogTitle: '修改头像',
    wrongType: '文件格式错误，请上传图片类型,如：JPG，PNG后缀的文件。'
  },

  save: '保存',
  close: '关闭'
}
