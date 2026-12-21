---
title: OpenWrt 编译教程：从拉源码到出固件，v25.12.7 全流程详解
date: 2026-12-21 03:10:00
updated: 2026-12-21 03:10:00
categories:
  - 教程
tags: [OpenWrt, 编译, 固件, Linux]
description: OpenWrt v25.12.7 源码编译全流程：环境准备、拉源码、更新 feeds、menuconfig 选包、下载、编译、找固件，以及常见报错处理。
cover: cover.webp
---

想给自己的路由器编一个带指定插件的 OpenWrt 固件，或者想改内核配置、加驱动，就得自己编译。这篇按官方流程走一遍：以最新稳定版 v25.12.7 为例，从装依赖到拿到固件，每一步都说清为什么。第一次编大概要几小时，后面增量编译就快了。

<!-- more -->

## 先搞清三件事

- **编译机**：一台 Linux 电脑或服务器，推荐 Debian / Ubuntu。不要用 root 编译，OpenWrt 明确禁止 root 构建，用普通用户
- **磁盘和内存**：源码加构建产物至少预留 30GB，内存 8GB 起步，越多越快。固态硬盘体验好很多
- **网络**：要拉源码和几百个软件包的源码包，国内网络建议提前配好代理或镜像，不然卡在下载

只想换插件组合、不改内核的，其实不用全源码编译，用官方 ImageBuilder 组装只要几分钟，我的 ZeroWrt 就是这么做的。全源码编译适合要改内核、加驱动、深度定制的场景。

## 第一步：安装编译依赖

Debian / Ubuntu 执行：

```bash
sudo apt update
sudo apt install -y build-essential clang flex bison g++ gawk \
  gcc-multilib g++-multilib gettext git libncurses-dev libssl-dev \
  python3-setuptools rsync swig unzip zlib1g-dev file wget curl
```

这些是官方文档列的构建依赖：编译器、文本处理工具、ncurses（menuconfig 界面要用）、OpenSSL 头文件等。装完确认 `gcc --version` 和 `python3 --version` 正常。

## 第二步：拉取源码

```bash
git clone https://github.com/openwrt/openwrt.git
cd openwrt
git checkout v25.12.7
```

`git checkout v25.12.7` 是切到官方 v25.12.7 的发布标签，这样编出来的就是对应官方小版本的固件，软件源和内核模块都能和官方对齐。想编最新开发版就留在 master 分支，但稳定性自负。

国内拉 GitHub 慢的话，可以用本站的 GitHub 加速服务，或者先把仓库镜像到国内再克隆。

## 第三步：改默认时区和 IP（可选）

官方固件默认时区是 UTC、LAN 地址 `192.168.1.1`，想刷完就是自己的习惯，编译前改源码里的 `package/base-files/files/bin/config_generate`：

```bash
# 时区改成东八区
sed -i "s/timezone='UTC'/timezone='CST-8'/; s/zonename='UTC'/zonename='Asia\/Shanghai'/" package/base-files/files/bin/config_generate
# 默认 LAN 地址改成 192.168.188.1（按自己习惯改）
sed -i 's/192.168.1.1/192.168.188.1/' package/base-files/files/bin/config_generate
```

改之前先 `grep -n "timezone\|192.168" package/base-files/files/bin/config_generate` 确认行内容，不同版本写法可能略有差异。

## 第四步：更新并安装 feeds

feeds 是 OpenWrt 的软件包仓库集合，LuCI 界面和绝大多数插件都在 feeds 里，不在主源码里：

```bash
./scripts/feeds update -a
./scripts/feeds install -a
```

第一条把所有 feeds 仓库拉下来更新，第二条把 feeds 里的包链接进构建系统。少了这一步，menuconfig 里就选不到 LuCI 和插件。

想加第三方插件源，编辑 `feeds.conf.default` 加一行自己的源，再重新执行上面两条。第三方包也可以直接 `git clone` 到 `package/` 目录下，menuconfig 里一样能选。

小技巧：`feeds.conf.default` 默认走 `git.openwrt.org`，国内比较慢，可以把源地址换成 GitHub 镜像（`github.com/openwrt/packages.git` 等），注意保留文件里每行末尾的 commit 锁定值，那是和当前版本对齐的，不要删。

