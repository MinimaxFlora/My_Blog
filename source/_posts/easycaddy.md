---
title: EasyCaddy：带精选插件的 Caddy 构建，签名 APT 源一键安装
date: 2026-12-21 13:10:00
updated: 2026-12-21 13:10:00
categories:
  - 教程
tags: [Caddy, EasyCaddy, APT, 反向代理]
description: EasyCaddy 是带 DNS、限流、安全、L4、WebDAV、缓存、GeoIP2 等插件的 Caddy 非官方构建，通过签名 APT 源分发，一条命令安装。
cover: cover.webp
---

Caddy 是很好用的 Web 服务器，自动 HTTPS、配置简单。但官方二进制不带第三方插件，想用 Cloudflare DNS 验证、限流、四层代理这些功能，就得自己用 xcaddy 编译，每次升级还要重编一遍。EasyCaddy 就是解决这个问题的：我维护的一套带精选插件的 Caddy 构建，打包成 Debian 包，通过签名 APT 源分发，`apt` 就能装和升级。

先声明：EasyCaddy 是非官方构建，与 Caddy 项目没有隶属或背书关系，Caddy 及标志是其所有者的商标。当前版本跟随上游 **v2.11.9**。

<!-- more -->

## 它解决什么问题

- **不用自己编译**：插件已经编进二进制，装上就能用
- **升级走 APT**：不用每次手动下载、替换二进制，`apt update` 后正常升级
- **版本可追溯**：插件版本全部锁定记录，不追浮动分支；发布带 SHA-256 校验、构建信息和 CycloneDX SBOM
- **多架构**：八个 Linux 架构都有构建，软路由、ARM 板子、x86 服务器都能用

## 内置了哪些插件

一共 11 个模块，都是实际部署里常用的：

- **caddy-dns/cloudflare、alidns、tencentcloud**：三家 DNS 服务商的 DNS-01 验证，申请通配符证书、内网域名证书必备
- **mholt/caddy-ratelimit**：请求限流，防刷接口、防爆破
- **greenpau/caddy-security**：认证授权、MFA、OAuth/OIDC 门户，给后台加登录保护
- **mholt/caddy-l4**：四层 TCP/UDP 代理和 SNI 路由，一个端口分流多个服务
- **mholt/caddy-dynamicdns**：动态 DNS，家里宽带 IP 变了自动更新解析
- **mholt/caddy-webdav**：WebDAV 文件服务
- **caddyserver/cache-handler**：HTTP 响应缓存
- **zhangjiayin/caddy-geoip2**：按 GeoIP2 地理位置做匹配规则（需要自备 MaxMind 数据库）
- **WeidiDeng/caddy-cloudflare-ip**：套了 Cloudflare 时还原真实客户端 IP

每个模块的版本、用途、许可证、兼容性都记录在仓库的 `config/plugins.lock.json` 里，CI 构建后会检查预期模块确实在二进制里。

## 一键安装

Debian / Ubuntu 一条命令：

```bash
curl -fsSL https://caddy.tatalvpai.vip/install.sh | sudo bash
```

安装脚本会做这些事：检查系统和架构、下载仓库公钥并核对完整指纹、添加 APT 源和包锁定（pin）、禁用检测到的官方 Caddy APT 源（避免同名同版本装错源）、安装或重装 Caddy、检查预期模块、校验现有 Caddyfile、尝试启动 systemd 服务。

想先看它会改什么、不真改系统，加 `--dry-run`：

```bash
curl -fsSL https://caddy.tatalvpai.vip/install.sh | sudo bash -s -- --dry-run
```

## 手动配置 APT 源

不想跑脚本也可以自己配：

```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg

curl -fsSL https://caddy.tatalvpai.vip/public.key \
  | sudo gpg --dearmor -o /usr/share/keyrings/easycaddy-archive-keyring.gpg

echo "deb [signed-by=/usr/share/keyrings/easycaddy-archive-keyring.gpg] https://caddy.tatalvpai.vip/ ./" \
  | sudo tee /etc/apt/sources.list.d/easycaddy.list

printf 'Package: caddy\nPin: origin "caddy.tatalvpai.vip"\nPin-Priority: 1001\n' \
  | sudo tee /etc/apt/preferences.d/easycaddy

sudo apt update
sudo apt install --reinstall caddy
```

信任公钥前建议核对指纹：

```text
5D07 1390 261F C2DE BE57  7C7B 129D C816 26FF 07EE
```

两个注意点：

- 包名和版本号故意与上游一致，所以已经装了同版本时普通 `apt install caddy` 会说已是最新，要用 `--reinstall` 从 EasyCaddy 源重装
- **不要和官方 Caddy APT 源同时启用**，两边都是同名同版本的 `caddy` 包，会装错。安装脚本会自动禁用官方源，手动配置的自己关掉，并保留 pin 锁定

## 验证和升级

```bash
caddy version
caddy list-modules | grep -E 'dns.providers|rate_limit|security|layer4|dynamic_dns|webdav|cache|geoip2|cloudflare'
```

升级走 APT：

```bash
sudo apt update
sudo apt install --only-upgrade caddy
```

**不要用 `caddy upgrade`**，那会下载上游官方二进制覆盖掉 EasyCaddy 的，插件就没了。

APT 站保留最近三个版本，更老的包在 GitHub Releases 里。

## 支持的架构

amd64、arm64、armv7、armv5、ppc64le、riscv64、s390x 都进 APT 源；armv6 只有 GitHub Release 的 .deb 和 tar.gz，因为上游 Debian 包把 armv6 和 armv7 都标成 `armhf`，同一个 APT 索引里放不下两个同名同版本同架构的包，APT 里的 armhf 是 armv7 构建。

兼容性如实说明：Debian 13 amd64 做过完整运行时验证（APT 安装、重装、模块加载、systemd 启动、HTTP 冒烟测试）；其他架构和系统版本是交叉编译加打包检查，没有逐台真机验证，交叉编译成功不等于真机跑过。

## 构建和发布方式

整个构建在 GitHub Actions 自动化：

1. 解析上游最新稳定版（或手动指定 tag）
2. 用 xcaddy 按 `plugins.lock.json` 的锁定版本构建
3. 下载同版本官方 .deb，校验上游 SHA-512，替换二进制、应用打包修复后重新打包
4. 发布 GitHub Release（校验和、SBOM、构建信息）和签名 APT 仓库

每周一自动检查上游新稳定版，有新版自动构建发布，也可以手动触发。不维护 Caddy 的 fork，每次都从官方 release tag 构建。

## 写在最后

EasyCaddy 的定位很简单：让常用 Caddy 插件开箱即用、升级省心，同时把版本、校验、来源都做得可追溯。仓库在 [github.com/MinimaxFlora/EasyCaddy](https://github.com/MinimaxFlora/EasyCaddy)，APT 源在 [caddy.tatalvpai.vip](https://caddy.tatalvpai.vip)，README 有中英日韩四语。插件的具体配置看各模块的上游文档，DNS 类模块需要对应服务商的凭据，GeoIP2 需要 MaxMind 数据库。
