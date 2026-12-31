---
title: ESXi 8.0 集成驱动版：RTL 网卡 + NVMe + 中文管理界面，家用小主机也能装
date: 2027-01-01 00:48:14
updated: 2027-01-01 00:48:14
categories:
  - 教程
tags: [ESXi, VMware, 虚拟化, 软路由]
description: 官方 ESXi 装不上家用小主机，多半是网卡和 NVMe 驱动缺失。这个集成版打入 RTL 网卡与 Community NVMe 驱动，放开不受支持 CPU，OSData 改小到 4GB，管理页面中文。
cover: cover.webp
top_img: cover.webp
keywords: ESXi,VMware,RTL8125,NVMe,虚拟化,集成驱动
---

家里的小主机、软路由想装 VMware ESXi，十有八九卡在第一步：安装器找不到网卡，或者找不到 NVMe 硬盘。官方镜像只带服务器级硬件的驱动，RTL8111 / 8125 这类消费级网卡和很多消费级 NVMe 盘不在支持名单里，装到一半就报 `No Network Adapters`。

这个集成版就是解决这个问题的：以官方 ESXi 8.0 底包为基础，把 RTL 网卡驱动和 Community NVMe 驱动规范地打进去，再放开不受支持的 CPU、把虚拟缓存改小。适合用家用小主机、工控机、软路由跑虚拟化的人。

<!-- more -->

## 先说清楚：集成版改了什么

一共四处改动，其余都是官方原样：

- **RTL 网卡驱动**：集成 Realtek 官方驱动 if-re 1.101.01，支持 RTL8111 / 8125 / 8126 / 8127。家用小主机最常见的 2.5G 网卡就是 RTL8125，官方镜像认不出，这个版本能认。
- **NVMe 驱动**：集成 Community NVMe 驱动（nvme-community 1.0.1.0），能识别一批不在官方支持名单上的消费级 NVMe 固态盘。注意：不支持 NVMe 协议 1.3 以下的老盘，太老的盘还是认不出。
- **不受支持的 CPU 可安装**：加了启动参数 `allowLegacyCPU=true`。官方 8.0 把很多老 CPU 挡在门外，这个版本安装时会出现 Force Installation 强制安装提示，确认后可以继续装。
- **虚拟缓存改小**：OSData 分区用 `autoPartitionOSDataSize=4096` 改为约 4GB。原版默认最大会吃掉 128GB 硬盘，小容量固态根本扛不住，改小后小盘也能装。

关于中文，先说准确口径：管理页面 Host Client（浏览器打开 `https://主机IP/ui`）官方自带完整的简体中文语言包，浏览器语言是中文时一般自动显示中文，也可以在登录页或登录后的用户菜单里切换。安装器和主机控制台（DCUI）是英文，官方没有中文语言包，所以不是「全中文」，但日常管理用的网页界面是中文的，这一点不用担心。

## 制作原理：不是往 ISO 里硬塞文件

集成版的封装走的是官方规范路线：用官方 depot 离线底包，加上 Realtek 网卡驱动和 Community NVMe 驱动两个组件包，通过 Image Builder 重新封装成安装 ISO。驱动以 VIB 组件形式打入系统，安装器和装完的系统里都有，重启不会丢。启动参数（不受支持 CPU、OSData 大小）写在引导配置里，开机自动生效，不用每次手动加。

## 下载

集成版镜像和详细说明在 QQ 群「探索无限」群文件，文件夹「探索无限·维文独家ESXi集成版(NVMe+RTL)」，群里也有问题反馈和更新通知，平时聊固件、软路由、虚拟化。QQ 群号：1128603251，搜索群号或点下面按钮加群。

