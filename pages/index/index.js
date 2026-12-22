const lessonUtils = require('../../utils/lessons')
const progress = require('../../utils/progress')
const audio = require('../../utils/audio')

Page({
  data: {
    lesson: null,
    dateLabel: '',
    totalCount: lessonUtils.lessons.length,
    completedCount: 0,
    taskCount: 0,
    progressPercent: 0,
    playingPhrase: -1,
    hideChinese: false,
  },

  onLoad() {
    this.loadLesson()
    // 云端数据到达后自动刷新（tabBar 页面常驻，不会重新 onLoad）
    this._offLessons = lessonUtils.onUpdated(() => this.loadLesson())
  },

  loadLesson() {
    const lesson = lessonUtils.getLatestLesson()
    if (!lesson) return
    const completedCount = progress.getCompletedCount(lesson.date, lesson.tasks.length)
    this.setData({
      lesson,
      dateLabel: lessonUtils.formatDate(lesson.date),
      totalCount: lessonUtils.lessons.length,
      completedCount,
      taskCount: lesson.tasks.length,
      progressPercent: Math.round((completedCount / lesson.tasks.length) * 100),
    })
  },

  onShow() {
    if (!this.data.lesson) return
    const completedCount = progress.getCompletedCount(this.data.lesson.date, this.data.lesson.tasks.length)
    this.setData({
      completedCount,
      progressPercent: Math.round((completedCount / this.data.lesson.tasks.length) * 100),
    })
  },

  onHide() {
    audio.stop()
  },

  onUnload() {
    audio.stop()
    if (this._offLessons) this._offLessons()
  },

  goLesson() {
    wx.navigateTo({ url: '/pages/lesson/lesson' })
  },

  goArchive() {
    wx.switchTab({ url: '/pages/archive/archive' })
  },

  togglePhrase(event) {
    const index = event.currentTarget.dataset.index
    const phrase = this.data.lesson.phrases[index]
    if (this.data.playingPhrase === index) {
      audio.stop()
      this.setData({ playingPhrase: -1 })
      return
    }
    const src = this.data.lesson.audioBase
      ? `${this.data.lesson.audioBase}/phrase-${index + 1}.mp3`
      : null
    if (!src) {
      wx.showToast({ title: '本课暂无音频', icon: 'none' })
      return
    }
    this.setData({ playingPhrase: index })
    audio.play(src, 'index', {
      onEnded: () => this.setData({ playingPhrase: -1 }),
      onError: () => {
        this.setData({ playingPhrase: -1 })
        wx.showToast({ title: '音频加载失败', icon: 'none' })
      },
    })
  },

  toggleChinese() {
    this.setData({ hideChinese: !this.data.hideChinese })
  },
})
