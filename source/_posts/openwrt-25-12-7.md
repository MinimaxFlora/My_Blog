---
title: OpenWrt 25.12.7 发布：修复未授权 root 漏洞，强烈建议升级
date: 2026-12-28 00:40:00
updated: 2026-12-28 00:40:00
categories:
  - 公告
tags: [OpenWrt, 安全更新, 固件, 漏洞修复]
description: OpenWrt 25.12.7 是 25.12 稳定系列第七个服务版本，修复 uhttpd 未授权 root 命令执行等大量漏洞，内核升至 6.12.122，新增 TP-Link Festa F52 与 Deco M5 支持。
cover: cover.webp
---

OpenWrt 社区于 2026 年 12 月 21 日发布 25.12.7，这是 25.12 稳定系列的第七个服务版本。先说结论：**这是一次以安全修复为核心的更新，官方强烈建议所有 25.12 用户升级。** 原因是默认启用的 Web 服务器 uhttpd 存在一个未授权漏洞，能访问到 LuCI 界面的人无需登录就能以 root 身份执行命令。除此之外，dnsmasq、odhcpd、busybox、hostapd、procd 等默认组件也有一批漏洞被修复，内核、WiFi 驱动和大量设备问题一并更新。本文按官方发布说明逐项讲清：修了什么漏洞、加了什么设备、改了什么行为、升级要注意什么。

<!-- more -->

## 最严重的漏洞：uhttpd 未授权 root 命令执行

uhttpd 是 LuCI 背后的 Web 服务器，默认启用。这一版修复了它的三条安全公告，全部无需认证即可触发：

- **严重（CVSS 9.8，CVE 待分配）**：LuCI 使用的 ubus JSON-RPC 接口 `/ubus` 的 `list` 方法存在堆内存损坏。报告者已在 25.12.6 上演示成功以 root 身份执行命令。也就是说，只要能打开你的 LuCI 登录页，就可能直接拿到路由器最高权限。
- **高危（CVSS 7.5）**：拒绝服务。少数几个先声明请求体、随即断开连接的请求，就能占满 uhttpd 全部脚本槽位，让 LuCI 和所有 CGI、Lua、ucode 处理器瘫痪。为此 uhttpd 新增 `max_requests_per_source` 选项，限制单个客户端地址最多占用多少脚本槽位，默认是 `max_requests` 的一半（向上取整），设为 `0` 可禁用。
- **低危（CVSS 3.7）**：`/ubus` 的 `list` 方法在参数不是字符串时存在堆缓冲区越界读。

需要说明影响范围：默认防火墙会挡住 WAN 侧访问 uhttpd，所以攻击者需要先进入你的局域网，或处于其他被允许访问 Web 界面的网络。换句话说，家里 WiFi 密码泄露、访客网络与管理网未隔离、或者你把 LuCI 端口映射到了公网，风险都会立刻放大。无论哪种情况，升级都是最直接的解法。

## 默认组件的其他安全修复

### dnsmasq（DNS/DHCP，默认启用）

大量上游安全修复被回移到 dnsmasq 2.93：

- CVE-2026-93007：攻击者打开空闲 TCP 连接占住 DNS 端口，阻断其他客户端的 DNS over TCP。
- CVE-2026-93008：分流 DNS 场景下，CNAME 目标记录未经权威校验就被缓存，可导致缓存投毒。
- SAD DNS 缓存投毒攻击防护，以及其他未分配 CVE 的修复。
- CVE-2026-93006：TFTP 服务器可能发错文件（TFTP 默认关闭）。
- DNSSEC 与 DHCPv6 相关的一批内存损坏/越界问题（CVE-2026-149676 等）：默认 dnsmasq 包不带 DNSSEC 和 DHCPv6，只影响可选的 dnsmasq-full、dnsmasq-dhcpv6 包。

### odhcpd（DHCPv6/路由通告，默认启用）

两个局域网内任意主机可未授权触发的问题：高危（CVSS 7.1）是重复请求 DHCPv6 的 DNR 选项会泄露未初始化栈内存并可能让 odhcpd 崩溃，但仅在配置了 `dnr` 条目时触发，默认配置没有；低危（CVSS 3.1）是 IA_PD 含 IA_ADDR 子选项时的一字节越界读。

