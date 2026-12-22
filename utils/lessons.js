const lessonsData = require('../data/lessons.js')
const config = require('../config.js')

const CACHE_KEY = 'cloud-lessons-v1'
const VERSION_KEY = 'cloud-lessons-version-v1'

// lessons 是常驻数组，原地更新，页面持有的引用始终有效
const lessons = []
const listeners = new Set()
let version = ''

function sortLessons(list) {
  return list.slice().sort((a, b) => b.date.localeCompare(a.date))
}

function replaceLessons(list) {
  lessons.splice(0, lessons.length, ...sortLessons(list))
}

function readCache() {
  try {
    const cached = wx.getStorageSync(CACHE_KEY)
    if (Array.isArray(cached) && cached.length) return cached
  } catch (error) {
    // 缓存不可用时回退到包内数据
  }
  return null
}

// 启动顺序：本地缓存（上次拉到的云端数据）> 包内数据
replaceLessons(readCache() || lessonsData)
try {
  version = wx.getStorageSync(VERSION_KEY) || ''
} catch (error) {
  version = ''
}

function formatDate(date) {
  const parts = date.split('-')
  return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日`
}

function shortDate(date) {
  const parts = date.split('-')
  return `${parts[1]}.${parts[2]}`
}

function getLesson(index) {
  return lessons[index] || null
}

function getLessonByDate(date) {
  return lessons.find((lesson) => lesson.date === date) || null
}

function getLatestLesson() {
  return lessons[0] || null
}

function getVersion() {
  return version
}

// 订阅云端数据到达事件，返回取消订阅函数
function onUpdated(fn) {
  if (typeof fn !== 'function') return () => {}
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function notify() {
  listeners.forEach((fn) => {
    try {
      fn(lessons)
    } catch (error) {
      console.warn('[Daily English] 课程刷新回调异常', error)
    }
  })
}

// 从云函数拉取最新课程数据；失败时静默降级（缓存/包内数据仍可用）
function refreshLessons() {
  if (!wx.cloud || !config.CLOUD_ENV) return Promise.resolve(false)
  return wx.cloud
    .callFunction({ name: 'getLessons' })
    .then((res) => {
      const result = res && res.result
      if (!result || !result.ok || !Array.isArray(result.lessons) || !result.lessons.length) {
        return false
      }
      replaceLessons(result.lessons)
      version = result.version || ''
      try {
        wx.setStorageSync(CACHE_KEY, result.lessons)
        wx.setStorageSync(VERSION_KEY, version)
      } catch (error) {
        // 写缓存失败不影响本次会话
      }
      notify()
      return true
    })
    .catch((error) => {
      console.warn('[Daily English] 云端课程拉取失败，使用本地数据', error)
      return false
    })
}

module.exports = {
  lessons,
  formatDate,
  shortDate,
  getLesson,
  getLessonByDate,
  getLatestLesson,
  getVersion,
  onUpdated,
  refreshLessons,
}
