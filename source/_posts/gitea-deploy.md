---
title: Gitea 部署教程：Docker Compose、二进制、四种数据库、Runner 与反向代理
date: 2026-12-28 00:55:00
updated: 2026-12-28 00:55:00
categories:
  - 教程
tags: [Gitea, Docker, Git, CI/CD, 自托管]
description: Gitea 28.5.0 部署教程：Docker Compose 与二进制两种装法，四种数据库，Actions Runner，Nginx/Caddy 反代与 GitHub 主题。
cover: cover.webp
---

Gitea 是用 Go 写的自托管 Git 服务：仓库、Issue、Pull Request、包仓库、Actions CI/CD 全在一个程序里，资源占用远小于 GitLab，树莓派都能跑。本文以当前最新版 **Gitea 28.5.0**（2026 年 12 月 17 日发布）为准，按官方文档一步步部署：Docker Compose 和二进制两种装法都讲，四种数据库（SQLite3、MySQL/MariaDB、PostgreSQL、MSSQL）都给配置，再加上 Actions Runner、Nginx/Caddy 反向代理和 GitHub 风格主题。小白照着命令抄就能跑，高级用户能看到每个配置为什么这么写。

先提醒三个网上老教程的过时点，本文全部按现行官方做法：

- **版本号**：Gitea 从 28.0.0 起去掉「1.」前缀，1.27.x 是旧编号最后一代。看到 `gitea:1.2x` 的教程都是旧的。
- **Runner 改名**：`act_runner` 已更名为 **Gitea Runner**，镜像 `gitea/runner`（当前 6.x），二进制叫 `gitea-runner`。老教程的 `gitea/act_runner` 镜像只剩遗留更新，新部署不要用。
- **镜像地址**：官方镜像在 `docker.gitea.com/gitea`，标签可选 `:latest`（稳定版）、`:28`（28.x 最新）、`:28.5.0`（锁定版本，生产推荐）。

<!-- more -->

## 先选路线：Docker 还是二进制，什么数据库

两种装法功能完全一样，区别只在运维方式：

- **Docker Compose**：升级、迁移、备份都方便，数据库一起编排。绝大多数人选这个。
- **二进制**：单个可执行文件 + systemd 服务，没有 Docker 依赖，适合已经有宿主机运维习惯、或机器不方便装 Docker 的场景。

数据库四选一，官方支持范围：SQLite3（免配置）、PostgreSQL 12+、MySQL 8.0+ / MariaDB 10.4+、MSSQL 2012 SP4+。怎么选：

- **SQLite3**：个人或小团队、单机部署，零维护。Gitea 官方明确支持生产使用，缺点是高并发写性能有限，且不能多实例共享。
- **PostgreSQL**：团队、多人、高并发的首选，官方文档示例也最完整。
- **MySQL/MariaDB**：已有 MySQL 运维经验或现成实例时选，注意字符集必须 utf8mb4（见下文）。
- **MSSQL**：已有 SQL Server 基础设施的企业环境。

下面 Docker 部分以 PostgreSQL 为完整示例，MySQL、SQLite3、MSSQL 给出差异配置；二进制部分四种数据库的建库语句和 app.ini 配置全给。

## 方式一：Docker Compose 部署（推荐）

### 第 1 步：准备目录和密钥

```bash
mkdir -p ~/gitea && cd ~/gitea
```

Gitea 需要一个唯一的 `SECRET_KEY`（加密数据库里的敏感数据，升级时必须保持不变，否则加密数据无法解密）。先生成：

```bash
docker run -it --rm docker.gitea.com/gitea:28.5.0 gitea generate secret SECRET_KEY
docker run -it --rm docker.gitea.com/gitea:28.5.0 gitea generate secret INTERNAL_TOKEN
```

把输出的两个值记下来，下面填进 compose。`INTERNAL_TOKEN` 不填安装向导会自动生成，但自己生成更可控。

### 第 2 步：写 docker-compose.yml（PostgreSQL 版）

