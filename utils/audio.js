const config = require('../config.js')

let currentAudio = null
let currentOwner = null

// 云存储 CDN 域名（微信云开发官方域名，小程序免配 downloadFile 合法域名）
function cdnUrl(relativePath) {
  return `https://${config.CLOUD_ENV}.storage.tcloudbase.com/${config.CLOUD_AUDIO_ROOT}/${relativePath}`
}

function remoteUrl(relativePath) {
  return `${config.REMOTE_AUDIO_ROOT}/${relativePath}`
}

function stop(owner) {
  if (currentAudio) {
    if (!owner || owner === currentOwner) {
      try {
        currentAudio.stop()
        currentAudio.destroy()
      } catch (error) {
        // 音频实例可能已销毁
      }
      currentAudio = null
      currentOwner = null
    }
  }
}

function playWithSrc(src, owner, callbacks) {
  stop(owner)
  const audio = wx.createInnerAudioContext()
  audio.obeyMuteSwitch = false
  currentAudio = audio
  currentOwner = owner

  if (callbacks && callbacks.onPlay) audio.onPlay(callbacks.onPlay)
  if (callbacks && callbacks.onPause) audio.onPause(callbacks.onPause)
  if (callbacks && callbacks.onEnded) audio.onEnded(callbacks.onEnded)
  if (callbacks && callbacks.onError) {
    audio.onError((error) => {
      if (currentAudio === audio) {
        currentAudio = null
        currentOwner = null
      }
      callbacks.onError(error)
    })
  }
  audio.src = src
  audio.play()
  return audio
}

// play 接受相对路径（如 daily-conversation-2026-12-20/dialogue-1.mp3）
// 也兼容完整 URL / 本地路径
function play(relativePath, owner, callbacks) {
  const isAbsolute = typeof relativePath === 'string'
    && (relativePath.indexOf('http://') === 0
      || relativePath.indexOf('https://') === 0
      || relativePath.indexOf('wxfile://') === 0)

  let src
  if (isAbsolute) {
    src = relativePath
  } else if (config.AUDIO_MODE === 'remote') {
    src = remoteUrl(relativePath)
  } else {
    src = cdnUrl(relativePath)
  }
  return playWithSrc(src, owner, callbacks)
}

function setRate(rate) {
  if (currentAudio) {
    try {
      currentAudio.playbackRate = rate
    } catch (error) {
      // 部分客户端不支持变速
    }
  }
}

module.exports = { play, stop, setRate, cdnUrl, remoteUrl }
