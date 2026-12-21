# 探索无限 · 内容规范

本文是本站唯一的文章与素材规范。任何人或 Agent 添加、修改文章前必须先读本文，
改完必须跑 `npm run qc` 和 `npm run build`，两项都通过才能推送。
QC 脚本是 [`tools/qc.mjs`](../tools/qc.mjs)，它强制执行本文标有「QC 强制」的规则；
改规则时本文和 QC 脚本必须同一次修改。

站点：<https://blog.tatalvpai.vip>（Hexo + AnZhiYu，GitHub Pages 部署，推送 `main` 自动发布）

## 1. 目录结构（固定位置，不许乱放）

```text
source/
├── _posts/                      # 已发布文章，一篇文章 = 一个 .md + 一个同名素材文件夹
│   ├── my-first-post.md         # 文章正文，文件名即 slug（URL 的一部分）
│   └── my-first-post/           # 这篇文章的全部图片，只属于这篇文章
│       ├── cover.webp           # 封面（必填，固定文件名）
│       ├── 01-step-one.webp     # 正文图片，按出现顺序编号
│       └── 02-result.webp
├── _drafts/                     # 草稿（不发布），结构与 _posts 相同
├── about/index.md               # 关于页
├── categories/index.md          # 分类页（type: categories，不要改）
├── tags/index.md                # 标签页（type: tags，不要改）
├── vps/index.md                 # 顶部菜单页：VPS 推荐
├── api-relay/index.md           # 顶部菜单页：API 中转站推荐
├── ai-recharge/index.md         # 顶部菜单页：AI 代充推荐
# 公益服务其余三项为外链：在线订阅转换 sub.tatalvpai.vip、Github 加速 gh-proxy.tatalvpai.vip/gh-proxy/、Docker 加速 dc.tatalvpai.vip、ProxyIP 验证 proxy.tatalvpai.vip、TS 影视 moon.tatalvpai.vip（MoonTV）
├── projects/index.md            # 顶部菜单页：开源项目汇总
├── support/index.md             # 顶部菜单页：技术支持
├── business/index.md            # 顶部菜单页：商业洽谈
├── zerowrt/index.md             # ZeroWrt 固件合集页（不在菜单）
├── scripts/index.md             # 一键脚本页（不在菜单）
├── _data/creativity.yml         # 首页卡片滑动技能图标
├── img/                         # 站点级图片，只允许下面登记的 8 个文件
│   ├── logo-512.png             # 站点 Logo / 头像
│   ├── logo-192.png             # 导航栏 Logo
│   ├── apple-touch-icon.png
│   ├── favicon-32x32.png
│   ├── favicon-16x16.png
│   ├── hero.webp                # 首页/页头横幅
│   ├── background.webp          # 全站背景图
│   ├── avatar-frame.png         # 作者卡头像框
│   ├── afdian.png               # 爱发电图标（技术支持页）
│   ├── gmail.svg                # Gmail 官方图标（技术支持页）
│   ├── telegram.svg             # Telegram 官方图标（技术支持页）
│   ├── card-frame.png           # 卡片边框（技术支持页）
├── CNAME                        # 自定义域名 blog.tatalvpai.vip，不要改
├── robots.txt
└── manifest.json
```

铁律（QC 强制）：

- 文章图片**只能**放在该文章的同名素材文件夹里。`source/img/` 只放站点级图片，
  不许往里塞文章图片；`source/` 根目录不许出现未登记的文件。
- 一篇文章的素材文件夹里**只放图片**，不建子目录；没被文章引用的图片（孤儿素材）
  会让 QC 失败——要么引用，要么删掉。
- 删除文章时，`.md` 和同名素材文件夹**一起删**。

## 2. 新增一篇文章（标准流程）

```bash
npm install                 # 首次
npm run new -- my-first-post   # 生成 source/_posts/my-first-post.md 和同名素材文件夹
```

然后依次完成：

