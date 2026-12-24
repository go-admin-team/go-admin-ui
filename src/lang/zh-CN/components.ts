/**
 * Text owned by the shared components in src/components.
 *
 * Grouped by component rather than by wording: a page reads its own strings out
 * of its own module, and these belong to whoever renders them wherever they are
 * mounted. Words that also appear on pages live in common.ts instead -- 搜索,
 * 重置, 刷新, 操作, 关闭, 暂无数据 and 加载中 are all read from there.
 *
 * Every Chinese value is byte-for-byte what the interface renders today (PRD R5).
 */
export default {
  proTable: {
    filters: '筛选',
    showResults: '查看结果',
    /** Label of the floating button that opens a page's toolbar on a phone. */
    pageActions: '页面操作',
    /** Toggle on the search panel, shown only when a filter is hidden by it. */
    expand: '展开',
    collapse: '收起'
  },
  cards: {
    collapse: '收起',
    more: '其余 {count} 项',
    // The arrow is part of the hint: it points at the gesture, so it travels
    // with the sentence rather than sitting in the template.
    swipeHint: '← 左滑操作',
    loadMore: '加载更多',
    noMore: '没有更多了'
  },
  iconSelect: {
    placeholder: '请输入图标名称'
  },
  rightPanel: {
    title: '系统布局配置'
  },
  // Shared by the sign-in page and the profile page
  twoFactor: {
    qrAlt: '两步验证二维码',
    scan: '使用身份验证器 App（如 Google Authenticator）扫描二维码，然后输入 App 显示的 6 位验证码。',
    manual: '无法扫描时，请在 App 中手动输入密钥：',
    backupHint: '两步验证已启用。请保存以下备用码：手机丢失时可用备用码登录，每个只能使用一次，关闭后不再显示。',
    download: '下载',
    saved: '我已保存'
  }
}
