const SITE_URL = 'https://googbai.baby'

Page({
  data: {
    url: SITE_URL,
    failed: false,
    errorMessage: 'web-view 加载失败，多半是业务域名未配置或域名未备案。',
  },

  onLoad(query) {
    const path = query.path ? decodeURIComponent(query.path) : ''
    const hash = query.hash ? `#${decodeURIComponent(query.hash)}` : ''
    const url = path
      ? `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}${hash}`
      : SITE_URL
    this.setData({ url, failed: false })
  },

  onWebViewLoad() {
    this.setData({ failed: false })
  },

  onMessage(e) {
    console.log('web-view message', e.detail.data)
  },

  onError(e) {
    console.error('web-view error', e.detail)
    const detail = (e.detail && (e.detail.errMsg || e.detail.fullUrl)) || ''
    this.setData({
      failed: true,
      errorMessage: detail
        ? `加载失败：${detail}`
        : 'web-view 加载失败，多半是业务域名未配置或域名未备案。',
    })
  },

  retry() {
    const { url } = this.data
    this.setData({ failed: true, url: '' })
    setTimeout(() => {
      this.setData({ failed: false, url })
    }, 50)
  },

  copyLink() {
    wx.setClipboardData({
      data: SITE_URL,
      success() {
        wx.showToast({ title: '已复制链接', icon: 'success' })
      },
    })
  },

  onShareAppMessage() {
    return {
      title: 'Googbai',
      path: '/pages/index/index',
    }
  },
})