{% btn https://qm.qq.com/q/iQwfnBCu4g,加群获取集成版镜像,,blue larger %}

备用与校验来源：GitHub 仓库 [MinimaxFlora/VMware_vSphere_Hypervisor](https://github.com/MinimaxFlora/VMware_vSphere_Hypervisor/releases) 的 Releases。

两个版本，选一个即可：

| 版本 | 文件名 | 大小 | 说明 |
| --- | --- | --- | --- |
| 8.0U3f（build 24784735） | ESXi-8.0U3f-24784735-custom-rtl-nvme.iso | 约 619MB | 更新，优先选这个 |
| 8.0U3d（build 24585383） | ESXi-8.0U3d-24585383-custom-rtl-nvme.iso | 约 607MB | 与 U3f 相同封装方法与驱动 |

下载后建议核对 SHA256，确认文件完整：

```text
U3f  75b1e55f401e0edb438be1d9157cb748411e21c2cf81a50557ad78ad5cabe2e7
U3d  6563abf02922add5b6ab7c087eebee3b876105919d934ab13a8359ae9e00e8c3
```

Windows 上在下载目录打开 PowerShell 核对（以 U3f 为例）：

```powershell
Get-FileHash .\ESXi-8.0U3f-24784735-custom-rtl-nvme.iso -Algorithm SHA256
```

## 写 U 盘

准备一个 8GB 以上的 U 盘，写盘会清空 U 盘数据，先备份。

- **Rufus**：选择 ISO 后，写入模式选 **DD 模式**，不要用 ISO 模式。ESXi 镜像的引导结构特殊，ISO 模式写出来可能无法启动。
- **Ventoy**：把 ISO 直接复制进 Ventoy 的数据分区即可，启动时在 Ventoy 菜单里选这个 ISO。注意个别机器上 Ventoy 引导 ESXi 安装器会卡住，卡住就换 Rufus DD 模式直写。

## BIOS 设置

开机进 BIOS（常见按键 Del / F2 / F12，按主板提示），确认三项：

1. **虚拟化开启**：Intel VT-x 或 AMD-V（SVM）设为 Enabled。
2. **UEFI 引导**：Boot Mode 选 UEFI，关闭 CSM 兼容模式（集成版 BIOS 与 UEFI 双引导都在，UEFI 更稳妥）。
3. **启动顺序**：把 U 盘设为第一启动项，或开机按启动菜单键手动选 U 盘。

## 安装流程

从 U 盘启动后进入 ESXi 安装器（英文界面，按下面步骤走）：

1. 欢迎页按 Enter 继续，用户协议按 F11 接受。
2. 选择安装目标盘：选你要装系统的硬盘。**注意：安装会清空这块盘上的全部数据**，盘上有重要数据先备份。
3. 键盘布局默认 US Default，按 Enter。
4. 设置 root 密码：至少 7 位，包含大小写字母、数字、特殊字符的组合，记牢，管理页面登录要用。
5. 确认页按 F11 开始安装，等待进度走完。
6. 完成页提示重启时，先拔掉 U 盘，再按 Enter 重启。

### Force Installation 强制安装提示

CPU 不在官方支持名单时，安装中途会弹出不受支持 CPU 的警告，需要确认 Force Installation 才能继续：

{% asset_img 01-force-installation.webp 安装时不受支持 CPU 的 Force Installation 强制安装提示 %}

看到这个提示不用慌，这是集成版放开 CPU 限制后的正常流程，确认强制安装继续即可。两个前提说清楚：CPU 仍须支持 XSAVE 指令集，太老的 CPU 即使强制也装不上；Intel 12 代以后大小核架构的机器如果装完启动异常，可能需要在引导时按 Shift+O 追加启动参数 `cpuUniformityHardCheckPanic=FALSE`。

## 装完配管理 IP

重启后主机进入 DCUI 控制台界面，屏幕上会显示管理地址（DHCP 自动获取的 IP）：

{% asset_img 02-dcui.webp 装完重启后的 DCUI 控制台界面，显示管理地址 %}

建议给 ESXi 固定一个 IP，方便以后管理：按 F2 输入 root 密码进入配置，选 Configure Management Network，设置静态 IPv4 地址、子网掩码、网关和 DNS，保存后按提示重启管理网络。家里路由器网段是 `192.168.1.0/24` 的话，可以给 ESXi 分配一个不冲突的地址，例如 `192.168.1.10`。

## 打开中文管理界面

在电脑浏览器打开 `https://主机IP/ui`（例如 `https://192.168.1.10/ui`），证书警告点「继续访问」即可。用 root 账号和安装时设的密码登录。

管理页面官方自带简体中文：浏览器语言是中文时一般自动显示中文；如果还是英文，在登录页的语言选项或登录后右上角用户菜单里切换为简体中文。

## 验收：确认驱动真的打进去了

登录管理页面后，打开「主机 → 操作 → 服务」启用 SSH，或直接在 DCUI 按 Alt+F1 进控制台，用 root 登录后执行：

```bash
esxcli software vib list | grep -iE 'if-re|nvme'
esxcli network nic list
esxcli storage core device list
```

第一条应能看到 `if-re 1.101.01` 和 `nvme-community 1.0.1.0` 两个驱动组件；第二条能看到 RTL 网卡；第三条能看到 NVMe 硬盘。再看 OSData 分区大小应约为 4GB：

{% asset_img 03-vib-osdata.webp 驱动清单含 if-re 与 nvme-community，OSData 分区约 4GB %}

## 常见问题

### 安装时还是找不到网卡

先确认网卡型号在 RTL8111 / 8125 / 8126 / 8127 范围内，其他型号（例如 Intel I225/I226、螃蟹以外的消费级网卡）不在这个集成版的驱动范围内。另外确认写 U 盘用的是集成版 ISO，不是官方原版。

### 安装时找不到 NVMe 硬盘

Community NVMe 驱动支持一批消费级盘，但不支持 NVMe 协议 1.3 以下的老盘；个别盘也不在支持范围内。BIOS 里确认 NVMe 盘能被识别、模式不是 RAID（改成 AHCI/NVMe 直通模式）再装。

### 装完管理页面是英文

浏览器语言不是中文时不会自动切换。在登录页或用户菜单里手动选简体中文即可，语言包是官方自带的，不用另外装。

### OSData 还是很大

OSData 大小在安装分区时决定，装完再改不了。确认装的是集成版 ISO 且是全新安装；从旧系统升级安装不会重新分区，OSData 保持原大小。

### 能从官方版升级到集成版吗

不建议原地升级。集成版是为全新安装准备的，升级场景驱动和分区行为不可控。重要虚拟机先备份或迁移，再全新安装。

## 验证情况与限制

如实说明：U3f 版已在虚拟机里完整安装验证——安装成功、重启进入管理界面、驱动清单含 if-re 与 nvme-community、OSData 分区约 4GB、不受支持 CPU 参数生效、中文管理界面实测正常。U3d 版与 U3f 相同封装方法与驱动，未单独真装验证。RTL 网卡在真实硬件上的识别尚未实测，装机时以你的机器为准，遇到问题带网卡型号到群里反馈。

本集成版为非官方定制，与 Broadcom / VMware 官方无关，VMware、ESXi 是 Broadcom 旗下 VMware 的商标。仅供技术交流学习，请在拥有合法授权的环境中使用；安装前务必备份数据，安装会清空目标盘。

项目地址：[github.com/MinimaxFlora/VMware_vSphere_Hypervisor](https://github.com/MinimaxFlora/VMware_vSphere_Hypervisor)。下载和交流进 QQ 群「探索无限」（群号 1128603251），群文件文件夹「探索无限·维文独家ESXi集成版(NVMe+RTL)」。
