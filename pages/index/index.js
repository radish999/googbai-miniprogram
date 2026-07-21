const SITE_URL = 'https://googbai.baby'

Page({
  data: {
    url: SITE_URL,
  },

  onLoad(query) {
    // 支持通过分享/扫码带路径打开，例如 ?path=/about
    const path = query.path ? decodeURIComponent(query.path) : ''
    const hash = query.hash ? `#${decodeURIComponent(query.hash)}` : ''
    const url = path ? `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}${hash}` : SITE_URL
    this.setData({ url })
  },

  onWebViewLoad() {},

  onMessage(e) {
    console.log('web-view message', e.detail.data)
  },

  onError(e) {
    console.error('web-view error', e.detail)
    wx.showToast({
      title: '页面加载失败',
      icon: 'none',
    })
  },

  onShareAppMessage() {
    return {
      title: 'Googbai',
      path: '/pages/index/index',
    }
  },
})