## 第五步：选目标和软件包（menuconfig）

```bash
make menuconfig
```

这是最关键的一步，在图形界面里选：

1. **Target System**：你的设备架构，比如 x86 就选 `x86`，NanoPi R4S 选 `Rockchip`
2. **Subtarget**：子平台，比如 x86 选 `x86_64`，Rockchip 选 `ARMv8`
3. **Target Profile**：具体设备型号，x86 一般选 `Generic x86/64`，开发板选对应板子
4. **LuCI → Collections**：勾上 `luci`，不然固件没有 Web 界面
5. **LuCI → Applications**：按需勾插件，比如 `luci-app-ddns`、`luci-app-upnp`
6. **LuCI → Themes**：选主题，比如 `luci-theme-argon`（需要对应 feeds 里有）
7. **LuCI → Translations**：勾中文语言包

操作方式：方向键移动，空格切换选中状态（`*` 是编进固件，`M` 是只编成 ipk 包不进固件，空是不编），`/` 可以搜索包名，选完保存退出。

以 x86_64 为例，一套常用配置是：

- **Target Images**：不需要 tar.gz 和 ext4 镜像就取消勾选；Root filesystem partition size 按磁盘改大，比如 1024（MB），装 Docker 和大插件不怕空间不够
- **Base system**：取消 `dnsmasq`，勾上 `dnsmasq-full`，功能完整（DHCPv6、DNSSEC 等）
- **LuCI → Collections**：勾 `luci`
- **LuCI → Modules → Translations**：勾 Simplified Chinese (zh_Hans)
- **LuCI → Applications**：按需勾插件

配错了想重来：`rm -rf tmp .config && make menuconfig` 重新选。

注意包的状态区别：想刷完就有的选 `*`；只想编出来以后手动装的选 `M`。内核模块如果选 `M` 又不装进固件，刷完是装不上的，因为内核哈希对不上——要么编进固件，要么用同版本 SDK 单独编。

## 第六步：下载源码包

```bash
make download -j$(nproc)
```

先把所有需要的源码包下载到 `dl/` 目录。单独跑这一步的好处是：下载失败能提前发现、单独重试，不用编到一半才卡住。下载不全的文件删掉重下：

```bash
find dl -size -1024c -exec rm -f {} \;
make download -j$(nproc)
```

## 第七步：开始编译

```bash
make -j$(nproc) V=s
```

`-j$(nproc)` 是用全部 CPU 核心并行编译，`V=s` 显示详细日志，出错时能看到卡在哪。第一次编译要编工具链、内核和全部软件包，视机器性能从 1 小时到几小时不等；之后改配置增量编译只要几分钟到几十分钟。

编译报错先别慌：去掉 `-j` 单线程重跑一次，报错位置会看得更清楚：

```bash
make -j1 V=s
```

## 第八步：找固件

编译成功后，固件在：

```text
bin/targets/<架构>/<子平台>/
```

比如 x86_64 是 `bin/targets/x86/64/`，里面有：

- `*-sysupgrade.bin`：已在用 OpenWrt 时升级用
- `*-factory.bin` / `*-combined.img.gz`：首次刷入用，x86 一般写盘用 combined 镜像
- `packages/`：编出来的 ipk 软件包
- `sha256sums`：校验文件，刷前核对一下完整性

## 常见问题

- **不要用 root 编译**：会直接报错停下，切普通用户
- **磁盘满了**：构建目录很吃空间，`make clean` 清产物，`make dirclean` 清得更彻底（工具链也删，下次重编工具链）
- **改了配置想重来**：删掉 `.config` 重新 menuconfig；想保存配置就把 `.config` 备份出来，下次放回去 `make defconfig` 展开
- **下载卡住**：多半是网络问题，配代理或换镜像后重跑 `make download`
- **插件选不到**：feeds 没更新安装，或者第三方源没加对，回到第三步
- **刷完没界面**：menuconfig 里忘了勾 luci，或者主题包没选对


## 内核 hash 对齐：为什么 kmod 装不上

