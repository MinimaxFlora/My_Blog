---
title: ZeroWrt 7.4 内核版：x86_64 全功能固件，下载刷入教程
date: 2026-12-26 15:30:00
updated: 2026-12-26 15:30:00
categories:
  - 教程
tags: [ZeroWrt, OpenWrt, 内核7.4, x86_64, 固件]
description: ZeroWrt 7.4 内核版：kernel-7.4 分支源码编译的 x86_64 固件，集成 BBRv3、FullCone、Docker、HomeProxy、Nikki，附下载与刷入教程。
cover: cover.webp
---

ZeroWrt 7.4 内核版是我从源码编译的 x86_64 固件：源码是 zerowrt 组织的 kernel-7.4 分支（基于 OpenWrt main，测试内核 7.4），编译在 GitHub Actions 的 OpenWrt-Action 仓库完成，手动触发、零参数，产物固定发布到 `x86_64` Release。本文讲清它集成了什么、适合谁、怎么下载刷入、刷完怎么用。

<!-- more -->

## 界面一览

{% asset_img 01-screenshots.webp ZeroWrt 界面拼图：概览、FullCone 防火墙、Docker、OTA 在线升级、软件源、NFTables %}

六个页面依次是：系统概览、FullCone 防火墙、Docker、OTA 在线升级、软件源、NFTables，点开图片可看大图。

## 下载固件

<div class="download-box">
<a href="https://github.com/MinimaxFlora/OpenWrt-Action/releases/download/x86_64/zerowrt-x86-64-generic-squashfs-combined-efi.img.gz"><span class="dl-icon">📦</span><span class="dl-text"><b>点击下载 UEFI 版</b><span>zerowrt-x86-64-generic-squashfs-combined-efi.img.gz</span></span></a>
<a href="https://github.com/MinimaxFlora/OpenWrt-Action/releases/download/x86_64/zerowrt-x86-64-generic-squashfs-combined.img.gz"><span class="dl-icon">📦</span><span class="dl-text"><b>点击下载 BIOS 版</b><span>zerowrt-x86-64-generic-squashfs-combined.img.gz</span></span></a>
</div>

