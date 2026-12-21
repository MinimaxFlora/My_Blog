# Explore Infinity

[![Deploy](https://github.com/MinimaxFlora/My_Blog/actions/workflows/deploy.yml/badge.svg)](https://github.com/MinimaxFlora/My_Blog/actions/workflows/deploy.yml)

MinimaxFlora's personal blog about technology, tutorials, and life.

**Site: <https://blog.tatalvpai.vip>**

[简体中文](README.md)

## Stack

- [Hexo](https://hexo.io/) static site generator
- [AnZhiYu](https://github.com/anzhiyu-c/hexo-theme-anzhiyu) theme fork: [MinimaxFlora/hexo-theme-anzhiyu](https://github.com/MinimaxFlora/hexo-theme-anzhiyu) (npm git dependency, configured in `_config.anzhiyu.yml`)
- GitHub Actions build + GitHub Pages deployment on `blog.tatalvpai.vip`
- Local search, RSS (`atom.xml`), sitemap, dark mode

## Writing

See [docs/content-guide.md](docs/content-guide.md) for the full content rules
(Chinese) and [AGENTS.md](AGENTS.md) for the agent quick start. In short:

- One post = `source/_posts/<slug>.md` plus a same-name asset folder
  `source/_posts/<slug>/` holding its cover and images.
- Reference images with `{% asset_img 01-xxx.webp alt text %}`; no hotlinked images.
- Run `npm run qc && npm run build` before pushing.

```bash
npm install
npm run new -- my-post-slug
npm run server   # http://localhost:4000
npm run check    # QC + build
```

Pushing to `main` deploys automatically.

## License

Code and configuration are MIT-licensed (see [LICENSE](LICENSE)).
Article and image content is copyrighted by the author unless noted otherwise.
