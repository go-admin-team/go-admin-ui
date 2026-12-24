export default {
  proTable: {
    filters: 'Filters',
    showResults: 'Show Results',
    pageActions: 'Page actions',
    expand: 'Expand',
    collapse: 'Collapse'
  },
  cards: {
    collapse: 'Collapse',
    more: '{count} more',
    swipeHint: '← Swipe for actions',
    loadMore: 'Load more',
    noMore: 'No more items'
  },
  iconSelect: {
    placeholder: 'Enter icon name'
  },
  rightPanel: {
    // Kept distinct from layout.settings.title ('页面设置' / 'Page Settings'):
    // the two headings are different strings in Chinese and translating them
    // to the same English would hide that.
    title: 'System Layout Settings'
  },
  // Shared by the sign-in page and the profile page
  twoFactor: {
    qrAlt: 'Two-factor authentication QR code',
    scan: 'Scan the QR code with an authenticator app, such as Google Authenticator, then enter the 6-digit code it shows.',
    manual: 'Cannot scan it? Enter this key in the app instead:',
    backupHint: 'Two-factor authentication is on. Save these backup codes: each one signs you in once if you lose your phone. They will not be shown again.',
    download: 'Download',
    saved: 'I have saved them'
  }
}
