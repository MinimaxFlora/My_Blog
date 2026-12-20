---
title: Docker 安装教程：官方脚本一键安装，附国内镜像加速
date: 2026-12-20 17:55:00
updated: 2026-12-20 17:55:00
categories:
  - 教程
tags: [Docker, Linux, 服务器]
description: 用 Docker 官方脚本在 Debian/Ubuntu 一键安装 Docker 与 Compose，国内服务器加阿里云镜像参数，再配镜像加速拉镜像不超时。
cover: cover.webp
---

在服务器上跑服务，现在基本都离不开 Docker：环境隔离、一条命令拉起、迁移方便。但国内服务器装 Docker 经常卡在下载这一步。这篇用最省事的官方脚本装，顺手把国内加速配好，几分钟搞定。

<!-- more -->

## 先说结论

- 安装：官方一键脚本，国内加 `--mirror Aliyun` 参数走阿里云镜像源
- 脚本会自动识别系统，Docker Engine 和 Compose 插件一起装好，不用再单独装 docker-compose
- 拉镜像慢：再配一个镜像加速地址

## 安装前准备

- 一台 Linux 服务器，Debian / Ubuntu 都行（本文以 Debian 为例，Ubuntu 命令相同）
- 能用 root 或 sudo
- 系统里没装过旧版 Docker；装过的话先卸载旧包，避免冲突：

```bash
sudo apt remove docker docker-engine docker.io containerd runc
```

## 一键安装

海外服务器直接跑官方脚本：

```bash
curl -fsSL https://get.docker.com | bash
```

国内服务器加上阿里云镜像参数，下载走国内源，快很多：

```bash
curl -fsSL https://get.docker.com | bash -s docker --mirror Aliyun
```

脚本会自动识别发行版、添加软件源、安装最新稳定版 Docker 和 Compose 插件。等它跑完就行，中间不用手动干预。

## 启动并设置开机自启

```bash
sudo systemctl enable --now docker
```

## 验证装好了没有

```bash
docker version
docker compose version
sudo docker run hello-world
```

能看到版本号、hello-world 容器打印出欢迎信息，就说明装好了。

不想每次都敲 sudo 的话，把当前用户加进 docker 组，重新登录后生效：

```bash
sudo usermod -aG docker $USER
```

注意：docker 组等同于 root 权限，只给可信用户加。

## 国内拉镜像加速

装好只是第一步，国内拉 Docker Hub 镜像经常超时。配一个镜像加速地址：编辑 `/etc/docker/daemon.json`（没有就新建）：

```json
{
  "registry-mirrors": ["https://dc.tatalvpai.vip"]
}
```

这是本站的 Docker 加速服务，也可以换成其他可用的加速源。保存后重启 Docker 生效：

```bash
sudo systemctl daemon-reload
sudo systemctl restart docker
docker info | grep -A2 "Registry Mirrors"
```

然后拉个镜像试试速度：

```bash
docker pull nginx:alpine
```

公共加速源会随政策变化，拉不动时换一个地址再试。也可以直接用加速域名拉镜像，不改配置：

```bash
docker pull dc.tatalvpai.vip/library/nginx:alpine
```

## 常用命令速查

```bash
docker ps                 # 查看运行中的容器
docker ps -a              # 查看所有容器
docker images             # 查看本地镜像
docker logs -f 容器名      # 跟踪容器日志
docker stop 容器名         # 停止容器
docker rm 容器名           # 删除容器
docker rmi 镜像名          # 删除镜像
docker system prune       # 清理无用镜像和容器，释放磁盘
```

用 Compose 管理多容器服务时，在项目目录放一个 `docker-compose.yml`，然后：

```bash
docker compose up -d      # 后台启动
docker compose down       # 停止并删除
docker compose logs -f    # 看日志
```

## 常见问题

- **脚本下载超时**：确认加了 `--mirror Aliyun`；还不行就检查服务器 DNS 和网络
- **docker 命令权限不够**：用 sudo，或者把用户加进 docker 组后重新登录
- **拉镜像一直转圈**：镜像加速没配或加速源失效，按上面换一个再试
- **装的是不是最新版**：官方脚本装最新稳定版；要固定版本走软件仓库手动装，生产环境更推荐仓库方式

## 写在最后

官方脚本 + 国内镜像参数，是目前装 Docker 最省事的组合：一条命令装好 Engine 和 Compose，再配个加速源，日常拉镜像基本无感。先把这一步打通，后面部署什么服务都顺了。
