# AGENTS.md — 探索无限（My_Blog）

给在本仓库工作的 Agent 的快速上手。完整规范见 [`docs/content-guide.md`](docs/content-guide.md)，
与本文冲突时以 content-guide 为准。

## 这是什么

MinimaxFlora 的个人博客「探索无限」，Hexo + AnZhiYu 主题，GitHub Pages 部署，
域名 <https://blog.tatalvpai.vip>。推送 `main` 后 GitHub Actions 自动 QC、构建、部署。

## 铁律

1. **一篇文章 = 一个 `.md` + 一个同名素材文件夹**，都在 `source/_posts/`：
   `my-post.md` + `my-post/`（封面 `cover.webp` 和正文图 `01-xxx.webp` 全放里面）。
   文章图片不许放 `source/img/`（那是站点级图片，只允许已登记的 7 个文件），
   不许外链图片，正文图片只能用 `{% asset_img 文件名 说明文字 %}`。
2. **front-matter 必填**：`title` / `date` / `updated`（`YYYY-MM-DD HH:mm:ss`）/
   `categories`（只能选 AI科普/教程/随笔/生活/资源/公告/机场测评，≤2）/ `tags`（1–5）/
   `description`（50–120 字）/ `cover: cover.webp`。模板：`scaffolds/post.md`。
3. **slug** 是小写英文 kebab-case 文件名，发布后不改名。
4. 正文从 `##` 开始，代码块标注语言，不留 TODO。跳转按钮
   `{% btn 链接,按钮文字,,blue larger %}` 链接与文字之间必须有逗号（QC 强制）。
   机场测评的注册按钮统一紧跟文章开头的 `### 名称：直连机场` 分类标题
   （同行黄色图钉便利贴样式，靠标题与按钮相邻实现），链接用站长的邀请/返佣链接，
   不再单独写「注册信息」章节（QC 强制）。
5. **推送前必须** `npm run qc && npm run build` 全绿，并本地 `npm run server` 目视检查。
   QC 在 `tools/qc.mjs`（注意：不能放 `scripts/`，Hexo 会自动加载那个目录）。
6. 不提交 `public/`、`node_modules/`；不手动部署、不用 `hexo deploy`；
   主题是 MinimaxFlora/hexo-theme-anzhiyu fork（npm git 依赖引入，
   配置在 `_config.anzhiyu.yml`）；主题定制直接改 fork 源码并推送，
   不要在博客仓库叠覆盖 CSS/兼容层；不把任何密钥写进仓库。
7. 改内容规范时，`docs/content-guide.md`、`tools/qc.mjs`、`scaffolds/` 三处同步改。
8. **站名与机场入口**（QC 强制）：导航站名是「探索无限」（`_config.yml` 的 `title: 探索无限`，主题用 `#[=config.title]` 显示）；菜单、页脚、首页卡片三处
   「机场推荐」都直达 `/categories/机场测评/`，不许再建 `/airport/` 中转页。

## 常用命令

```bash
npm install
npm run new -- my-post-slug   # 新文章（自动建同名素材文件夹）
npm run qc                    # 内容 QC
npm run build                 # 构建到 public/
npm run server                # 本地预览 http://localhost:4000
npm run check                 # qc + build
```

## 目录速查

- `source/_posts/` 文章与素材；`source/_drafts/` 草稿
- `source/about/index.md` 关于页（普通页面）；`source/categories|tags/index.md` 固定页面（type 不要改）；顶部菜单页在 `source/vps|api-relay|ai-recharge|zerowrt|scripts/index.md（公益服务的在线订阅转换/Github 加速/Docker 加速/ProxyIP 验证/TS 影视（MoonTV）为外链服务）`，菜单定义在 `_config.anzhiyu.yml` 的 `menu:`
- `source/img/` 站点 Logo/横幅；favicon 在主题 fork 根目录 `source/favicon.ico`（已替换为站点 Logo，换 Logo 时同步替换）；`source/CNAME` 域名，不要改
- `_config.yml` Hexo 配置；`_config.anzhiyu.yml` 主题配置
- `.github/workflows/deploy.yml` QC + 部署；`docs/content-guide.md` 完整规范
