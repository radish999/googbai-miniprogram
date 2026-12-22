const lessonUtils = require('../../utils/lessons')
const progress = require('../../utils/progress')
const audio = require('../../utils/audio')

const recorderManager = wx.getRecorderManager()

Page({
  data: {
    lesson: null,
    dateLabel: '',
    activeTab: 'conversation',
    hideChinese: false,

    playingDialogue: false,
    activeTurn: -1,
    rateIndex: 2,
    rates: [0.85, 0.9, 1, 1.15],

    playingPhrase: -1,
    recordingPrompt: -1,
    recordingReview: false,

    completedCount: 0,
    taskCount: 0,
    progressPercent: 0,
    showReview: false,
  },

  onLoad(query) {
    this._date = query && query.date ? query.date : ''
    this.loadLesson()
    this.bindRecorderEvents()
    // 云端新增课程到达后，同一页面自动刷新内容
    this._offLessons = lessonUtils.onUpdated(() => this.loadLesson())
  },

  loadLesson() {
    const lesson = this._date
      ? lessonUtils.getLessonByDate(this._date)
      : lessonUtils.getLatestLesson()
    if (!lesson) return
    const taskCount = lesson.tasks.length
    const completedCount = progress.getCompletedCount(lesson.date, taskCount)
    wx.setNavigationBarTitle({ title: lesson.chineseTitle || lesson.title })
    this.setData({
      lesson,
      dateLabel: lessonUtils.formatDate(lesson.date),
      taskCount,
      completedCount,
      progressPercent: Math.round((completedCount / taskCount) * 100),
      showReview: Boolean(lesson.review),
    })
  },

  onShow() {
    if (!this.data.lesson) return
    const completedCount = progress.getCompletedCount(this.data.lesson.date, this.data.taskCount)
    this.setData({
      completedCount,
      progressPercent: Math.round((completedCount / this.data.taskCount) * 100),
    })
  },

  onHide() {
    audio.stop()
  },

  onUnload() {
    audio.stop()
    if (this._offLessons) this._offLessons()
    try { recorderManager.stop() } catch (error) { /* 未录音时忽略 */ }
  },

  bindRecorderEvents() {
    recorderManager.onStop((res) => {
      if (!this.data.lesson) return
      const date = this.data.lesson.date
      const attemptId = this.pendingAttemptId || 'prompt'
      progress.addRecording(date, attemptId)
      progress.markTaskDone(date, 2)
      this.setData({
        recordingPrompt: -1,
        recordingReview: false,
        completedCount: progress.getCompletedCount(date, this.data.taskCount),
        progressPercent: Math.round((progress.getCompletedCount(date, this.data.taskCount) / this.data.taskCount) * 100),
      })
      const playback = wx.createInnerAudioContext()
      playback.src = res.tempFilePath
      playback.onError(() => {
        try { playback.destroy() } catch (error) { /* 忽略 */ }
      })
      playback.onEnded(() => {
        try { playback.destroy() } catch (error) { /* 忽略 */ }
      })
      playback.play()
      wx.showToast({ title: '录音已保存', icon: 'success' })
    })
    recorderManager.onError(() => {
      this.setData({ recordingPrompt: -1, recordingReview: false })
      wx.showToast({ title: '录音失败，请重试', icon: 'none' })
    })
  },

  switchTab(event) {
    const tab = event.currentTarget.dataset.tab
    audio.stop()
    this.setData({ activeTab: tab, playingDialogue: false, activeTurn: -1, playingPhrase: -1 })
  },

  toggleChinese() {
    this.setData({ hideChinese: !this.data.hideChinese })
  },

  playDialogue() {
    const { lesson, playingDialogue } = this.data
    if (playingDialogue) {
      audio.stop()
      this.setData({ playingDialogue: false, activeTurn: -1 })
      return
    }
    if (!lesson.audioBase) {
      wx.showToast({ title: '本课暂无对话音频', icon: 'none' })
      this.playDialogueByTTS()
      return
    }
    this.setData({ playingDialogue: true })
    this.playTurn(0)
  },

  playTurn(index) {
    const { lesson } = this.data
    const turns = lesson.dialogue
    if (index >= turns.length) {
      this.setData({ playingDialogue: false, activeTurn: -1 })
      progress.markTaskDone(lesson.date, 0)
      this.refreshProgress()
      return
    }
    this.setData({ activeTurn: index })
    const src = `${lesson.audioBase}/dialogue-${index + 1}.mp3`
    audio.play(src, 'dialogue', {
      onEnded: () => this.playTurn(index + 1),
      onError: () => {
        this.setData({ playingDialogue: false, activeTurn: -1 })
        wx.showToast({ title: '音频加载失败', icon: 'none' })
      },
    })
  },

  playDialogueByTTS() {
    // 无预生成音频时，逐句弹出文字供跟读
    const { lesson } = this.data
    wx.showModal({
      title: '逐句跟读',
      content: lesson.dialogue[0].line,
      confirmText: '下一句',
      cancelText: '关闭',
      success: (res) => {
        if (res.confirm) this.readDialogueStep(1)
      },
    })
  },

  readDialogueStep(index) {
    const { lesson } = this.data
    if (index >= lesson.dialogue.length) {
      progress.markTaskDone(lesson.date, 0)
      this.refreshProgress()
      wx.showToast({ title: '跟读完成', icon: 'success' })
      return
    }
    wx.showModal({
      title: `第 ${index + 1} / ${lesson.dialogue.length} 句`,
      content: lesson.dialogue[index].line,
      confirmText: '下一句',
      cancelText: '关闭',
      success: (res) => {
        if (res.confirm) this.readDialogueStep(index + 1)
      },
    })
  },

  playSingleTurn(event) {
    const index = event.currentTarget.dataset.index
    const { lesson } = this.data
    if (!lesson.audioBase) {
      wx.showToast({ title: '本课暂无音频', icon: 'none' })
      return
    }
    const src = `${lesson.audioBase}/dialogue-${index + 1}.mp3`
    audio.play(src, 'single', {
      onEnded: () => this.setData({ activeTurn: -1 }),
      onError: () => wx.showToast({ title: '音频加载失败', icon: 'none' }),
    })
    this.setData({ activeTurn: index })
  },

  changeRate() {
    const rates = this.data.rates
    const nextIndex = (this.data.rateIndex + 1) % rates.length
    this.setData({ rateIndex: nextIndex })
    audio.setRate(rates[nextIndex])
  },

  togglePhrase(event) {
    const index = event.currentTarget.dataset.index
    const { lesson, playingPhrase } = this.data
    if (playingPhrase === index) {
      audio.stop()
      this.setData({ playingPhrase: -1 })
      return
    }
    if (!lesson.audioBase) {
      wx.showToast({ title: '本课暂无音频', icon: 'none' })
      return
    }
    const src = `${lesson.audioBase}/phrase-${index + 1}.mp3`
    this.setData({ playingPhrase: index })
    audio.play(src, 'phrase', {
      onEnded: () => {
        this.setData({ playingPhrase: -1 })
        progress.markTaskDone(lesson.date, 1)
        this.refreshProgress()
      },
      onError: () => {
        this.setData({ playingPhrase: -1 })
        wx.showToast({ title: '音频加载失败', icon: 'none' })
      },
    })
  },

  playPronunciation() {
    const { lesson } = this.data
    if (!lesson.audioBase) {
      wx.showToast({ title: '本课暂无音频', icon: 'none' })
      return
    }
    audio.play(`${lesson.audioBase}/pronunciation.mp3`, 'pronunciation', {
      onError: () => wx.showToast({ title: '音频加载失败', icon: 'none' }),
    })
  },

  playPrompt(event) {
    const index = event.currentTarget.dataset.index
    const { lesson } = this.data
    if (!lesson.audioBase) {
      wx.showToast({ title: '本课暂无音频', icon: 'none' })
      return
    }
    audio.play(`${lesson.audioBase}/prompt-${index + 1}.mp3`, 'prompt', {
      onError: () => wx.showToast({ title: '音频加载失败', icon: 'none' }),
    })
  },

  toggleRecord(event) {
    const dataset = event.currentTarget.dataset
    const isReview = dataset.index === 'review'
    const index = isReview ? null : Number(dataset.index)
    const isRecording = isReview ? this.data.recordingReview : this.data.recordingPrompt === index
    if (isRecording) {
      this.stopRecording()
    } else {
      this.startRecording({ currentTarget: { dataset: { index } } })
    }
  },

  startRecording(event) {
    const index = event ? event.currentTarget.dataset.index : null
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.record'] === false) {
          wx.showModal({
            title: '需要麦克风权限',
            content: '请在设置中允许录音，才能练习口语。',
            confirmText: '去设置',
            success: (modal) => {
              if (modal.confirm) wx.openSetting()
            },
          })
          return
        }
        this.doRecord(index)
      },
      fail: () => this.doRecord(index),
    })
  },

  doRecord(index) {
    this.pendingAttemptId = index === null ? 'review' : `prompt-${index + 1}`
    this.setData({
      recordingPrompt: index === null ? -2 : index,
      recordingReview: index === null,
    })
    recorderManager.start({
      format: 'mp3',
      duration: 60000,
    })
    wx.showToast({ title: '开始录音，说完点停止', icon: 'none' })
  },

  stopRecording() {
    try {
      recorderManager.stop()
    } catch (error) {
      wx.showToast({ title: '停止录音失败', icon: 'none' })
    }
  },

  finishReview() {
    const { lesson } = this.data
    progress.markTaskDone(lesson.date, 3)
    this.refreshProgress()
    wx.showToast({ title: '今日练习完成', icon: 'success' })
  },

  refreshProgress() {
    if (!this.data.lesson) return
    const completedCount = progress.getCompletedCount(this.data.lesson.date, this.data.taskCount)
    this.setData({
      completedCount,
      progressPercent: Math.round((completedCount / this.data.taskCount) * 100),
    })
  },

  openBbc() {
    wx.setClipboardData({
      data: 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english',
      success() {
        wx.showToast({ title: '链接已复制，可在浏览器打开', icon: 'none' })
      },
    })
  },

  onShareAppMessage() {
    const { lesson } = this.data
    return {
      title: `Daily English · ${lesson ? lesson.title : '每日口语练习'}`,
      path: lesson ? `/pages/lesson/lesson?date=${lesson.date}` : '/pages/index/index',
    }
  },
})
