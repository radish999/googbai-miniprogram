# Googbai 微信小程序

用 `web-view` 全屏嵌入 [https://googbai.baby](https://googbai.baby)。

## 本地预览

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入本项目目录
3. 在 `project.config.json` 里把 `appid` 换成你的小程序 AppID（测试可用测试号）
4. 编译预览

> 开发者工具里可暂时关闭「不校验合法域名」以便调试；真机/正式版必须配置业务域名。

## 上线前必做：配置业务域名

`web-view` 只能打开已配置的业务域名：

1. 登录 [微信公众平台](https://mp.weixin.qq.com) → 开发管理 → 开发设置 → **业务域名**
2. 添加：`googbai.baby`
3. 按提示下载校验文件，放到网站根目录，确保可访问：
   `https://googbai.baby/<校验文件名>`
4. 保存配置

### 主体与类目限制

- `web-view` 一般要求**非个人主体**小程序（企业 / 组织等）
- 类目需符合微信对内嵌网页的要求

## 项目结构

```
googbai-miniprogram/
├── app.js / app.json / app.wxss
├── project.config.json
└── pages/index/          # 全屏 web-view
```

## 自定义打开路径

可通过 query 打开站内路径：

```
/pages/index/index?path=%2Fabout
```