```yaml
networks:
  gitea:
    external: false

services:
  server:
    image: docker.gitea.com/gitea:28.5.0
    container_name: gitea
    restart: always
    networks:
      - gitea
    volumes:
      - ./gitea:/data
      - /etc/timezone:/etc/timezone:ro
      - /etc/localtime:/etc/localtime:ro
    ports:
      - "3000:3000"
      - "222:22"
    environment:
      - USER_UID=1000
      - USER_GID=1000
      - GITEA__database__DB_TYPE=postgres
      - GITEA__database__HOST=db:5432
      - GITEA__database__NAME=gitea
      - GITEA__database__USER=gitea
      - GITEA__database__PASSWD=改成你的强密码
      - GITEA__security__SECRET_KEY=上一步生成的SECRET_KEY
      - GITEA__security__INTERNAL_TOKEN=上一步生成的INTERNAL_TOKEN
    depends_on:
      - db

  db:
    image: docker.io/library/postgres:18
    restart: always
    environment:
      - POSTGRES_USER=gitea
      - POSTGRES_PASSWORD=改成你的强密码
      - POSTGRES_DB=gitea
    networks:
      - gitea
    volumes:
      - ./postgres:/var/lib/postgresql
```

逐项说明：

- `USER_UID/USER_GID` 要和宿主机上 `./gitea` 目录的属主一致，否则容器启动会因权限报错。用绑定挂载目录时，先 `sudo chown -R 1000:1000 ./gitea`。
- 端口 `3000:3000` 是 Web 界面；`222:22` 是容器内 SSH 服务映射到宿主机 222（避开宿主机自己的 sshd 22 端口）。左边是宿主机端口，可按需改。
- `GITEA__database__*` 是 Gitea 的环境变量配置语法：`GITEA__段名__键名=值`，等价于 app.ini 里 `[database]` 段的配置，启动时自动写入。数据库主机名写 `db`（compose 服务名），不要写 localhost。
- 两个 `PASSWD/PASSWORD` 必须一致，改成你自己的强密码。
- 这是官方的 rootful 镜像。另有 rootless 镜像，卷路径不同，**不能只改 image 名切换**，要用 rootless 请按官方 rootless 文档整套配置。

### 第 3 步：启动并完成安装向导

```bash
docker compose up -d
docker compose ps
docker compose logs -f server
```

浏览器打开 `http://服务器IP:3000`，进入安装向导。数据库字段已被环境变量预填（类型 PostgreSQL、主机 `db:5432`），你只需要确认/填写：

- **站点标题**：随意，如「我的 Git」。
- **服务器域名 / Gitea 基础 URL**：现在先填 `http://服务器IP:3000/`；后面做反向代理绑域名时改成 `https://git.你的域名/`（改法见反代章节，`ROOT_URL` 必须和实际访问地址一致，否则克隆地址、邮件链接都会错）。
- **SSH 服务端口**：填 222（和 compose 映射一致，这样页面上给出的 SSH 克隆地址才对）。
- **管理员账号**：在向导底部创建第一个管理员，务必设强密码。

点「立即安装」，几秒后跳转到首页，部署完成。

### 换其他数据库怎么改

**SQLite3（最简）**：删掉整个 `db` 服务和 `depends_on`，server 的环境变量只留 `USER_UID/USER_GID` 与两个密钥，安装向导里数据库类型选 SQLite3 即可，数据文件在 `/data/gitea/gitea.db`。

**MySQL/MariaDB**：server 环境变量改为：

```yaml
      - GITEA__database__DB_TYPE=mysql
      - GITEA__database__HOST=db:3306
      - GITEA__database__NAME=gitea
      - GITEA__database__USER=gitea
      - GITEA__database__PASSWD=改成你的强密码
```

db 服务换成：

```yaml
  db:
    image: docker.io/library/mysql:8
    restart: always
    environment:
      - MYSQL_ROOT_PASSWORD=改成你的root强密码
      - MYSQL_USER=gitea
      - MYSQL_PASSWORD=改成你的强密码
      - MYSQL_DATABASE=gitea
    networks:
      - gitea
    volumes:
      - ./mysql:/var/lib/mysql
```

注意：Gitea 要求 MySQL 数据库字符集为 `utf8mb4`、排序规则大小写敏感（如 `utf8mb4_bin`）。用官方 mysql 镜像自动建库时默认字符集可能不是 utf8mb4，装完后若出现 emoji/中文存不进去的 `Incorrect string value` 错误，就是这个原因；稳妥做法是启动后进 MySQL 手动确认/重建库（语句见二进制章节的建库部分），或给 db 服务加启动参数 `--character-set-server=utf8mb4 --collation-server=utf8mb4_bin`。MariaDB 同理，`DB_TYPE` 仍填 `mysql`。

