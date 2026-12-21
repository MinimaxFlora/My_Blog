# 探索无限

[![Deploy](https://github.com/MinimaxFlora/My_Blog/actions/workflows/deploy.yml/badge.svg)](https://github.com/MinimaxFlora/My_Blog/actions/workflows/deploy.yml)

MinimaxFlora 的个人博客，记录技术、教程与生活。向未知出发，向热爱靠拢。

**站点：<https://blog.tatalvpai.vip>**

[English](README_EN.md)

## 技术栈

- [Hexo](https://hexo.io/) 静态博客框架
- [AnZhiYu](https://github.com/anzhiyu-c/hexo-theme-anzhiyu) 主题 fork：[MinimaxFlora/hexo-theme-anzhiyu](https://github.com/MinimaxFlora/hexo-theme-anzhiyu)（npm git 依赖引入，配置在 `_config.anzhiyu.yml`，定制直接改主题源码）
- GitHub Actions 构建 + GitHub Pages 部署，自定义域名 `blog.tatalvpai.vip`
- 本地搜索、RSS（`atom.xml`）、站点地图（`sitemap.xml`）、暗色模式

## 写文章

完整规范见 [docs/content-guide.md](docs/content-guide.md)，Agent 先读 [AGENTS.md](AGENTS.md)。要点：

- 一篇文章 = `source/_posts/<slug>.md` + 同名素材文件夹 `source/_posts/<slug>/`，
  封面和正文图片全部放在素材文件夹里，按文章分类，不乱放。
- 正文图片用 `{% asset_img 01-xxx.webp 说明文字 %}` 引用，不外链图片。
- 推送前跑 `npm run qc && npm run build`，QC 不通过不推送。

```bash
npm install
npm run new -- my-post-slug   # 新文章，自动建同名素材文件夹
npm run server                # 本地预览 http://localhost:4000
npm run check                 # QC + 构建
```

推送 `main` 后自动部署上线，无需手动发布。

## 目录

```text
source/_posts/     文章与每篇文章的素材文件夹
source/_drafts/    草稿
source/img/        站点 Logo、favicon、横幅
docs/              内容规范
tools/qc.mjs       内容 QC 脚本
scaffolds/         文章/页面/草稿模板
```

## 许可

仓库内的代码与配置以 [MIT](LICENSE) 许可；文章与图片内容版权归作者所有，
转载请注明出处并取得授权，另有标注的除外。