### nat46（MAP-T / 464XLAT，可选包）

高危（CVSS 7.5）：向设备的 MAP-T/464XLAT 地址发送单个未授权 ICMPv6 错误包，就能让内核内存覆写并崩溃，且默认防火墙会从 WAN 转发这类 ICMPv6 错误。只影响装了 map 或 464xlat 包并做了相应配置的设备。更新同时修复了其他越界与竞态问题，写 `/proc/net/nat46/control` 现在需要 CAP_NET_ADMIN 权限。

### busybox（默认启用）

回移了 busybox 1.38.0 及主线的修复：

- CVE-2026-88833：WAN 口默认使用的 DHCPv4 客户端 udhcpc，可被同网络攻击者的构造 DHCP 包打崩。
- CVE-2026-26157、CVE-2026-26158、CVE-2026-108119：tar 解压带硬链接/符号链接的构造压缩包时可写到目标目录之外（路径穿越）。
- CVE-2025-46394：`tar t` 打印文件名中的控制字符，可用终端转义序列隐藏文件名。
- nslookup（短 TXT/SOA 记录）与 awk 的越界读、udhcpc 的 DHCP 域名搜索选项（119）修复；cpio 的路径穿越防护（CVE-2023-39810）也已回移，cpio 不在默认镜像里。

### hostapd / wpa_supplicant（WiFi）

- AP 模式下，任何人用已连接客户端的 MAC 地址，向同一设备另一块射频的网络发送认证与关联请求帧，就能把该客户端踢下线，即使开了管理帧保护（PMF/802.11w）。此前 OpenWrt 为绕开 mt7915 芯片问题回退了上游的防护改动，现在 mt76 已修复，防护恢复。
- hostapd 安全公告 2026-2 至 2026-5 的修复：RADIUS Message-Authenticator 长度未校验可打崩 hostapd（仅 WPA-Enterprise 等 RADIUS 场景）；加密 802.11s mesh 中构造 AMPE 消息可致 wpa_supplicant 堆溢出；构造 SAE 提交消息可打崩 wpa_supplicant（WPA3 H2E）；PMKSA 缓存混淆可让恶意 AP 冒充其他已配置网络。
- ucode 认证处理返回 64 字符密码时的一字节缓冲区溢出。

### procd（默认启用）

修复两个经 hotplug 处理的沙箱逃逸：以非特权用户或 jail 运行的进程可借此以 root 执行命令，前提是攻击者先能在这些进程里执行代码。高危（CVSS 7.0）是 `hotplug_call()` 把 ubus 调用者的变量传给以 root 运行的 hotplug 脚本，默认 ACL 允许 ntpd（ntp 用户）、dnsmasq 等调用；中危（CVSS 6.7）是 procd 把伪造的内核 uevent 传给 root hotplug 处理器，有 CAP_NET_ADMIN 的进程（如 jail 中的 dnsmasq、hostapd）可发送，这是 CVE-2026-30874 的完整修复。

### 其他默认组件

