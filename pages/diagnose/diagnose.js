const config = require('../../config.js')
const audio = require('../../utils/audio.js')

const TEST_FILE = 'daily-conversation-2026-12-20/dialogue-1.mp3'

Page({
  data: {
    env: config.CLOUD_ENV,
    url: audio.cdnUrl(TEST_FILE),
    logs: [],
  },

  log(title, detail) {
    const logs = this.data.logs.slice()
    logs.push({ title, detail: String(detail || '') })
    this.setData({ logs })
  },

  onLoad() {
    this.log('云环境', config.CLOUD_ENV)
    this.log('测试URL', this.data.url)
  },

  testPlay() {
    this.log('开始播放', '点击后请听是否有声音')
    audio.play(TEST_FILE, 'diagnose', {
      onPlay: () => this.log('结果', '✅ onPlay 触发，正在播放'),
      onEnded: () => this.log('结果', '✅ 播放完成'),
      onError: (err) => this.log('结果', '❌ 失败: ' + JSON.stringify(err && err.errMsg || err)),
    })
  },

  clearLogs() {
    this.setData({ logs: [] })
  },
})