**MSSQL**：官方 compose 示例只给了 MySQL 和 PostgreSQL，MSSQL 一般是连已有 SQL Server 实例：server 环境变量 `DB_TYPE=mssql`、`HOST=sqlserver地址:1433`、`NAME/USER/PASSWD` 按实例填写，数据库需预先按二进制章节的 MSSQL 建库语句创建（大小写敏感排序规则）。没有现成 SQL Server 的话不建议为了 Gitea 新装。

### Docker 版升级

改 compose 里的镜像标签 → `docker compose pull` → 先备份（见文末）→ `docker compose up -d` 重建容器。`SECRET_KEY` 保持不变。

## 方式二：二进制部署

适合不用 Docker 的服务器。以下以 Linux amd64 为例，其他架构把文件名后缀换成 `linux-arm64`、`linux-arm-6` 等。

### 第 1 步：下载并校验

```bash
wget https://dl.gitea.com/gitea/28.5.0/gitea-28.5.0-linux-amd64
wget https://dl.gitea.com/gitea/28.5.0/gitea-28.5.0-linux-amd64.asc
gpg --keyserver hkps://keys.openpgp.org --recv 7C9E68152594688862D62AF62D9AE806EC1592E2
gpg --verify gitea-28.5.0-linux-amd64.asc gitea-28.5.0-linux-amd64
```

看到 `Good signature from "Teabot <teabot@gitea.io>"` 说明文件可信。也可以用 Sigstore/cosign 校验 `.sigstore.json` 包，官方文档有命令。

### 第 2 步：建 git 用户和目录

Gitea 需要 Git 2.25.0+，先 `git --version` 确认。然后建专用系统用户（Debian/Ubuntu）：

```bash
sudo adduser --system --shell /bin/bash --gecos 'Git Version Control' \
  --group --disabled-password --home /home/git git

sudo mkdir -p /var/lib/gitea/{custom,data,log}
sudo chown -R git:git /var/lib/gitea/
sudo chmod -R 750 /var/lib/gitea/
sudo mkdir /etc/gitea
sudo chown root:git /etc/gitea
sudo chmod 770 /etc/gitea

sudo mv gitea-28.5.0-linux-amd64 /usr/local/bin/gitea
sudo chmod +x /usr/local/bin/gitea
```

Fedora/RHEL/CentOS 建用户命令不同：`groupadd --system git` 后 `adduser --system --shell /bin/bash --comment 'Git Version Control' --gid git --home-dir /home/git --create-home git`。

### 第 3 步：准备数据库（四选一）

**SQLite3**：无需任何准备，向导里选 SQLite3，路径默认即可。

**MySQL/MariaDB**（字符集 utf8mb4、排序规则大小写敏感，这是硬性要求）：

```sql
CREATE DATABASE giteadb CHARACTER SET 'utf8mb4' COLLATE 'utf8mb4_bin';
CREATE USER 'gitea'@'localhost' IDENTIFIED BY '改成你的强密码';
GRANT ALL PRIVILEGES ON giteadb.* TO 'gitea'@'localhost';
FLUSH PRIVILEGES;
```

数据库在远程时，把 `/etc/mysql/my.cnf` 的 `bind-address` 改为可达地址，用户主机部分相应放宽。

**PostgreSQL**：

```sql
CREATE ROLE gitea WITH LOGIN PASSWORD '改成你的强密码';
CREATE DATABASE giteadb WITH OWNER gitea TEMPLATE template0
  ENCODING UTF8 LC_COLLATE 'en_US.UTF-8' LC_CTYPE 'en_US.UTF-8';
```

`LC_COLLATE/LC_CTYPE` 按你的 locale 调整。远程连接改 `postgresql.conf` 的 `listen_addresses` 并配 `pg_hba.conf`；PostgreSQL 12/13 还需启用 SCRAM-SHA-256 密码加密。

**MSSQL**（以管理员执行，数据库必须大小写敏感排序规则）：

```sql
CREATE LOGIN gitea WITH PASSWORD = '改成你的强密码';
CREATE DATABASE giteadb COLLATE Latin1_General_CS_AS;
USE giteadb;
CREATE USER gitea FOR LOGIN gitea;
ALTER ROLE db_owner ADD MEMBER gitea;
ALTER DATABASE giteadb SET READ_COMMITTED_SNAPSHOT ON;
```

不想给 db_owner 的话，升级时至少需要 db_ddladmin、db_datareader、db_datawriter 三个角色。建完从 Gitea 服务器用 `sqlcmd -S 数据库地址 -U gitea -d giteadb` 测连通。