- **ustream-ssl**（uclient-fetch/wget 的 TLS，中危 CVSS 5.9）：服务器证书与主机名不匹配时，uclient-fetch 仍先把 HTTP 请求（含路径、查询、凭据、自定义头、POST 数据）发出去再断开，路径上的攻击者用另一域名的合法证书即可读到。这是 CVE-2019-5101/5102 的不完整修复，现已补全。
- **iwinfo**（WiFi 信息库，LuCI 使用，中危 CVSS 5.7）：扫描到 324 个以上网络时 rpcd 栈缓冲区溢出，例如在 LuCI 信道分析页触发；信息元素解析的越界读也已修复。
- **libubox**（低危 CVSS 2.3）：畸形 ubus 消息在 `blobmsg_format_json()` 中的越界读。
- **dropbear**（SSH，默认启用）更新到 2026.95：CVE-2026-146431，ECDSA 签名时序泄露可经网络提取 ECDSA 主机/用户私钥（此前 25.12 默认镜像禁用 ECDSA，本版起默认启用，见下文）；root 的 authorized_keys 文件权限检查恢复（25.12.0 起组/全局可写也被接受）；scp 的 CVE-2019-6111、CVE-2026-35385 修复进入上游。
- **musl**（C 库）：CVE-2026-107891，`regcomp()` 整数溢出可致堆溢出。
- **Mbed TLS**（默认 TLS 库）更新到 3.6.8：修复一批漏洞，包括使用 SNI 与会话恢复的 TLS 服务器客户端认证绕过、TLS 客户端可在无秘密密钥材料时完成握手等二十余个 CVE。uhttpd 的 HTTPS、uclient-fetch、hostapd 都用它。
- **OpenSSL** 更新到 3.5.10，修复 13 个 CVE。
- **zlib**：32 位 ARM NEON 目标此前用了缺失 CVE-2022-37434 修复的旧优化 inflate 实现，现在所有目标统一用标准代码，zlib 更新到 1.3.2。
- **Linux 内核**更新到 6.12.122，合并上游 6.12.113 至 6.12.122 稳定版的一批安全修复；airoha 目标另修复 CVE-2025-68187、CVE-2026-68330、CVE-2026-68356。
- **ca-certificates**：不再信任 emSign ECC Root CA - G3（其签发过弱私钥中间 CA），根证书包更新到 20261130。

### 可选包与 LuCI 应用

不在默认镜像里、装了才受影响，升级固件后也要更新已装的包：

- **ddns-scripts**（严重 CVSS 9.0）：为注册域名构造的 DNS TXT 应答可执行 root 命令。用 DDNS 的务必更新。
- **pbr**（高危 CVSS 8.8）：有网络配置权限的委托 LuCI 用户可经接口设备名执行 root 命令，1.2.4 起不再把这些值传给 shell。
- **usteer**（中危 CVSS 6.5）：局域网单个未授权 UDP 包可致越界读并拷贝约 4 GiB 数据打崩 usteer。
- **udpspeeder**（高危）：未授权对端可溢出静态缓冲区打崩服务器。
- **miniupnpd**（CVE-2026-5720）：畸形 SOAP 请求打崩守护进程。
- **LuCI 应用**一批委托权限提权/读任意文件/存储型 XSS：luci-app-travelmate（只读用户执行 root 命令，高危 8.1）、luci-app-unbound（存储型 XSS）、luci-app-uhttpd（只读用户读任意文件如 /etc/shadow）、luci-app-mwan3（只读状态页用户可启停接口）、luci-theme-footstrap（不再授予命令执行权限）。
- libpcap 1.10.7、libevent 2.1.13、lldpd 1.0.22 各修复一批 CVE；packages feed 大量可选包更新并含安全修复，如 curl 8.23.0、OpenSSH 10.6p2、unbound 1.26.2、BIND 9.20.31、OpenVPN 2.7.10、HAProxy 3.2.28、nginx 1.30.7、PHP 8.4.29、Tor 0.4.9.18、Python 3.13.18、Node.js 22.23.4 等，dovecot 回移 30 个 CVE 修复，netdata 修复两个 CVE。

官方还说明：除上面列出的，本版还修复了更多未分配 CVE、未单独发公告的安全问题，并再次强调强烈建议升级到最新版并安装全部可用包更新。

## 新增设备支持

- **ath79**：TP-Link Festa F52-Outdoor v1。
- **ipq40xx**：TP-Link Deco M5 v1、v2、v3。
- 已有设备新增镜像变体：mediatek filogic 的 Comfast CF-WR632AX 增加 OpenWrt U-Boot UBI 布局（all-in-UBI）镜像，可用满大部分闪存。

## 设备问题修复（挑重点）

