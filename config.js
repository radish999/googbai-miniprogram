// 音频来源配置
// mode: 'cloud' 用微信云开发云存储 CDN（真机免配合法域名，推荐）
// mode: 'remote' 用 HTTPS 远程地址（真机需在后台配置 downloadFile 合法域名）
const AUDIO_MODE = 'cloud'

// 云开发环境 ID
const CLOUD_ENV = 'exciting-lemming-d3ed9nj3fc0fe9f'

// 云存储里的音频根目录
const CLOUD_AUDIO_ROOT = 'audio'

// 远程音频地址前缀（mode 为 remote 时使用）
const REMOTE_AUDIO_ROOT = 'https://daily-english-learn.vercel.app/audio'

module.exports = {
  AUDIO_MODE,
  CLOUD_ENV,
  CLOUD_AUDIO_ROOT,
  REMOTE_AUDIO_ROOT,
}