数据库连接走 TLS 时，app.ini `[database]` 段设 `SSL_MODE`：PostgreSQL 用 `verify-full`，MySQL/MariaDB 用 `true`。

### 第 4 步：systemd 服务

创建 `/etc/systemd/system/gitea.service`：

```ini
[Unit]
Description=Gitea (Git with a cup of tea)
After=syslog.target
After=network.target
# 数据库在本机时按需取消注释对应行
#After=mariadb.service
#After=mysql.service
#After=postgresql.service

[Service]
RestartSec=2s
Type=simple
User=git
Group=git
WorkingDirectory=/var/lib/gitea/
Environment=USER=git HOME=/home/git GITEA_WORK_DIR=/var/lib/gitea
ExecStart=/usr/local/bin/gitea web -c /etc/gitea/app.ini
Restart=always

[Install]
WantedBy=multi-user.target
```

启动：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now gitea
sudo systemctl status gitea
```

浏览器打开 `http://服务器IP:3000` 完成安装向导：数据库类型、主机、库名、用户、密码按第 3 步填；域名/基础 URL、SSH 端口（用宿主机 sshd 时填 22，用 Gitea 内置 SSH 时在 app.ini 开 `START_SSH_SERVER` 并填对应端口）、管理员账号同 Docker 章节说明。

想跳过向导全自动部署：启动前自己写好 `/etc/gitea/app.ini`（数据库段 + `[security]` 段的 `INSTALL_LOCK = true`、`SECRET_KEY`、`INTERNAL_TOKEN`，密钥用 `gitea generate secret SECRET_KEY` 生成），再启动服务。

二进制升级：备份后把新版二进制覆盖 `/usr/local/bin/gitea`（**路径不要变**，否则仓库 hooks 里写死的路径失效、push 会报错；万一变了，到站点管理里执行「重新同步所有仓库的 git hooks」），然后 `systemctl restart gitea`。

## Gitea Actions 与 Runner

Gitea 自带 Actions（语法兼容 GitHub Actions），默认启用，但**它自己不执行任务**，需要至少注册一个 Runner。Runner 要求：Gitea 1.26.2+ 且 Actions 已启用；runner 机器 PATH 里有 Git 2.34.1+；容器任务需要 Docker 或 Podman。任务在什么环境跑由标签决定：`ubuntu-latest:docker://镜像` 表示在该镜像容器里跑，`macos:host` 表示直接在 runner 宿主机跑（无隔离，只给可信仓库用）。

### 第 1 步：拿注册令牌

管理员登录 Gitea → 右上角头像 → **站点管理 → Actions → Runners → 创建新的 Runner**，页面会给出注册令牌。令牌分站点级（所有仓库可用）、组织级、仓库级，按需要选层级创建。

### 第 2 步：Docker 方式跑 Runner（推荐）

官方推荐 dind 镜像（自带 Docker 守护进程，任务容器与宿主机 Docker 隔离）：

```yaml
services:
  runner:
    image: docker.io/gitea/runner:6-dind
    restart: always
    privileged: true
    environment:
      GITEA_INSTANCE_URL: https://git.你的域名
      GITEA_RUNNER_REGISTRATION_TOKEN: 上一步的注册令牌
      GITEA_RUNNER_NAME: runner-1
      GITEA_RUNNER_LABELS: ubuntu-latest:docker://docker.gitea.com/runner-images:ubuntu-latest
    volumes:
      - ./data:/data
      - runner-docker:/var/lib/docker

volumes:
  runner-docker:
```

`docker compose up -d` 后首次启动自动注册，`/data` 里保存 `.runner` 注册信息（**必须持久化**，丢了要重新注册），`runner-docker` 卷缓存任务镜像。回 Gitea 的 Runners 页面看到状态 Idle 即成功。

三种镜像风味怎么选：`6-dind`（推荐，自带守护进程，需 `--privileged`）；`6-dind-rootless`（以 UID 1000 跑守护进程，宿主机需支持 rootless Docker，AppArmor 机器还要配 profile）；`6`（用外部守护进程，挂宿主机 `/var/run/docker.sock`——**这等于把宿主机 root 权限交给任务，只限完全可信的仓库**）。标签 `6` 跟随最新 6.x，也可锁定具体版本如 `6.2.1-dind`。

### 第 3 步：二进制方式跑 Runner

从 gitea.com/gitea/runner 的发布页下载对应平台的 `gitea-runner` 二进制，注册并启动：