- **qualcommax ipq50xx**：经 QCA8337 交换机的以太网恢复。这是 25.12.6 的回归：交换机与 SoC 固定链路连接的设备端口无连接，受影响的包括 GL.iNet GL-B3000、Linksys MR5500/MX2000/MX5500、CMCC MR3000D-CI、PZ-L8、Zyxel SCR50AXE 等。
- **Marvell mv88e6xxx 交换机**：修复 25.12.6 起端口起不来，Linksys EA3500、Check Point L-50 等曾因此没有 LAN 口。
- **MediaTek MT7530/MT7531**：修复 VLAN 感知桥下的 VLAN 处理，如 PVID 口的 untagged 流量。
- **MIPS 24K CPU**（MT7620、RT5350、AR9132、QCA9531 等）：绕开导致随机内核崩溃的 CPU erratum。
- **x86**：e1000 与 vmxnet3 网卡驱动提前加载，虚拟机 failsafe 模式和首次开机就有网络。
- **airoha**：修复以太网 RX 环太小导致的内核内存损坏与崩溃（也曾导致 Nokia XG-040G-MF 的 PPPoE 掉线），及 LRO 卸载、AN7583 PCIe、NPU、时钟、USB、I2C 等一批修复。
- **ipq40xx**：修复暖重启不可靠、重启后崩溃（Linksys WHW03 V2）；Netgear Orbi RBR40/RBS40、RBR50/RBS50、SRR60/SRS60 的 sysupgrade 镜像修复；ASUS Lyra Mini 的 LAN/WAN MAC 修复。
- **ipq806x**：恢复 23.05 的交换机 MAC 电压与 RGMII 延迟，修复 TP-Link Archer C2600 的 WAN 用几小时到几天后收不到包；eth0/eth1 不再在重启间互换。
- 其他：apm821xx NAND 单比特 ECC 纠错错误、ath79 的 D-Link DIR-825 B1 可从旧 ar71xx 升级、树莓派 5 部分 HAT+ 卡 USB 口、bmips 内核过大无法启动、mediatek 桥接硬件卸载流记账 use-after-free、ramips 的 MQMaker WiTi SATA 恢复、MERCUSYS MB130-4G v1 的 5GHz 发射功率不再卡在 3dBm、NanoPi R2S Plus 启用 SDIO WiFi 槽等。

## WiFi 修复与改进

- hostapd：修复动态 VLAN 下组密钥（GTK）重协商后，重新关联的客户端无法解密广播/组播帧（mDNS、ARP、IPv6 路由通告都会受影响）；802.11r FT-PSK 漫游时客户端留在其 PSK 对应 VLAN；修复配置重载（如改发射功率）时崩溃导致全部网络掉线；BSS Transition Management、ubus 内存泄漏等问题。
- mt76（mt7915）：客户端在同一设备上切换网络时四次握手不再卡住。
- mwlwifi：88W8964（Linksys WRT3200ACM、WRT32X）可用 802.11w PMF 与 WPA3；全部 mwlwifi 芯片支持 WPA3-SAE H2E。
- rtw89 新增三款 WiFi 7 USB 网卡：RTL8852AU、RTL8852CU、RTL8922AU；rtw88 修复 USB AP 信标更新、RTL8822B 在 ETSI 法规下 2.4GHz AP 不可见。
- mac80211 更新到 6.18.67，含大量上游驱动修复。
- wifi-scripts：宣告 WiFi 7（EHT）波束成形能力；固定频率客户端/ad-hoc/mesh 恢复使用配置的信道宽度；6GHz 非 AP 模式 40MHz 信道修复；发射功率 0dBm 不再被自动值替代；WDS 站点不再启用 proxy ARP 与 hairpin（曾致多跳 WDS 丢包）。

## 网络与服务改进

- uhttpd 新选项 `max_requests_per_source`（见上）；新生成的自签名证书改用 ECC P-384 密钥（原 P-256）。
- px5g-mbedtls 修复证书 subjectAltName 中 IPv4 地址编码错误，此前用 IP 访问时客户端会拒绝证书。
- ucode 修复文件描述符泄漏：曾导致防火墙重载报「No file descriptors available」、rpcd 每次重载泄漏。
- dnsmasq 修复大 hosts 文件时启动与重载极慢（2.93 的回归）；odhcpd 的 DHCPv6 与 NDP 中继修复。
- `sysupgrade -o` 恢复保留已改动的包配置文件；带旧 `option type 'bridge'` 与 `option device` 的接口升级后不再丢 device。
- uclient-fetch（wget）恢复可下载 github.com（此前因响应头过大失败）；umbim 的 MBIM 连接 DNS 恢复使用；内核 PPPoE 在会话断开期间不再丢其他会话的包；ppp 的 PPTP 选项文件改用 ppp 2.5 的 MPPE 语法。

