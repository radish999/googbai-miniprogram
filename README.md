# Daily English 微信小程序

原生小程序版英语口语练习。全部页面用小程序原生组件实现，不依赖 `web-view` 业务域名。课程数据通过云函数 `getLessons` 拉取（新增内容免发版），音频走微信云开发云存储 CDN 地址，真机播放不需要配置 downloadFile 合法域名，也不需要 ICP 备案。

## 功能

- **今日**：最新一期课程、目标表达、学习进度、短语跟读
- **往期**：97 期课程列表，支持按标题/日期搜索
- **课程详情**：
  - 对话 tab：分角色朗读（云存储 mp3）、逐句精听、变速
  - 练习 tab：短语跟读、角色扮演录音、发音重点、复述
  - BBC tab：听力练习步骤 + 官网链接（小程序内不嵌 YouTube）
- 学习进度用 `wx.setStorageSync` 存在本地

## 音频方案（微信云存储）

环境 ID：`exciting-lemming-d3ed9nj3fc0fe9f`（PostgreSQL 模式）。1700 个音频已上传到云存储的 `audio/` 桶，通过云开发 CDN 公开地址播放：

```
https://exciting-lemming-d3ed9nj3fc0fe9f.storage.tcloudbase.com/audio/<相对路径>
```

`*.tcloudbase.com` 是微信云开发官方域名，小程序访问不需要配置 downloadFile 合法域名。

全部配置集中在 `config.js`：

| 字段 | 说明 |
|------|------|
| `AUDIO_MODE` | `cloud`（云存储 CDN，推荐）或 `remote`（Vercel 远程，需配 downloadFile 域名） |
| `CLOUD_ENV` | 云开发环境 ID |
| `CLOUD_AUDIO_ROOT` | 云存储里的音频根目录，当前 `audio` |

### 上传音频到云存储（一次性）

97 期课程里有 88 期带音频，共约 32M、1700 个 mp3，位于网站项目的 `daily-english-learn/public/audio/`。

音频**已经全部上传完成**。若以后要重新上传：

1. 登录 CLI：`cloudbase login --flow device`（浏览器确认）
2. 上传：`bash scripts/upload-audio.sh`

也可以在云开发控制台里手动把 `public/audio` 整个文件夹拖到 `audio/` 桶。

验证地址（浏览器打开应能播）：
```
https://exciting-lemming-d3ed9nj3fc0fe9f.storage.tcloudbase.com/audio/daily-conversation-2026-12-23/dialogue-1.mp3
```

### 切回远程模式（不用云开发时）

把 `config.js` 的 `AUDIO_MODE` 改成 `remote`，然后在小程序后台配 `https://daily-english-learn.vercel.app` 为 downloadFile 合法域名即可。

## 课程数据（云端免发版）

小程序用**双通道**读课程数据：

| 通道 | 位置 | 作用 |
|------|------|------|
| 主通道 | 云函数 `getLessons`（`wx.cloud.callFunction`） | 每次启动拉最新数据，写入本地缓存并通知已打开的页面刷新 |
| 兜底 | 包内 `data/lessons.js` | 无网络、云函数异常、基础库不支持 `wx.cloud` 时使用 |

启动顺序：`app.js` 里 `wx.cloud.init` → `utils/lessons.js` 用缓存/包内数据立即渲染 → `refreshLessons()` 拉云端数据 → 覆盖 `lessons` 常驻数组 + 写 `wx.setStorageSync` 缓存 → `onUpdated` 通知页面 `setData` 刷新。**所以云端新增一期课程，已发布的版本不用重新上传，用户下次启动就能看到。**

`audioBase` 字段只存相对路径（如 `daily-conversation-2026-12-23`），播放时由 `utils/audio.js` 按 `config.js` 拼成云存储 CDN 地址或远程 URL。

### ⚠️ 首次仍需发布一版小程序