```bash
chmod +x gitea-runner
./gitea-runner register \
  --instance https://git.你的域名 \
  --token 上一步的注册令牌 \
  --name runner-1 \
  --labels ubuntu-latest:docker://docker.gitea.com/runner-images:ubuntu-latest
./gitea-runner daemon
```

长期运行用 systemd 托管 `gitea-runner daemon`（工作目录放注册生成的 `.runner` 文件）。JS 类 action 和 `hashFiles()` 需要 Node.js，runner 默认自动下载 Node 24；下载不了的环境在 PATH 里预装 node，或在 runner 配置里关掉自动下载。

### 第 4 步：验证

在任意仓库建 `.gitea/workflows/demo.yaml`：

```yaml
name: Gitea Actions Demo
on: [push]
jobs:
  Explore-Gitea-Actions:
    runs-on: ubuntu-latest
    steps:
      - run: echo "🎉 由 ${{ gitea.event_name }} 事件触发"
      - uses: actions/checkout@v4
      - run: echo "仓库 ${{ gitea.repository }} 已克隆"
```

push 后到仓库 Actions 页看运行结果。注意 MySQL 数据库字符集不是 utf8mb4 时，带 emoji 的工作流名会报 `Incorrect string value` 错误——这正是前面强调 utf8mb4 的原因。`uses:` 引用的 action 默认从 GitHub 拉取，内网环境需在 app.ini `[actions]` 段配置默认 action 仓库地址。

## 反向代理（绑域名 + HTTPS）

Gitea 本体监听 3000，生产环境应在前面加反向代理做域名和 HTTPS。通用要求（官方文档）：

- app.ini `[server] ROOT_URL` 设为公开地址，如 `ROOT_URL = https://git.你的域名/`（Docker 版用环境变量 `GITEA__server__ROOT_URL`，同时 `GITEA__server__DOMAIN=git.你的域名`、`GITEA__server__SSH_DOMAIN=git.你的域名`）。
- 转发时不要解码 URI；透传原始 Host 和协议（`X-Forwarded-Proto`）；`X-Real-IP` 覆写为客户端真实 IP。
- WebSocket（`/-/ws`）需要 HTTP/1.1 并转发 Upgrade/Connection 头。
- 上传大文件报 413 时调大代理的请求体上限。

### Nginx

```nginx
server {
    listen 443 ssl;
    server_name git.你的域名;

    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    location / {
        client_max_body_size 512M;
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection $http_connection;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

证书用 certbot 或 acme.sh 申请即可，`ssl_certificate` 要用含中间证书的完整链。80 端口另加一个 server 块 301 跳转到 https。用 Nginx Proxy Manager 的话：开启 Websockets Support，自定义 location 里只加 `client_max_body_size 512M;`，不要重复加它默认已有的 Host 等头，否则起不来。

### Caddy

Caddy 自动申请和续期 HTTPS 证书，配置最简。Caddyfile 里加：

```text
git.你的域名 {
    reverse_proxy localhost:3000 {
        header_up X-Real-IP {remote_host}
    }
}
```

前提是域名已解析到本机、80/443 端口可达，Caddy 会自动完成证书签发。请求体大小 Caddy 默认不限，大文件上传无需额外配置。

### 子路径部署（可选）

想挂在 `https://域名/gitea/` 子路径下：`ROOT_URL` 带上子路径，代理转发时剥掉前缀，容器仓库的 `/v2` 也要转发到 Gitea，`/login/oauth/` 做 308 重定向到子路径下。Nginx 和 Caddy 的完整子路径配置官方反代文档都有现成片段。没有特殊需求建议用独立子域名，省事且兼容性最好。

反代完成后，把 compose 里的 `3000:3000` 改为只绑本机 `127.0.0.1:3000:3000`，避免绕过代理直连；SSH 的 222 端口保持对外。

## 高级设置：GitHub 风格主题