## 其他变化

- dropbear 默认支持 ECDSA 密钥（P-256/P-384/P-521），极小闪存设备除外；YubiKey 等 PIV 令牌的现有 ECDSA 密钥可直接登录，首次启动会额外生成一把 ECDSA 主机密钥（P-384）。

## 核心组件版本对照

- Linux 内核：6.12.112 → 6.12.122
- OpenSSL：3.5.9 → 3.5.10；Mbed TLS：3.6.7 → 3.6.8
- dropbear：2025.89 → 2026.95；zlib：1.3.1 → 1.3.2
- mac80211：6.18.55 → 6.18.67；linux-firmware：20260221 → 20261019
- ca-certificates：20260816 → 20261130；libpcap：1.10.6 → 1.10.7；libevent：2.1.12 → 2.1.13；lldpd：1.0.20 → 1.0.22
- uhttpd、odhcpd、libubox、iwinfo、ucode、nat46 更新到更新的上游版本；busybox、dnsmasq、hostapd、procd、ustream-ssl、musl 回移安全修复

## 升级注意事项

- 25.12 系列内升级可用 Attended Sysupgrade 保留已装包；从 24.10 升 25.12 多数设备配置可自动迁移；23.05 及更早直升 25.12 不受官方支持。
- **Banana Pi BPI-R4**：eth1 改名为 sfp-lan 或 lan4、eth2 改名为 sfp-wan 以对齐机身标识，必须不保留配置升级。
- **DHCP 客户端标识**：25.12.0 起 DHCP 客户端用 UUID 形式的 DUID 而非 MAC 标识设备；若运营商 DHCP 服务器对此有问题，用 25.12.6 加入的 `sendclientid` 选项恢复 24.10 行为。
- **Wavlink WL-WN531G3-A2**：25.12.6 及以前误报为 WL-WN531G3，sysupgrade 会拒绝正确的 A2 镜像，需用 `sysupgrade -F` 强制刷一次 25.12.7 的 A2 镜像；切勿刷非 A2 镜像，闪存布局不同。
- **bcm53xx NAND 设备**：24.10 起 sysupgrade 丢配置，25.12.6 已修复，但修复在执行刷机的固件里，从 25.12.5 或更早升级会最后丢一次配置，先备份再升级、之后恢复。
- **Freescale P2020RDB**：交换机在 25.12.6 由 swconfig 转 DSA，配置无法迁移，从 25.12.5 或更早升级需 `sysupgrade -n` 不保留设置。
- **TP-Link RE355 v1、RE450 v1/v2**：分区布局在 25.12.1 已变更，从 25.12.0 或更早升级需 `sysupgrade -F`，镜像不得超过 5.875MB。
- **Meraki MX60**：不能直接 sysupgrade，须先按设备 wiki 改 `meraki_loadaddr`。
- **Sitecom WLR-7100**：25.12.4 起从 ath79/generic 移到 ath79/tiny，从 25.12.3 或更早升级要刷 tiny 目标的新镜像（`sysupgrade -F`）。
- busybox 的 cron 日志级别已修复：`system.@system[0].cronloglevel` 正常日志应设为 7，现已是默认值，未设置则用默认，无需手动处理。

## 下载

- 固件选择器：[firmware-selector.openwrt.org](https://firmware-selector.openwrt.org/?version=25.12.7)
- 直接下载：[downloads.openwrt.org/releases/25.12.7](https://downloads.openwrt.org/releases/25.12.7/targets/)
- 完整变更日志：[openwrt.org/releases/25.12/changelog-25.12.7](https://openwrt.org/releases/25.12/changelog-25.12.7)

一句话总结：25.12.7 没有新功能噱头，就是把默认开启的服务挨个补上安全洞，再顺手修了一批设备回归。只要你的路由器还在跑 25.12.6 或更早版本，这一版都值得尽快升上去，升完记得把已装的可选包也一并更新。
