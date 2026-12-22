const crypto = require('crypto')
const lessons = require('./lessons-data.js')

let cached = null

function build() {
  if (cached) return cached
  const list = Array.isArray(lessons) ? lessons : []
  const version = crypto
    .createHash('sha1')
    .update(JSON.stringify(list))
    .digest('hex')
    .slice(0, 12)
  cached = { ok: true, version, count: list.length, lessons: list }
  return cached
}

// event.action === 'meta' 时只返回版本信息，用于轻量检查更新
exports.main = async (event = {}) => {
  const payload = build()
  if (event && event.action === 'meta') {
    return {
      ok: true,
      version: payload.version,
      count: payload.count,
      latestDate: payload.lessons[0] ? payload.lessons[0].date : '',
    }
  }
  return payload
}
