# Stars · 流星雨观测手册

Stars 是给第一次看流星雨的朋友用的中文科普网站。首页从四季星空讲到流星雨如何形成、如何辨认辐射点、如何挑观测时间以及怎样拍摄。页面底部按场次折叠，收录了 **2026 年 12 月 12 日晚至 13 日凌晨的双子座流星雨观测指南**和 **2026 年英仙座流星雨教学示例**。双子座有独立详页，方便现场直接查方位和时段。

## 访问入口与当前状态

2026-12-12 用户确认：后续只更新以下两个网站，旧自定义域名不再作为发布、验收或分享目标。

| 入口 | 地址 | 用途 |
| --- | --- | --- |
| GitHub Pages | [cheeee00.github.io/Stars](https://cheeee00.github.io/Stars/) | 随发布分支自动部署 |
| Cloudflare Pages | [stars-17x.pages.dev](https://stars-17x.pages.dev/) | 同一版本的 Direct Upload 静态站 |
| 双子座详页 | [GitHub Pages](https://cheeee00.github.io/Stars/observations/2026-geminids.html#brief) · [Cloudflare Pages](https://stars-17x.pages.dev/observations/2026-geminids#brief) | 当晚星空与方位、月光和观测时段 |
| 源码发布分支 | [guide/observation-pages](https://github.com/Cheeee00/Stars/tree/guide/observation-pages) | 两站共同发布源 |

Cloudflare Pages 项目为 `stars`，生产分支为 `guide/observation-pages`，使用 Direct Upload；GitHub Pages 发布源为同一分支根目录。旧域名、DNS、Tunnel 与 Access 不属于日常发布任务，不主动变更。

## Agent 接手入口

- [AGENTS.md](AGENTS.md)：必须先读，包含最新发布目标、位置规则、UI 与验收约定。
- [设计与迭代记录](docs/design-decisions.md)：详细说明本轮用户反馈、最终布局选择、科学模型、摄影计算和回退原则。
- [新增场次维护指引](.agents/skills/meteor-observation-guide/SKILL.md)：新增流星雨场次的数据查证、计算与验收流程。

## 仓库里有什么

站点包含两个 HTML 页面、共享定位与各模块 JavaScript、CSS 和静态资源。站点直接在浏览器中运行，发布时复制静态文件即可。

| 文件 | 内容 |
| --- | --- |
| [`index.html`](index.html) | 五主题导航、章节教学 SVG、多日流星雨预测与场次入口 |
| [`guide.css`](guide.css) | 共用排版、导航、卡片、折叠区和窄屏样式 |
| [`seasons.js`](seasons.js) / [`seasons.css`](seasons.css) | 地球公转和当前观测地点全天星图联动。播放或拖动日期，比较南北方向、银河带和代表星群 |
| [`site-location.js`](site-location.js) | 共享位置：默认北京，浏览器定位成功后全站使用当前位置 |
| [`astro.js`](astro.js) | 双子座辐射点、太阳和月球共享低精度教学星历 |
| [`geminid-forecast.js`](geminid-forecast.js) | 复用双子座辐射点高度、估计流星数与 ZHR 曲线，支持多日总览及本次观测夜放大 |
| [`meteors.js`](meteors.js) / [`meteors.css`](meteors.css) | 依次演示颗粒释放、分散、地球穿越颗粒带和大气发光。另一组图切换侧视与地面仰视，显示轨迹反向延长线 |
| [`photo.js`](photo.js) / [`photo.css`](photo.css) | 白天流云与夜间星空共用曝光时间轴，包含拍摄用时、帧率、占空比、延时／星轨对照，以及曝光空档会漏掉流星的模拟 |
| [`observations/2026-geminids.html`](observations/2026-geminids.html) / [`geminids.js`](observations/geminids.js) / [`geminids.css`](observations/geminids.css) | 双子座详页。地平星图随共享观测地点及北京时间更新方位角、高度角与推荐视野，并联动当夜时间轴 |
| [`observations/geminids-zhr.png`](observations/geminids-zhr.png) | 北京时间与 ZHR 曲线，含 12 月 7—21 日总览及观测夜放大图，区分 2004 年目视实测和 IMO 的 2026 年预计极大 |
| [根目录微信验证 TXT](3f3491d6a0d5a09814ea13ff46146835.txt) | 微信恢复申请用的公开域名验证文件 |
| [`meteor-observation-guide`](.agents/skills/meteor-observation-guide/SKILL.md) | 给下一位维护者或 Codex 的场次新增提示词、查证步骤和验收清单 |

**动画怎么做的。** SVG 是画线、圆、轨道和星点的矢量图形，直接内嵌在 HTML 的 `<svg>` 元素里。JavaScript 根据时间、滑块和按钮更新图元或坐标，CSS 负责配色和布局。动画的播放、暂停、可拖进度都在浏览器完成。活动流量图使用 PNG，可单独打开。流星雨章节的「双子座流星雨的母体为什么特别？」折叠中有[路口车流类比](https://stars-17x.pages.dev/#stream-crossing-title)，旧的直达锚点也会自动展开该折叠。

## 内容维护与预览

1. 先从 `guide/observation-pages` 分支读取最新版。通用科普改首页，观测地点、时刻、月相和按场次计算的数据放在折叠摘要或对应详页。
2. 新增流星雨时，选用 [IMO 当年年历](https://www.imo.net/calendar/)及可靠星历，分别交代活动期、预计极大、现场观测窗口、时区、月光和辐射点。只有年度峰值预报时，历史活动曲线要标出年份，现场观测数量要和 ZHR 区分。默认北京，定位成功后使用当前位置；历史场次地点仅用于注明原计划。近似月亮模型和实际星历要明确区分。见[新增场次工作指引](.agents/skills/meteor-observation-guide/SKILL.md)。
3. 在仓库根目录运行 `python -m http.server 8765`，打开 `http://127.0.0.1:8765/`。在手机宽度检查导航、折叠和详页，试一次季节滑块、辐射点延长线、白天／夜间曝光和双子座方位图。浏览器控制台应无脚本报错。
4. 两个站点分别从域名根目录和 `/Stars/` 子目录服务。HTML 里站内 CSS、JavaScript、图片和页面链接继续用相对路径。旧微信验证文件保留原样，不作为本轮日常发布验收目标。

## 发布交接

**Cloudflare Pages 使用 Direct Upload。** 提交 GitHub 后，GitHub Pages 会按已设置的分支发布。要同步 Cloudflare Pages 默认域名，在当前云环境调用 Wrangler，上传准备好的静态目录。不需额外部署旧自定义域名，也不修改 DNS。

- **授权方式**。部署使用云环境的 HTTP 密钥 `CLOUDFLARE_API_TOKEN`，允许域名为 `api.cloudflare.com`。上传需要该账户的 Cloudflare Pages 编辑权限。日常发布不需要 DNS 编辑权限。账户 ID 用 `CLOUDFLARE_ACCOUNT_ID` 提供。Token 值只保存在授权的环境密钥中。若工作环境没有继承绑定，先检查当前环境的密钥状态和权限。仅有旧 Tunnel 的连接令牌或 DNS 令牌无法执行 Pages 上传。
- **发布内容**。用干净的临时目录收集网站文件，包含当前的微信验证 TXT。将来新增 HTML、CSS、JavaScript 或静态资源时，把相应路径纳入发布目录。
- **发布命令**。先检出并提交待发布的版本，从仓库根目录执行。下面的 Wrangler 版本已用于本项目生产部署。

```bash
set -eu
release_dir="$(mktemp -d)"
trap 'rm -rf "$release_dir"' EXIT
verification_file=3f3491d6a0d5a09814ea13ff46146835.txt

git archive HEAD index.html site-location.js astro.js geminid-forecast.js guide.css seasons.css seasons.js meteors.css meteors.js \
  photo.css photo.js observations "$verification_file" |
  tar -x -C "$release_dir"

WRANGLER_SEND_METRICS=false npx --yes wrangler@4.169.1 pages deploy "$release_dir" \
  --project-name stars \
  --branch guide/observation-pages \
  --commit-hash "$(git rev-parse HEAD)"
```

分别验证两个发布入口的首页、`site-location.js`、`photo.js` 和双子座详页，并核对实际文件与同一提交。详页的 `.html` 地址在 Cloudflare 上可能重定向到无扩展名的规范地址。需要回退时，在 Cloudflare 的 **Workers & Pages → stars → Deployments** 选择先前已验证的生产部署。微信审核进行中时，确认回退后的版本仍能提供当前验证文件。单纯更新交接文档无需重新上传网站。[Cloudflare Direct Upload 文档](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## 历史记录：旧域名微信恢复申请（不作为当前维护任务）

在微信打开主站时，曾出现微信团队的「申请恢复以下网页」页面。站长路径要求把指定 TXT 放在网站根目录，再由微信验证域名控制权并提交证明材料。

1. 微信提供的文件名为 `3f3491d6a0d5a09814ea13ff46146835.txt`。仓库根目录已保存该文件，正文为微信给出的 40 字节校验文本。保持原文件名和原字节，不加 BOM、末尾换行或 HTML。
2. 文件已随 [`f268ecf`](https://github.com/Cheeee00/Stars/commit/f268ecffd1dfcc336c822eb631e532f20aace8b7) 发布到主站。匿名公网请求已验证返回 `HTTP 200`、`text/plain`，且响应与仓库文件逐字节一致。复查时比较正文，单看 200 无法判断是否意外读到了首页。[微信验证文件公网地址](https://stars.orange0323.dpdns.org/3f3491d6a0d5a09814ea13ff46146835.txt)
3. **待确认事项**。在原微信页面点「已部署，开始验证」，验证通过后继续提交恢复申请。当前交接只确认文件已部署且可读，微信端验证、申请提交和恢复结果尚未确认。审核期间保留文件。如果微信重新生成校验文件，按新页面的文件名和内容更新并重新部署，再从主域名验证。

## 浏览器回归验收

修改 HTML、CSS、JS 或回归测试后，GitHub Actions 自动执行 Mobile regression；本地可使用 Node.js 22 和 Chromium：

```bash
npm install --no-save --no-package-lock playwright-core@1.51.1
CHROME_PATH=/usr/bin/google-chrome node tests/mobile-regression.mjs
```

测试真实 Chromium 引擎（手机视口仿真，不是实体手机），覆盖五章导航、定位拒绝/授权/恢复、曝光读数、同屏布局、独立详页双控件和无有效观测条件。工作流另行逐字节比对两站关键文件；Cloudflare 不一致不代表浏览器代码测试失败，但表示发布未同步，必须独立处理。2026-12-12 本轮验收：[通过的回归与线上对比日志](https://github.com/Cheeee00/Stars/actions/runs/48938907541)。
