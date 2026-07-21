# Googbai 微信小程序

用 `web-view` 全屏嵌入 [https://googbai.baby](https://googbai.baby)。

## 本地预览

1. 用微信开发者工具导入本目录
2. 确认 `project.config.json` 里的 `appid`
3. 详情 → 本地设置 → 勾选 **不校验合法域名…**（开发调试用）

> 开发者工具关掉域名校验后可以预览；**真机预览 / 正式版必须配置业务域名**。

## 为什么小程序里打不开 googbai.baby？

网站本身 HTTPS 正常不等于小程序能打开。`web-view` 有硬性门槛：

| 条件 | 说明 |
|------|------|
| 业务域名 | 公众平台 → 开发管理 → 开发设置 → **业务域名** 添加 `googbai.baby` |
| ICP 备案 | 业务域名**必须已备案**。`googbai.baby` 若在 Vercel/海外主机、未备案，微信会拒绝添加或真机无法打开 |
| 校验文件 | 下载 `MP_verify_xxx.txt`，放到网站根目录，保证 `https://googbai.baby/MP_verify_xxx.txt` 可访问 |
| 小程序主体 | `web-view` 一般要求**企业/组织**主体，个人主体通常不可用 |
| 类目 | 需具备「网页」相关类目权限 |

### 可行方案

1. **有已备案域名**：把已备案域名（如 `learn.xxx.cn`）反代/指向同一站点，小程序改嵌该域名，并完成业务域名校验  
2. **无备案域名**：不能稳定用 `web-view`，需改成原生小程序页面，或先备案再嵌 H5  
3. **仅开发调试**：开发者工具关闭「校验合法域名」

## 校验文件（Next.js）

把微信下载的 `MP_verify_xxxx.txt` 放到 H5 项目：

```text
daily-english-learn/public/MP_verify_xxxx.txt
```

部署后访问：

```text
https://googbai.baby/MP_verify_xxxx.txt
```

## 项目结构

```text
googbai-miniprogram/
├── app.js / app.json / app.wxss
├── project.config.json
└── pages/index/          # 全屏 web-view + 失败提示
```
