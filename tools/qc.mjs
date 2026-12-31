// Quality gate for 探索无限. Run before every push: `npm run qc`
// Rules are documented in docs/content-guide.md — keep the two in sync.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const POSTS_DIR = join(ROOT, 'source/_posts');
const SITE_IMG_DIR = join(ROOT, 'source/img');
const DOMAIN = 'blog.tatalvpai.vip';
const ALLOWED_CATEGORIES = ['AI科普', '教程', '随笔', '生活', '资源', '公告', '机场测评', 'VPS推荐'];
const IMAGE_EXTS = ['.webp', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.avif'];
const SITE_IMAGES = [
  'logo-512.png',
  'logo-192.png',
  'apple-touch-icon.png',
  'favicon-32x32.png',
  'favicon-16x16.png',
  'hero.webp',
  'background.webp',
  'avatar-frame.png',
  'avatar.webp',
  'afdian.png',
  'gmail.svg',
  'telegram.svg',
];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|png|jpg|jpeg|gif|svg|avif)$/;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_COVER_BYTES = 800 * 1024;

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

function read(rel) {
  return readFileSync(join(ROOT, rel), 'utf8');
}

// Minimal front-matter parser for the subset this site allows:
// scalar `key: value`, inline lists `key: [a, b]`, block lists with `- item`.
function parseFrontMatter(text, where) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) {
    err(where, '缺少 front-matter（文件必须以 --- 包裹的 YAML 头开始）');
    return { data: {}, body: text };
  }
  const data = {};
  let currentKey = null;
  for (const line of match[1].split('\n')) {
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && currentKey) {
      data[currentKey].push(item[1].trim().replace(/^['"]|['"]$/g, ''));
      continue;
    }
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) {
      if (line.trim()) err(where, `front-matter 无法解析的一行：${line}`);
      continue;
    }
    const [, key, raw] = kv;
    currentKey = null;
    if (raw === '') {
      data[key] = [];
      currentKey = key;
    } else if (raw.startsWith('[') && raw.endsWith(']')) {
      data[key] = raw
        .slice(1, -1)
        .split(',')
        .map((v) => v.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
    } else {
      data[key] = raw.replace(/^['"]|['"]$/g, '');
    }
  }
  return { data, body: text.slice(match[0].length) };
}

function checkDate(value, where, field) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value ?? '')) {
    err(where, `${field} 必须是 YYYY-MM-DD HH:mm:ss 格式，当前：${value ?? '（缺失）'}`);
    return null;
  }
  const time = Date.parse(value.replace(' ', 'T') + '+08:00');
  if (Number.isNaN(time)) err(where, `${field} 不是有效日期：${value}`);
  return time;
}