怎么选：近几年软路由、迷你主机、PVE/ESXi 虚拟机默认都是 UEFI 引导，选 UEFI 版；老机器或虚拟机选了传统 BIOS 引导，才用 BIOS 版。两个都是 squashfs 组合镜像，带 overlay 可恢复出厂。下载后建议到 [Release 页面](https://github.com/MinimaxFlora/OpenWrt-Action/releases/tag/x86_64) 核对 `sha256sums`，确认文件完整再刷。

## 这版固件是什么

和之前基于官方 ImageBuilder 组装的 ZeroWrt 不同，7.4 内核版是**全源码编译**：

- **源码**：zerowrt/zerowrt 的 kernel-7.4 分支，五个 feed（packages、luci、routing、telephony、video）同样收在 zerowrt 组织下，只保留 kernel-7.4 分支，依赖全部在自己名下。
- **内核**：Linux 7.4 测试内核（`CONFIG_TESTING_KERNEL=y`），比官方稳定版的 6.12 新两代，驱动和网络子系统更新。
- **编译**：GitHub Actions 手动触发，ubuntu-26.04 运行器，工具链用 GHCR 预编译缓存加速；推送代码不会自动编译，只有手动点才编。
- **发布**：每次编译替换同一个 `x86_64` Release，文件名保持默认命名，不堆积旧版本；同时发布签名 kmod 源到 kmod.tatalvpai.vip，内核 vermagic 变化时自动同步，装内核模块不会报哈希不匹配。

## 内核与网络优化

这是 7.4 版的核心卖点，全部编进固件、开箱生效：

- **BBRv3**：`kmod-tcp-bbr3`，新版拥塞控制，弱网和高延迟线路吞吐更好。
- **TCP Brutal**：`kmod-tcp-brutal`（HyNetworks v2.0.2），Hysteria2 的拥塞控制算法。
- **FullCone NAT**：`kmod-nft-fullcone`，全锥形 NAT，游戏联机、P2P、打洞类应用更友好。
- **MPTCP**：多路径 TCP 开启（含 IPv6），多线聚合场景可用。
- **BPF/BTF 全套**：`CONFIG_KERNEL_DEBUG_INFO_BTF=y`、XDP、sched-bpf，dae/honk 这类 eBPF 代理开箱能跑，不用再补 BTF。
- **CAKE + SQM**：智能队列管理，压制 bufferbloat，家里有人下载时游戏延迟不爆。
- **zram**：LZ4 压缩的 zram-swap，小内存机器也能稳。
- **dnsmasq-full**：完整版 DNS/DHCP，支持 nftset 分流。
- **nginx 版 LuCI**：LuCI 跑在 nginx 上（带 brotli、QUIC、stream 等模块），页面响应比 uhttpd 更快；主题是 Argon，简体中文界面。

## 硬件驱动覆盖

x86_64 软路由常见硬件基本一次配齐：

- **网卡**：Intel i40e、igb、igc（I225/I226）、ixgbe、Mellanox mlx4/mlx5、Realtek r8101/r8125/r8126/r8127/r8168、ngbe，USB 网卡 rtl8152 厂商驱动。
- **无线**：MediaTek MT7921/MT7922/MT7925/MT7927 固件与驱动、MT76x2、USB 无线 MT7921U，mac80211 用 backports 7.2（当前最新，与 7.4 内核正常搭配）。
- **存储与显示**：NVMe、USB 3.0/UAS、exFAT/F2FS/NTFS3/XFS 文件系统、Intel i915 核显驱动与固件、HDA 声卡。
- **手机共享网络**：usbmuxd + RNDIS/iPhone USB 共享驱动，插手机就能当 WAN。

## 内置应用一览

不用自己装源找包，常用功能都在固件里：

- **代理**：HomeProxy（sing-box）、Nikki（mihomo-meta），两个主流方案都给。
- **容器**：Docker 全套（cgroup、macvlan、overlay、btrfs/ext4 存储）+ Dockerman + Diskman，软路由直接跑容器。
- **网络工具**：DDNS（阿里云/Cloudflare/DNSPod 等六家）、UPnP、ZeroTier、frpc、Natmap、Socat、EQoS 限速、Watchcat 断线重连、Wake-on-LAN、L2TP。
- **DNS 与分流**：MosDNS、RTP2HTTPD（IPTV 组播转单播）、AirConnect（AirPlay 桥接）。
- **文件与共享**：Samba4、OpenList2、WebDAV、QuickFile、Mentohust（校园网认证）。
- **系统**：ttyd 网页终端、nlbwmon 流量统计、netspeedtest 测速、ramfree、OTA 在线更新、bash + bash-completion + 完整 GNU coreutils、htop、iperf3、vim、nano 等常用工具。

## 刷入方法

### 方法一：写盘工具（物理机）

1. 下载对应镜像，解压得到 `.img` 文件（或用支持 gz 的工具直接写）。
2. 用 balenaEtcher、Rufus 或 `dd` 把镜像写到系统盘（SSD/eMMC/U 盘）。注意会清空目标盘，先备份。
3. 开机进 BIOS，确认引导模式与镜像一致（UEFI 版开 UEFI，BIOS 版开 Legacy/CSM），把系统盘设为第一启动项。

### 方法二：PVE / ESXi 虚拟机

1. 下载镜像并解压，PVE 里用 `qm importdisk` 导入为虚拟机磁盘，机型选 q35、BIOS 选 OVMF（UEFI）对应 UEFI 版；ESXi 先把 img 转成 vmdk 再挂载。
2. 网卡直通或 virtio 桥接均可，内存建议 2GB 起（跑 Docker 建议 4GB+），磁盘 944MB rootfs 分区之外可再扩容 overlay。

### 方法三：已有 OpenWrt 在线升级

在 LuCI「系统 → 备份/升级」里上传镜像升级。跨内核大版本建议**不保留配置**全新刷入，避免旧配置与新内核/新包冲突；重要配置先导出备份，刷完按需恢复。

## 首次开机

- **管理地址**：`10.0.0.1`，浏览器打开进 LuCI（Argon 主题、中文界面）。
- **时区**：默认已设为 Asia/Shanghai（CST-8），不用再改。
- **WAN 口**：默认第一网口为 LAN，其余按需在「网络 → 接口」里划分；PPPoE 拨号在 WAN 接口协议里选 PPPoE 填账号密码。
- **改密码**：首次登录后立刻在「系统 → 管理权」设置 root 密码，并确认 SSH 只对内网开放。
- **扩容**：rootfs 分区 944MB，装 Docker 镜像或大包前，先在 Diskman 里把剩余磁盘扩给 overlay 或挂载到 `/opt`。

## 注意事项

- 7.4 是**测试内核**，驱动更新、性能更强，但稳定性预期低于官方稳定版；生产环境、不能断网的场景请先在备用机验证。
- 内核模块必须与固件 vermagic 一致：装 kmod 请用固件自带源（kmod.tatalvpai.vip 已按当前内核签名发布），不要混装官方源的 kmod。
- 每次新编译会替换 `x86_64` Release 的文件，下载链接不变，永远是最新一版；升级前看一眼 Release 发布时间。
- 刷机有风险，操作前备份配置和重要数据；虚拟机先快照再升级。

## 相关链接

- 固件下载与编译：[MinimaxFlora/OpenWrt-Action](https://github.com/MinimaxFlora/OpenWrt-Action)
- 源码：[zerowrt/zerowrt](https://github.com/zerowrt/zerowrt)（kernel-7.4 分支）
- kmod 签名源：[kmod.tatalvpai.vip](https://kmod.tatalvpai.vip/)
- 旧版 ZeroWrt（官方内核 + 三大签名源）介绍见站内《ZeroWrt：基于官方 OpenWrt 的定制固件》一文。