云端读取逻辑（`app.js`、`utils/lessons.js`、页面 `onUpdated` 回调）本身是代码，必须随一次小程序版本上传发布出去。**云端化只能让"以后加内容"免发版，免不掉首次发版。**

首次发布前建议先用诊断页 `pages/diagnose` 点「播放测试音频」，确认真机音频能播（`project.config.json` 里 `urlCheck: true`）。

### 以后插入新对话（无需发版）

1. 在网站项目 `content/conversations/` 新增 `english-practice-generated-<主题>-<日期>.md`，格式照抄同目录已有文件（标题、`Chinese Title`、`Topic Key`、`Scenario`、`## Polished Dialogue`、`## Useful Expressions`（4 条）、`## Speaking Tip`（含反引号英文例句）、`## Review Challenge`）
2. 跑一键脚本：

```bash
bash scripts/insert-conversations.sh 2026-12-24
# 或不带参数，自动处理所有「有内容、缺音频」的日期
```

脚本依次完成：内容校验 → edge-tts 生成音频 → 上传云存储 → 导出 `data/lessons.js` → **同步并部署 `getLessons` 云函数**。网站端刷新即可看到（站点用 `lib/practice.ts` 的 `discoverConversationIssues()` 动态扫描），小程序端下次启动自动拉到。全程不需要跑 `sync-daily-conversations.mjs`（每天 17:55 的自动发布流程），也不需要重新上传小程序版本。

如果只想把本地已有的 `data/lessons.js` 推到云端：

```bash
bash scripts/sync-cloud-lessons.sh
```

单独重新生成包内数据：

```bash
cd /Users/sugar/Documents/sugar/daily-english-learn
npx tsx scripts/export-miniprogram-data.ts
```

云函数源码在 `cloudfunctions/getLessons/`（`index.js` + `lessons-data.js`），`cloudbaserc.json` 记录环境 ID 与运行时；`project.config.json` 里已配 `cloudfunctionRoot` 和 `packOptions.ignore`，云函数目录不会打进小程序包。

## 本地预览

1. 用微信开发者工具导入本目录
2. 确认 `project.config.json` 里的 `appid`
3. 云开发模式下，音频需要真机或开发者工具已登录云开发环境

## 已知限制

- **首次必须发布一版小程序**，云端读取代码才能生效；之后加内容免发版
- 录音后仅本地保存并回放，未接入语音自动转写
- BBC 视频不内嵌，改为复制官网链接引导到浏览器
- 学习进度存在本机，卸载小程序或清缓存后丢失
- 9 期早期课程无音频，会以文字跟读模式降级
- 云函数不可用时降级为包内/缓存数据，内容可能滞后于云端

## 项目结构

```
googbai-miniprogram/
├── app.js / app.json / app.wxss
├── config.js                  # 音频来源配置（云环境 ID、模式）
├── cloudbaserc.json           # 云函数部署配置（环境 ID、运行时）
├── data/lessons.js            # 97 期课程数据（包内兜底，module.exports）
├── cloudfunctions/getLessons/ # 云端课程数据云函数
│   ├── index.js               # 返回 { ok, version, count, lessons }
│   └── lessons-data.js        # 随云函数部署的数据副本
├── scripts/
│   ├── insert-conversations.sh # 一键插入新对话（内容→音频→云存储→导出→部署云函数）
│   ├── sync-cloud-lessons.sh   # 只同步 lessons.js 到云函数（免发版）
│   └── upload-audio.sh          # 音频全量上传到云存储
├── utils/
│   ├── lessons.js             # 课程读取 + 云端拉取/缓存/更新通知
│   ├── progress.js            # 本地学习进度
│   └── audio.js               # 音频地址解析 + InnerAudioContext 播放
└── pages/
    ├── index/                 # 今日课程
    ├── archive/               # 往期列表 + 搜索
    ├── lesson/                # 课程详情（对话/练习/BBC）
    └── diagnose/              # 音频播放诊断
```
