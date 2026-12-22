const STORAGE_KEY = 'dailyEnglishProgress'

function readAll() {
  try {
    return wx.getStorageSync(STORAGE_KEY) || {}
  } catch (error) {
    return {}
  }
}

function writeAll(value) {
  try {
    wx.setStorageSync(STORAGE_KEY, value)
  } catch (error) {
    // 本地存储失败时静默降级，不影响学习流程
  }
}

function getDateProgress(date) {
  const all = readAll()
  return all[date] || {}
}

function isTaskDone(date, taskIndex) {
  return Boolean(getDateProgress(date)[String(taskIndex)])
}

function markTaskDone(date, taskIndex) {
  const all = readAll()
  const day = all[date] || {}
  day[String(taskIndex)] = { done: true, time: Date.now() }
  all[date] = day
  writeAll(all)
}

function addRecording(date, attemptId) {
  const all = readAll()
  const day = all[date] || {}
  const recordings = day.recordings || []
  recordings.push({ attemptId, time: Date.now() })
  day.recordings = recordings
  all[date] = day
  writeAll(all)
  return recordings.length
}

function getRecordingCount(date) {
  const recordings = getDateProgress(date).recordings || []
  return recordings.length
}

function getCompletedCount(date, taskCount) {
  const day = getDateProgress(date)
  let count = 0
  for (let index = 0; index < taskCount; index += 1) {
    if (day[String(index)] && day[String(index)].done) count += 1
  }
  return count
}

module.exports = {
  getDateProgress,
  isTaskDone,
  markTaskDone,
  addRecording,
  getRecordingCount,
  getCompletedCount,
}
