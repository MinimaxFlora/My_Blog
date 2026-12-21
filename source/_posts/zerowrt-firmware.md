---
title: ZeroWrt：基于官方 OpenWrt 的定制固件，三大签名源 + OTA 在线更新
date: 2026-12-21 03:00:00
updated: 2026-12-21 03:00:00
categories:
  - 教程
tags: [ZeroWrt, OpenWrt, 路由器, 固件]
description: ZeroWrt 是基于官方 OpenWrt ImageBuilder 的定制固件，支持 x86-64 与 NanoPi R2S/R4S/R5S/R76S，内置三大签名软件源、OTA 更新与 BBR 优化。
cover: cover.webp
---

ZeroWrt 是我维护的一套 OpenWrt 定制固件。它不是从源码硬编的魔改版，而是基于官方 OpenWrt ImageBuilder 组装：内核和基础系统完全来自官方，插件、主题和优化来自我自己的三大签名软件源。这样既能跟上官方每个小版本的更新，又能把常用功能一次配齐。

<!-- more -->

## 一句话看懂 ZeroWrt

官方 OpenWrt 打底 + 自有签名源补插件 + 开箱优化 + OTA 在线更新，刷完就能用，不用自己折腾软件源和依赖。

## 支持的设备与版本

- **x86-64**：软路由、虚拟机、工控机，BIOS 与 UEFI 两种镜像
- **NanoPi R2S / R4S / R5S**：24.10 与 25.12 两个系列都有
- **NanoPi R76S**：25.12 系列
- 跟随官方最新小版本，目前是 **v24.10.8** 与 **v25.12.7**，官方出新版后重新组装发布

下载地址在 GitHub Releases，固件文件名全小写 `zerowrt-` 开头，按设备选对应的 sysupgrade 或 factory 镜像即可。

## 不是一个仓库，是一整条链

ZeroWrt 是多个仓库共同完成的结果，固件仓库本身只负责组装和发布，真正的功夫在依赖它的几个仓库里：

| 仓库 | 作用 |
| --- | --- |
| [ZeroWrt](https://github.com/MinimaxFlora/ZeroWrt) | 固件组装与发布，OTA 索引也在这里 |
| [gh-action-imagebuilder](https://github.com/MinimaxFlora/gh-action-imagebuilder) | 通用构建引擎，用官方 ImageBuilder 组装固件 |
| [openwrt_package](https://github.com/MinimaxFlora/openwrt_package) | 通用插件签名源，package.tatalvpai.vip |
| [openwrt_helloworld](https://github.com/MinimaxFlora/openwrt_helloworld) | 代理类插件签名源，opkg.tatalvpai.vip |
| [openwrt_docker](https://github.com/MinimaxFlora/openwrt_docker) | Docker 全家桶签名源，docker.tatalvpai.vip |

### gh-action-imagebuilder：构建引擎

这是一个通用的 GitHub Action，任何人都能用它组装自己的 OpenWrt 固件。它直接克隆三大软件源的索引分支，首启时把三个源域名和统一签名公钥写进系统；主题预设包含 Argon、Carbon、Vantage 等并带中文语言包；还会把 Docker、AdGuardHome、SQM、ZeroTier 等包锁定到自有源版本，避免官方源版本更高时把固件里验证过的版本顶掉。

### 三大签名软件源

三个源覆盖 3 种架构 × 24.10 / 25.12 两个系列，全部用同一把密钥签名，固件首启自动配好，装插件不用再手动加源、导公钥。

关键一点：源里的包是用对应官方版本的 SDK 容器精确编译的，内核模块的内核哈希和固件完全对齐。像 kmod-tcp-bbr3、vmlinux-btf 这种对内核版本极其敏感的包，哈希对不上就装不进去——这是很多第三方源最常见的坑，ZeroWrt 这条链从源头避开了。

- **openwrt_package**：通用插件源，主题、系统工具、常用 LuCI 应用都在这里
- **openwrt_helloworld**：代理类插件源，dae、honk 等核心先编、插件后编
- **openwrt_docker**：Docker、Dockerd、Containerd、Runc、Dockerman 全套，版本与固件对齐

## ZeroWrt 的优化有哪些

### 开箱即用

- 默认 LAN 地址 `10.0.0.1`，nginx + Argon 主题，界面流畅美观
- PPPoE 拨号开箱可用，不用再手动装 ppp 相关包
- 中文语言包齐全，常用插件带汉化

### 网络优化

- **BBR 拥塞控制**：x86-64 用 BBRv3（kmod-tcp-bbr3），Rockchip 设备用普通 BBR，按设备能力分配，不硬塞
- **SQM 流量整形**：锁定自有源版本，解决晚高峰缓冲膨胀，游戏和视频更稳
- **ZeroTier**：锁定自有源版本，异地组网开箱可用

### 系统优化

- **bash 登录 shell**：默认带 bash、bash-completion、nano 和完整 GNU coreutils，终端体验接近普通 Linux
- **zram 压缩内存**：首启自动按内存的 1/4 配置 zram（lz4 压缩），小内存设备更抗压
- **Docker 全家桶**：六个 Docker 包预装并锁定自有源，Dockerman 图形界面管理容器

### OTA 在线更新

固件内置 luci-app-ota，更新索引托管在 ota.tatalvpai.vip。新版本发布后，在 LuCI 界面里就能检查并在线升级，不用再下载固件手动刷。索引按设备和系列精确区分，x86 还分 BIOS / UEFI，不会下错包。

## 怎么刷

1. 到 [ZeroWrt Releases](https://github.com/MinimaxFlora/ZeroWrt/releases) 按设备下载对应固件
2. 已在用 OpenWrt 的，用 sysupgrade 镜像在 LuCI 里升级；新设备用 factory 镜像按设备常规方式写入
3. 刷完访问 `10.0.0.1` 登录，按自己网络改 LAN、拨号和无线设置
4. 后续小版本更新直接在 OTA 页面在线升级

刷机前记得备份原配置，跨大版本（24.10 ↔ 25.12）建议不保留配置升级。

## 写在最后

ZeroWrt 的思路很简单：官方负责内核和基础系统的可靠性，我负责把插件源、优化和更新体验做到开箱即用。三大签名源 + 构建引擎 + OTA 这条链打通之后，固件更新就是官方出新版、重新组装、用户在线升级的流水线，不再是每次刷机都重新折腾一遍。

项目地址：[github.com/MinimaxFlora/ZeroWrt](https://github.com/MinimaxFlora/ZeroWrt)，本站顶部菜单「ZeroWrt 固件合集」也能直达下载。
