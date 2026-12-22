const config = require('./config.js')
const lessonUtils = require('./utils/lessons.js')

App({
  globalData: {
    cloudReady: false,
    lessonsVersion: '',
  },

  onLaunch() {
    if (!wx.cloud) {
      console.warn('[Daily English] 当前基础库不支持 wx.cloud，将使用包内课程数据')
      return
    }
    if (config.CLOUD_ENV) {
      wx.cloud.init({ env: config.CLOUD_ENV, traceUser: false })
      this.globalData.cloudReady = true
    }
    // 课程数据走云函数，发布新内容只需重新部署云函数，无需发小程序版本
    lessonUtils.refreshLessons().then((ok) => {
      if (ok) this.globalData.lessonsVersion = lessonUtils.getVersion()
    })
  },
})