// ---- Site-level checks ----------------------------------------------------
for (const file of ['_config.yml', '_config.anzhiyu.yml', 'package.json', 'package-lock.json']) {
  if (!existsSync(join(ROOT, file))) err(file, '文件缺失');
}
const config = read('_config.yml');
for (const [pattern, msg] of [
  [/^title: 探索无限$/m, '_config.yml title 必须是「探索无限」'],
  [/^url: https:\/\/blog\.tatalvpai\.vip$/m, '_config.yml url 必须是 https://blog.tatalvpai.vip'],
  [/^theme: anzhiyu$/m, '_config.yml theme 必须是 anzhiyu'],
  [/^post_asset_folder: true$/m, 'post_asset_folder 必须为 true（文章素材按文章分文件夹）'],
  [/^permalink: posts\/:title\/$/m, 'permalink 必须是 posts/:title/'],
]) {
  if (!pattern.test(config)) err('_config.yml', msg);
}
if (read('source/CNAME').trim() !== DOMAIN) err('source/CNAME', `内容必须是 ${DOMAIN}`);
// Nav site name comes from config.title, which is exactly 探索无限.
if (!/\.title #\[=config\.title\]\s*$/m.test(read('node_modules/hexo-theme-anzhiyu/layout/includes/header/nav.pug'))) {
  err('node_modules/hexo-theme-anzhiyu/layout/includes/header/nav.pug', '导航站名必须用 config.title');
}
// Every 机场推荐 entry goes straight to the category list; no /airport/ relay page.
const themeConfig = read('_config.anzhiyu.yml');
if (themeConfig.includes('/airport/')) err('_config.anzhiyu.yml', '机场推荐必须直达 /categories/机场测评/，不许指向 /airport/ 中转页');
if ((themeConfig.match(/\/categories\/机场测评\//g) ?? []).length < 3) {
  err('_config.anzhiyu.yml', '菜单、页脚、首页卡片三处机场推荐都必须指向 /categories/机场测评/');
}
// Same for VPS推荐: straight to the category list, no /vps/ relay page.
if (themeConfig.includes('/vps/')) err('_config.anzhiyu.yml', 'VPS 推荐必须直达 /categories/VPS推荐/，不许指向 /vps/ 中转页');
if ((themeConfig.match(/\/categories\/VPS推荐\//g) ?? []).length < 3) {
  err('_config.anzhiyu.yml', '菜单、页脚、首页卡片三处 VPS 推荐都必须指向 /categories/VPS推荐/');
}
// The theme fork's favicon.ico (node_modules/hexo-theme-anzhiyu/source/) is replaced with
// the site logo; check it exists so the tab icon never falls back.
for (const name of SITE_IMAGES) {
  if (!existsSync(join(SITE_IMG_DIR, name))) err(`source/img/${name}`, '站点图片缺失');
}
if (!existsSync(join(ROOT, 'node_modules/hexo-theme-anzhiyu/source/favicon.ico'))) err('node_modules/hexo-theme-anzhiyu/source/favicon.ico', '主题根目录 favicon 缺失（应为站点 Logo 图标）');
for (const name of readdirSync(SITE_IMG_DIR)) {
  if (!SITE_IMAGES.includes(name)) {
    err(`source/img/${name}`, 'source/img 只放站点级图片；文章图片必须放进该文章的素材文件夹');
  }
}
for (const [page, type] of [
  ['source/categories/index.md', 'categories'],
  ['source/tags/index.md', 'tags'],
]) {
  if (!existsSync(join(ROOT, page))) err(page, '页面缺失');
  else if (!new RegExp(`^type: ${type}$`, 'm').test(read(page))) err(page, `type 必须是 ${type}`);
}
for (const scaffold of ['scaffolds/post.md', 'scaffolds/page.md', 'scaffolds/draft.md']) {
  if (!existsSync(join(ROOT, scaffold))) err(scaffold, '模板缺失');
}
// Nothing but the known site files may sit in source/ root.
for (const name of readdirSync(join(ROOT, 'source'))) {
  const allowed = ['_posts', '_drafts', '_data', 'about', 'categories', 'tags', 'vps', 'api-relay', 'ai-recharge', 'zerowrt', 'scripts', 'projects', 'support', 'business', 'img', 'css', 'js', 'CNAME', 'robots.txt', 'manifest.json'];
  if (!allowed.includes(name)) err(`source/${name}`, 'source 根目录不允许放未登记的文件/目录，见 docs/content-guide.md');
}

// ---- Post checks ----------------------------------------------------------
const entries = existsSync(POSTS_DIR) ? readdirSync(POSTS_DIR) : [];
const slugs = entries.filter((n) => n.endsWith('.md')).map((n) => n.slice(0, -3));
const titles = new Map();

for (const name of entries) {
  const full = join(POSTS_DIR, name);
  if (statSync(full).isDirectory()) {
    if (!slugs.includes(name)) err(`source/_posts/${name}/`, '素材文件夹没有对应的同名 .md 文章');
  } else if (!name.endsWith('.md')) {
    err(`source/_posts/${name}`, '_posts 根目录只允许 .md 文章和同名素材文件夹');
  }
}

for (const slug of slugs) {
  const where = `source/_posts/${slug}.md`;
  if (!SLUG_RE.test(slug)) err(where, '文件名（slug）必须是小写英文 kebab-case，如 my-first-post.md');
  const { data, body } = parseFrontMatter(read(`source/_posts/${slug}.md`), where);

  for (const field of ['title', 'date', 'updated', 'categories', 'tags', 'description', 'cover']) {
    const v = data[field];
    if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) {
      err(where, `front-matter 缺少必填项 ${field}`);
    }
  }
  if (data.title) {
    if (titles.has(data.title)) err(where, `标题与 ${titles.get(data.title)} 重复`);
    titles.set(data.title, where);
  }
  const date = checkDate(data.date, where, 'date');
  const updated = checkDate(data.updated, where, 'updated');
  if (date && updated && updated < date) err(where, 'updated 不能早于 date');
  if (date && date > Date.now() + 24 * 3600 * 1000) warn(where, 'date 在未来，文章会按未来日期发布');

  const categories = Array.isArray(data.categories) ? data.categories : [data.categories].filter(Boolean);
  if (categories.length > 2) err(where, 'categories 最多 2 个');
  for (const c of categories) {
    if (!ALLOWED_CATEGORIES.includes(c)) {
      err(where, `分类「${c}」不在允许清单 ${ALLOWED_CATEGORIES.join('/')} 内；新增分类先改 docs/content-guide.md 和本脚本`);
    }
  }
  const tags = Array.isArray(data.tags) ? data.tags : [data.tags].filter(Boolean);
  if (tags.length > 5) err(where, 'tags 最多 5 个');
  if (new Set(tags).size !== tags.length) err(where, 'tags 有重复');

  const descLen = [...(data.description ?? '')].length;
  if (descLen < 20 || descLen > 160) err(where, `description 长度 ${descLen}，必须在 20–160 字之间（建议 50–120）`);
  else if (descLen < 50 || descLen > 120) warn(where, `description 长度 ${descLen}，建议 50–120 字`);

  // Asset folder: every post owns source/_posts/<slug>/ and all its images live there.
  const assetDir = join(POSTS_DIR, slug);
  const referenced = new Set();
  if (!existsSync(assetDir)) {
    err(where, `缺少素材文件夹 source/_posts/${slug}/（cover 和正文图片都放这里）`);
  }
  const cover = data.cover ?? '';
  if (/^https?:\/\//.test(cover) || cover.startsWith('/')) {
    err(where, 'cover 必须是素材文件夹内的文件名（如 cover.webp），不允许外链或站点级图片');
  } else if (cover) {
    referenced.add(cover);
    if (!/^cover\.(?:webp|png|jpg|jpeg)$/.test(cover)) err(where, '封面文件名必须是 cover.webp/png/jpg');
    const coverPath = join(assetDir, cover);
    if (!existsSync(coverPath)) err(where, `封面不存在：source/_posts/${slug}/${cover}`);
    else if (statSync(coverPath).size > MAX_COVER_BYTES) err(where, `封面超过 ${MAX_COVER_BYTES / 1024}KB，请压缩或转 WebP`);
  }
  if (data.top_img && !/^https?:\/\//.test(data.top_img) && !data.top_img.startsWith('/')) {
    referenced.add(data.top_img);
    if (!existsSync(join(assetDir, data.top_img))) err(where, `top_img 不存在：source/_posts/${slug}/${data.top_img}`);
  }

  // Body image references: {% asset_img file alt %} is the only allowed form.
  for (const m of body.matchAll(/\{%\s*asset_img\s+(\S+)(?:\s+([^%]*?))?\s*%\}/g)) {
    const [, file, alt] = m;
    if (/^https?:\/\//.test(file)) err(where, `正文图片不允许外链：${file}`);
    else {
      referenced.add(file);
      if (!existsSync(join(assetDir, file))) err(where, `引用的图片不存在：source/_posts/${slug}/${file}`);
    }
    if (!alt?.trim()) err(where, `asset_img ${file} 缺少图片说明文字（alt）`);
  }
  for (const m of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)) {
    err(where, `正文图片必须用 {% asset_img 文件名 说明 %} 引用素材文件夹，不要用 Markdown 图片语法：${m[2]}`);
  }
  if (/<img\s/i.test(body)) err(where, '正文不允许直接写 <img> 标签，用 {% asset_img %}');

  // Button tag: {% btn url,文字,图标,样式 %} — fields are comma-separated,
  // a missing comma glues the text into the URL and renders an empty button.
  for (const m of body.matchAll(/\{%\s*btn\s+([^%]*?)%\}/g)) {
    const [url = '', text = ''] = m[1].split(',').map((v) => v.trim());
    if (!url || /\s/.test(url) || !text) {
      err(where, `btn 按钮语法错误，应为 {% btn 链接,按钮文字,,blue larger %}（链接与文字之间必须有逗号）：${m[0]}`);
    }
  }
  // Airport reviews: the register button (invite link) sits right after the
  // opening "### 名称：直连机场" heading so readers find the entry at once;
  // the yellow pushpin sticky-note style in the theme relies on that adjacency.
  if (categories.includes('机场测评')) {
    if (!/^###\s+[^\n]*机场[^\n]*\n\s*\{%\s*btn\s/m.test(body)) {
      err(where, '机场测评的注册按钮必须紧跟文章开头的「### 名称：直连机场」分类标题（邀请链接，黄色图钉便利贴同行样式）');
    }
    if (/^##\s+注册信息\s*$/m.test(body)) {
      err(where, '机场测评不要再单独写「注册信息」章节，注册按钮统一放文章开头分类标题后');
    }
  }

  // Orphan / oversized / badly named assets.
  if (existsSync(assetDir)) {
    for (const name of readdirSync(assetDir)) {
      const fileWhere = `source/_posts/${slug}/${name}`;
      if (statSync(join(assetDir, name)).isDirectory()) {
        err(fileWhere, '素材文件夹内不允许再建子目录');
        continue;
      }
      if (!IMAGE_EXTS.includes(extname(name).toLowerCase())) err(fileWhere, '素材文件夹只放图片文件');
      if (!IMAGE_NAME_RE.test(name)) err(fileWhere, '图片文件名必须是小写英文 kebab-case，如 01-step-one.webp');
      if (statSync(join(assetDir, name)).size > MAX_IMAGE_BYTES) err(fileWhere, '图片超过 2MB，请压缩或转 WebP');
      if (!referenced.has(name)) err(fileWhere, '图片没有被文章引用（孤儿素材），引用它或删除它');
    }
  }

  // Markdown structure.
  const lines = body.split('\n');
  let inFence = false;
  let lastHeading = 1;
  for (const line of lines) {
    const fence = line.match(/^```(\S*)/);
    if (fence) {
      if (!inFence && !fence[1]) err(where, '代码块必须标注语言，如 ```bash');
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const heading = line.match(/^(#{1,6})\s/);
    if (heading) {
      const level = heading[1].length;
      if (level === 1) err(where, '正文不允许一级标题（#），标题已由 front-matter title 渲染');
      if (level > lastHeading + 1) err(where, `标题层级跳跃：${line.trim()}`);
      lastHeading = level;
    }
  }
  if (inFence) err(where, '代码块没有闭合');
  if (/\b(TODO|TBD|Lorem ipsum)\b/i.test(body)) err(where, '正文含 TODO/TBD/占位文字，发布前清掉');
  if (!body.includes('<!-- more -->') && body.length > 800) warn(where, '长文章建议加 <!-- more --> 控制首页摘要');
  for (const m of body.matchAll(/\]\((http:\/\/[^)\s]+)\)/g)) warn(where, `外链建议用 https：${m[1]}`);
}

if (slugs.length === 0) warn('source/_posts', '目前没有已发布文章');

// ---- Report ---------------------------------------------------------------
for (const w of warnings) console.log(`WARN  ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);
console.log(`\nQC: ${slugs.length} 篇文章，${errors.length} 个错误，${warnings.length} 个警告`);
process.exit(errors.length ? 1 : 0);