1. 把封面图放进素材文件夹，命名为 `cover.webp`（或 `cover.png` / `cover.jpg`）。
2. 正文图片放进同一文件夹，按出现顺序命名 `01-xxx.webp`、`02-xxx.webp`。
3. 填好 front-matter（见第 3 节），写正文（见第 4 节）。
4. 本地验证：`npm run qc && npm run build`，再 `npm run server` 打开
   <http://localhost:4000> 目视检查首页卡片、文章页、图片是否正常。
5. 一个提交推送 `main`，GitHub Actions 自动 QC、构建并部署到 Pages。
   不要手动部署，不要用 `hexo deploy`，不要改 `public/`（构建产物，不进仓库）。

草稿：`npx hexo new draft my-post` 生成到 `source/_drafts/`；
发布时把 `.md` 和素材文件夹一起移到 `source/_posts/`，并更新 `date` / `updated`。

## 3. Front-matter 规范

每篇文章必须以以下字段开头（模板见 [`scaffolds/post.md`](../scaffolds/post.md)）：

```yaml
---
title: 文章标题
date: 2026-12-19 23:46:15
updated: 2026-12-19 23:46:15
categories:
  - AI科普
tags:
  - Hexo
  - 教程
description: 一句话概括这篇文章，50–120 字，会显示在首页、搜索结果和分享卡片里。
cover: cover.webp
top_img: cover.webp
keywords: 关键词一,关键词二
---
```

| 字段 | 必填 | 规则 |
| --- | --- | --- |
| `title` | 是 | 中文标题，不与已有文章重复（QC 强制） |
| `date` | 是 | `YYYY-MM-DD HH:mm:ss`，Asia/Shanghai 时间（QC 强制） |
| `updated` | 是 | 同上；改文章内容时同步更新，不能早于 `date`（QC 强制） |
| `categories` | 是 | 1–2 个，只能从允许清单选（见下，QC 强制） |
| `tags` | 是 | 1–5 个，不重复；优先复用已有标签（QC 强制） |
| `description` | 是 | 50–120 字（20–160 之外 QC 报错） |
| `cover` | 是 | 素材文件夹内的封面文件名，固定 `cover.webp/png/jpg`（QC 强制） |
| `top_img` | 否 | 文章页头图，默认与封面相同，写素材文件夹内文件名 |
| `keywords` | 否 | 英文逗号分隔 |
| `sticky` | 否 | 置顶权重，数字越大越靠前；不用就删掉这一行 |

允许的分类（新增分类必须先改本文和 `tools/qc.mjs` 的 `ALLOWED_CATEGORIES`）：

`AI科普` / `教程` / `随笔` / `生活` / `资源` / `公告` / `机场测评`

文件名（slug）规则（QC 强制）：小写英文 kebab-case，只用字母、数字、连字符，
如 `openwrt-pppoe-fix.md`。发布后不要改 slug，改了 URL 就变、旧链接失效；
确需改名时，`.md` 与素材文件夹一起改，并接受旧链接失效。

## 4. 正文规范

- 正文从 `##` 二级标题开始；`#` 一级标题是文章标题，禁止在正文再写（QC 强制）。
- 标题层级不许跳跃（`##` 后面不能直接 `####`）（QC 强制）。
- 导语写在最前面：这篇文章解决什么问题、适合谁、结论是什么；
  长文章在导语后加 `<!-- more -->` 控制首页摘要。
- 图片只能用 Hexo 标签引用素材文件夹（QC 强制），必须写说明文字（alt）：

  ```markdown
  {% asset_img 01-step-one.webp 第一步的操作界面 %}
  ```

  禁止 Markdown 图片语法 `![](...)`、禁止 `<img>` 标签、禁止外链图片（防盗链失效、
  防图床跑路）。外链只允许用在普通链接上，且用 `https://`。
- 跳转按钮用主题标签，字段以英文逗号分隔，链接与按钮文字之间必须有逗号，
  少逗号会把文字粘进链接、渲染出没文字的空按钮（QC 强制）：

  ```markdown
  {% btn https://example.com/register?code=xxx,访问 示例,,blue larger %}
  ```