[lutinglt/gitea-github-theme](https://github.com/lutinglt/gitea-github-theme) 把 Gitea 界面做成 GitHub 风格，不只是配色，连样式细节都对齐。当前版本 v28.5.0，与 Gitea 版本号保持一致（主题 28.x 适用于 Gitea 28.0.0 至 29.0.0 之前；只维护最新版）。浏览器要求 Chrome/Edge 120+、Firefox 121+、Safari 16.5+（用了新 CSS 特性）。

### 安装 CSS 主题

1. 到主题仓库 Release 页下载 `theme-github.tar.gz`（基础包；另有色盲、高对比、粉色、Catppuccin 等变体包），解压出 `theme-github-*.css` 文件。
2. 放到 Gitea 自定义目录的 `public/assets/css` 下（目录不存在就手动建）：
   - Docker 版：宿主机 `./gitea/gitea/public/assets/css/`（对应容器 `/data/gitea/public/assets/css/`）。
   - 二进制版：`/var/lib/gitea/custom/public/assets/css/`。
3. 改 app.ini `[ui]` 段的 `THEMES`，把主题名（CSS 文件名去掉 `theme-` 前缀和 `.css` 后缀）追加进去：

```ini
[ui]
THEMES = gitea-auto, gitea-light, gitea-dark, github-auto, github-light, github-dark, github-soft-dark
```

不写 `THEMES` 时 Gitea 会启用全部已发现的主题。注意自动明暗主题（github-auto）需要 light 和 dark 两个 CSS 文件都在。

4. 重启 Gitea（Docker：`docker compose restart server`；二进制：`systemctl restart gitea`），到个人设置 → 外观里选新主题。想全站默认就再设 `DEFAULT_THEME = github-auto`。

### 可选：模板与翻译文件

主题包还有模板文件（`theme-github-templates.tar.gz`），能把布局也改得更像 GitHub，放进自定义目录的 `templates` 下重启即可。但官方明确警告：**模板不要跨版本使用**，可能导致功能缺失甚至实例起不来；且模板作用于整个实例、影响所有主题。翻译文件（`theme-github-translations.tar.gz`）放 `options/locale`，仅配合模板提供非英文支持时需要。求稳的话只装 CSS 主题就够了，升级 Gitea 时同步更新主题到对应版本。

## 备份与日常维护

- **备份**：停掉 Gitea 后执行 `gitea dump` 生成 ZIP（含仓库、附件、配置、SQL 转储）。MySQL/PostgreSQL 另用原生工具再导一份（`mysqldump` / `pg_dump`），官方说明 XORM 导出的 SQL 偶有导入问题，原生转储更可靠。Docker 版备份就是打包 `./gitea` 目录加数据库卷/转储。
- **恢复**：空数据库 + 干净目录，导入数据库转储，把 app.ini、自定义文件、附件、LFS、包文件放回原路径再启动。备份恢复全程保持 Gitea 停止状态。
- **健康检查**：`gitea doctor check -c /etc/gitea/app.ini`（以 git 用户运行）。
- **关注册**：公开实例建议在 app.ini `[service]` 段设 `DISABLE_REGISTRATION = true`，或开启邮箱验证，避免被滥用。
- **升级顺序**：先备份 → 升 Gitea → 同步升 Runner 与主题到对应版本 → 验证 Actions 和主题正常。

## 常见问题

- **克隆地址是 localhost 或 IP**：`ROOT_URL`/`DOMAIN` 没改对，按反代章节改完重启。
- **SSH 克隆连不上**：确认 compose 映射端口与向导里填的 SSH 端口一致（本文 222），防火墙放行该端口；克隆地址应形如 `ssh://git@域名:222/用户/仓库.git`。
- **容器起不来报权限错误**：`USER_UID/USER_GID` 与 `./gitea` 目录属主不一致，`chown` 对齐。
- **Actions 任务一直排队**：没有在线 Runner，或工作流 `runs-on` 标签与 Runner 注册标签对不上。
- **push 报 hooks 路径不存在**：二进制被移动/改名过，站点管理里重新同步 hooks。
- **端口被占用 `bind: address already in use`**：改 app.ini `[server] HTTP_PORT` 并同步 `ROOT_URL`，或 compose 里换宿主机映射端口。

## 参考资料

- Gitea 官方文档：[Docker 安装](https://docs.gitea.com/installation/install-with-docker)、[二进制安装](https://docs.gitea.com/installation/install-from-binary)、[数据库准备](https://docs.gitea.com/installation/database-prep/)、[反向代理](https://docs.gitea.com/administration/reverse-proxies)、[Runner](https://docs.gitea.com/usage/actions/act-runner)
- 主题：[lutinglt/gitea-github-theme](https://github.com/lutinglt/gitea-github-theme)

照本文顺序走：选路线 → 装 Gitea → 绑域名反代 → 注册 Runner → 换主题，一台完整的自托管 Git 服务就上线了。