这是自己编译最容易踩的坑，必须单独说清楚。

OpenWrt 的每个内核模块包（`kmod-*`）都绑定一个**内核 hash**，官方叫 vermagic。它由内核版本加内核配置算出来，写在 `kernel` 包的版本号里，形如 `6.12.122~a1b2c3d4...-r1`，中间那串就是 hash。安装 kmod 时系统会核对：包要求的 hash 和当前运行内核的 hash 不一致，直接拒绝安装，报错类似：

```text
Cannot satisfy the following dependencies for kmod-xxx:
    kernel (= 6.12.122~a1b2c3d4...-r1)
```

所以会出现这种情况：固件刷好了，官方软件源里的 kmod 却一个都装不上。原因就是你编的内核配置和官方不一样，hash 对不上。改了任何内核相关选项（驱动、内核功能、内核补丁），hash 都会变；只改用户态软件包（LuCI 插件等）不会变。

### 怎么和官方对齐

想让自己的固件能直接装官方源的 kmod，编译时用官方的构建配置，不要自己乱改内核选项：

```bash
# 以 x86_64、25.12.7 为例，下载官方构建配置
wget https://downloads.openwrt.org/releases/25.12.7/targets/x86/64/config.buildinfo -O .config
wget https://downloads.openwrt.org/releases/25.12.7/targets/x86/64/feeds.buildinfo -O feeds.conf
./scripts/feeds update -a
./scripts/feeds install -a
make defconfig
```

`config.buildinfo` 是官方编这个版本时用的完整 `.config`，`feeds.buildinfo` 锁定了 feeds 的具体 commit。用这套配置展开后，只在 menuconfig 里增删用户态软件包，不要动内核选项，编出来的内核 hash 就和官方一致，官方源的 kmod 能直接装。

其他架构把路径里的 `x86/64` 换成自己的目标目录即可，目录名和 `bin/targets/` 下的一致。

### 怎么查 hash 对没对上

在路由器上看当前内核的 hash：

```bash
opkg info kernel | grep Version
```

看官方源里 kmod 要求的 hash（以官方源为例）：

```bash
wget -qO- https://downloads.openwrt.org/releases/25.12.7/targets/x86/64/packages/Packages | grep -A2 '^Package: kernel$'
```

两边 `~` 后面那串一致，就能装；不一致，说明内核配置动过，要么按上面的方法用官方配置重编，要么自己编 kmod。

### 自己编 kmod 的正确方式

如果固件内核就是改过的，kmod 必须用**同一份源码、同一份配置**编，或者用官方对应版本的 SDK 编（前提是固件内核和官方一致）：

```bash
# 官方 SDK 在 downloads.openwrt.org 对应版本 targets 目录下
# 解压后在 SDK 目录里放包、选包、编译
./scripts/feeds update -a
./scripts/feeds install -a
make menuconfig   # 选要编的 kmod
make package/<包名>/compile V=s
```

我的三个软件源（opkg / package / docker.tatalvpai.vip）就是用对应官方版本的 SDK 编的，所以里面的 kmod 能装到同版本官方固件和 ZeroWrt 上；官方小版本一更新（比如 25.12.6 → 25.12.7），内核 hash 变了，源也要跟着重编，这就是为什么每次官方发新版我都要先重编软件源、再发固件。

一句话总结：**kmod 只认 hash 不认版本号，内核配置和官方一致才能装官方 kmod，改了内核就必须自己编 kmod。**

## 进阶：只编单个包

改了某个包想快速验证，不用全编：

```bash
make package/<包名>/compile V=s
```

编好的 ipk 在 `bin/packages/` 下，传到路由器上 `opkg install` 即可，前提是和固件同版本编译。

## 写在最后

OpenWrt 编译流程本身不复杂：装依赖、拉源码、更新 feeds、menuconfig 选包、下载、编译、找固件。难的是第一次把环境和网络打通，以及选包时搞清依赖。跑通一次之后，后面就是改配置、增量编译的日常了。

如果只想快速组装一个带常用插件的固件，可以直接用本站的 ZeroWrt，或者看我另一篇 ZeroWrt 介绍里说的 gh-action-imagebuilder 方案。