- 机场测评的注册入口统一放在文章开头（QC 强制）：`### 名称：直连机场`
  （或中转 + 直连等分类标题）的下一行紧跟注册按钮，按钮链接必须用站长的
  邀请/返佣链接，不要换成官网首页；不要再单独写「注册信息」章节。
  黄色图钉便利贴样式由主题 fork 的 `h3 + a.btn-anzhiyu` 规则实现，
  依赖标题与按钮在渲染后相邻，中间不要插入段落或其他内容：

  ```markdown
  ### 示例云：直连机场

  {% btn https://example.com/register?code=xxx,访问 示例云,,blue larger %}
  ```

- 代码块必须标注语言，如 ` ```bash `（QC 强制）；命令和配置要可复制、已验证。
- 不许留 `TODO` / `TBD` / 占位文字（QC 强制）。
- 引用外部资料给出处链接；转载或翻译必须注明原作者和原文链接并确认授权。
- 中英文、数字之间加空格；标点用中文全角（代码和链接内除外）。

## 5. 图片素材规范

| 项目 | 规则 |
| --- | --- |
| 位置 | 该文章的同名素材文件夹 `source/_posts/<slug>/`（QC 强制） |
| 命名 | 小写英文 kebab-case；封面固定 `cover.*`，正文图 `01-`、`02-` 编号开头（QC 强制） |
| 格式 | 优先 WebP；截图可用 PNG；照片转 WebP 或 JPG；动图 GIF；矢量 SVG |
| 大小 | 单张 ≤ 2MB，封面 ≤ 800KB（QC 强制）；超了先压缩/转 WebP 再入库 |
| 尺寸 | 封面建议 1200×630 左右；正文图宽度不超过 1600px |
| 来源 | 自己拍摄/制作，或确认可商用/可转载并在文末注明出处；不盗图 |

## 6. 站点级素材

Logo、favicon、横幅在 `source/img/`，清单见第 1 节。换 Logo 时同名覆盖这 7 个文件，并同步替换主题 fork 里的 `source/favicon.ico` 和 `source/img/favicon.ico`（Logo 本体为透明底，apple-touch-icon 除外，它在 iOS 上必须不透明；favicon 可用 Logo 局部裁切保证小尺寸清晰）
（尺寸不变），不要新增文件名；`_config.anzhiyu.yml` 里的引用路径不要改。
新增站点级图片必须先在本文登记并同步 `tools/qc.mjs` 的 `SITE_IMAGES`。

## 7. 配置文件分工

| 文件 | 管什么 | 注意 |
| --- | --- | --- |
| `_config.yml` | Hexo 站点配置：标题、URL、permalink、插件 | `post_asset_folder: true` 和 `permalink: posts/:title/` 不许改（QC 强制） |
| `_config.anzhiyu.yml` | AnZhiYu 主题配置：菜单、头像、搜索、页脚 | 主题是 MinimaxFlora/hexo-theme-anzhiyu fork，npm 依赖引入，定制直接改主题源码 |
| `package.json` / `package-lock.json` | 依赖 | 升级依赖后必须本地 `npm run check` 通过再推；Dependabot 每周提 PR |
| `.github/workflows/deploy.yml` | QC + 构建 + 部署 Pages | 推送 `main` 自动发布；PR 只跑 QC 和构建 |
| `tools/qc.mjs` | 内容 QC | 与本文同步维护 |
| `scaffolds/` | 新文章/页面/草稿模板 | 改 front-matter 规范时同步改模板 |

评论、统计目前未开启（`_config.anzhiyu.yml` 里 `comments.use` 为空、
busuanzi 关闭）。开启前先确认服务商和隐私影响，不要把任何密钥写进仓库。

## 8. 推送前检查清单

```bash
npm run qc       # 内容规范，0 错误才能推
npm run build    # 构建成功，public/index.html 非空
npm run server   # 本地目视：首页、文章页、分类/标签页、图片、暗色模式
```

- [ ] 文章 `.md` 与素材文件夹同名，图片全部在素材文件夹内且都被引用
- [ ] front-matter 必填项齐全，分类在允许清单内，description 50–120 字
- [ ] 没有外链图片、没有 TODO、代码块都标注了语言
- [ ] 一个提交说清改了什么；不混入无关改动；不提交 `public/`、`node_modules/`、`.deploy_git/`
