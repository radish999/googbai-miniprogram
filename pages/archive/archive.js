const lessonUtils = require('../../utils/lessons')

Page({
  data: {
    allLessons: [],
    lessons: [],
    keyword: '',
    total: 0,
  },

  onLoad() {
    this.loadLessons()
    this._offLessons = lessonUtils.onUpdated(() => this.loadLessons())
  },

  onUnload() {
    if (this._offLessons) this._offLessons()
  },

  loadLessons() {
    const allLessons = lessonUtils.lessons.map((lesson) => ({
      date: lesson.date,
      label: lessonUtils.shortDate(lesson.date),
      title: lesson.chineseTitle || lesson.title,
      englishTitle: lesson.title,
      level: lesson.level,
      hasAudio: Boolean(lesson.audioBase),
    }))
    const keyword = this.data.keyword.trim().toLowerCase()
    const lessons = keyword
      ? allLessons.filter((lesson) =>
          lesson.title.toLowerCase().includes(keyword)
          || lesson.englishTitle.toLowerCase().includes(keyword)
          || lesson.date.includes(keyword))
      : allLessons
    this.setData({ allLessons, lessons, total: allLessons.length })
  },

  onKeywordInput(event) {
    const keyword = event.detail.value.trim().toLowerCase()
    const lessons = keyword
      ? this.data.allLessons.filter((lesson) =>
          lesson.title.toLowerCase().includes(keyword)
          || lesson.englishTitle.toLowerCase().includes(keyword)
          || lesson.date.includes(keyword))
      : this.data.allLessons
    this.setData({ keyword, lessons })
  },

  clearKeyword() {
    this.setData({ keyword: '', lessons: this.data.allLessons })
  },

  openLesson(event) {
    const date = event.currentTarget.dataset.date
    wx.navigateTo({ url: `/pages/lesson/lesson?date=${date}` })
  },
})
