export default {
  title: 'Profile',
  username: 'Username',
  phone: 'Phone Number',
  email: 'Email',
  dept: 'Department',
  role: 'Roles',
  createdAt: 'Created',
  noRole: 'None',

  basic: 'Basic Information',
  tabs: {
    info: 'Basic Information',
    password: 'Change Password',
    twoFactor: 'Two-Factor Authentication'
  },

  info: {
    nickName: 'Nickname',
    phone: 'Phone Number',
    email: 'Email',
    sex: 'Gender',
    male: 'Male',
    female: 'Female',
    rules: {
      nickName: 'Nickname is required',
      emailRequired: 'Email is required',
      emailFormat: 'Enter a valid email address',
      phoneRequired: 'Phone number is required',
      phoneFormat: 'Enter a valid phone number'
    }
  },

  password: {
    old: 'Current Password',
    oldPlaceholder: 'Enter your current password',
    new: 'New Password',
    newPlaceholder: 'Enter new password',
    confirm: 'Confirm Password',
    confirmPlaceholder: 'Confirm new password',
    rules: {
      oldRequired: 'Current password is required',
      newRequired: 'New password is required',
      length: 'Must be between 6 and 20 characters',
      confirmRequired: 'Please confirm the password',
      mismatch: 'The two passwords do not match'
    }
  },

  twoFactor: {
    on: 'On',
    off: 'Off',
    codesLeft: 'No backup codes left | {count} backup code left | {count} backup codes left',
    onHint: 'Logging in takes a code from your authenticator app as well as your password. To move to another phone, turn this off and set it up again.',
    offHint: 'When this is on, logging in takes a 6-digit code from an authenticator app on your phone as well as your password.',
    required: 'Your role requires two-factor authentication. While it is off, you will be asked to set it up at your next login.',
    password: 'Password',
    passwordPlaceholder: 'Enter your login password',
    code: 'Verification code',
    codePlaceholder: 'Enter the 6-digit code',
    anyCodePlaceholder: 'Enter a verification code or a backup code',
    setup: 'Set up',
    enable: 'Turn on',
    disable: 'Turn off',
    enabled: 'Two-factor authentication is on',
    disabled: 'Two-factor authentication is off',
    rules: {
      password: 'Password is required',
      code: 'The code is required'
    }
  },

  avatar: {
    hint: 'Click to upload an avatar',
    upload: 'Upload',
    submit: 'Submit',
    dialogTitle: 'Change Avatar',
    wrongType: 'Unsupported file type. Please upload an image, such as JPG or PNG.'
  },

  save: 'Save',
  close: 'Close'
}
