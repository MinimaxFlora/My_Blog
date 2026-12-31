---
title: VMware Workstation 简体中文汉化教程：纯文件替换，主界面托盘网络编辑器全中文
date: 2027-01-01 00:51:07
updated: 2027-01-01 00:54:39
categories:
  - 教程
tags: [VMware, Workstation, 汉化, 虚拟机]
description: VMware Workstation 官方版没有简体中文界面。这个汉化包纯文件替换、没有安装程序，主界面、托盘、虚拟网络编辑器全中文，26H1、26H1u1、26H2 三个版本严格对应。
cover: cover.webp
top_img: cover.webp
keywords: VMware Workstation,汉化,简体中文,zh_CN,虚拟机
---

在 Windows 上用 VMware Workstation 跑虚拟机，官方版打开全是英文，菜单、对话框、虚拟网络编辑器都得靠猜。这个汉化包就是解决这个问题的：为官方版补齐简体中文界面，纯文件替换，没有安装程序、没有脚本，复制几个文件、改一行配置就完事。适合想用中文界面、又不想装来路不明「汉化版」的人。

<!-- more -->

## 先说清楚：汉化了什么

- **主界面**：菜单、对话框全中文。词条文件 `vmware.vmsg` 按每个版本的官方目标键生成，覆盖率 100%（26H1 共 7115 键、26H1u1 共 7073 键、26H2 共 7055 键），占位符逐项校验过；三版还逐版审计补译了 19 条残留英文。
- **系统托盘**：中文。26H1 官方托盘自带简体中文资源，无需替换；26H1u1 / 26H2 的包内含中文 `vmware-tray.exe`，覆盖即可。
- **虚拟网络编辑器**：中文。包内 `vmwarebase.dll` 与 `vmnetcfg.exe` 已预先打好汉化补丁（语言判定修复 + 标题「虚拟网络编辑器」），直接覆盖。

没有汉化的部分也说清楚：在线帮助、日志文件、命令行工具和客户机内的 VMware Tools 仍为英文，这几部分没有可替换的翻译文件。

## 适用版本：必须严格对应

三个版本是三个不同的汉化包，**装的哪个 build，就用哪个汉化包，不能混用**。版本不对强行覆盖，可能导致 VMware 无法启动。

| 版本 | 产品版本 | Build | 汉化包 |
| --- | --- | --- | --- |
| 26H1 | 26.0.0 | 25388281 | VMware-Workstation-26H1-zh_CN.zip |
| 26H1u1 | 26.0.1 | 25688693 | VMware-Workstation-26H1u1-zh_CN.zip |
| 26H2 | 26.5.0 | 25993741 | VMware-Workstation-26H2-zh_CN.zip |

不确定自己装的是哪个版本：打开 VMware，点菜单 Help（帮助）→ About VMware Workstation（关于），弹窗里会显示产品版本和 build 号，对照上表即可。还没装 VMware 的，直接下最新版 26H2 官方包和 26H2 汉化包。

## 下载

汉化包和官方原版安装包都在 QQ 群「探索无限」群文件，文件夹「VMware Workstation Pro 汉化版」，群里也有问题反馈和更新通知，平时聊固件、软路由、虚拟化。QQ 群号：1128603251，搜索群号或点下面按钮加群。

{% btn https://qm.qq.com/q/iQwfnBCu4g,加群获取汉化包,,blue larger %}

备用与校验来源：GitHub 仓库 [MinimaxFlora/VMwareWorkstation-zh_CN](https://github.com/MinimaxFlora/VMwareWorkstation-zh_CN/releases) 的 Releases 里有每版汉化包和官方原版安装包（official release），每个 release 里还有 `SHA256SUMS.txt` 可核对下载文件哈希。

## 开始之前

1. **管理员账户**：复制文件到安装目录需要管理员权限，复制时弹出权限确认点「继续」。
2. **关闭所有虚拟机**：虚拟机先关机或挂起，不要在虚拟机运行中替换文件。
3. **准备备份位置**：在桌面新建一个文件夹（例如「VMware 原文件备份」），后面备份原文件用。备份是恢复英文界面的唯一依据，不要跳过。
4. **记住顺序**：先把官方版装完整、确认能正常打开，再复制汉化文件。官方版没装完整之前复制汉化，是最常见的出错原因。

## 第一步：安装官方版

已经装好官方版、且能正常打开的，可以跳到第二步。

1. 下载对应版本的官方原版安装包，双击按向导完成安装。安装目录可以用默认的 `C:\Program Files\VMware\VMware Workstation`，也可以改到其他盘；**目录建议使用英文路径**，避免中文目录名。记住你选的安装目录，第二步复制文件时要用。
2. 安装程序如果提示**需要重启电脑**，必须先重启，不要跳过。提示重启（或安装退出码 3010）表示官方文件还没全部落地，没重启就复制汉化文件，会造成文件版本不一致，VMware 可能直接报错打不开。
3. 重启后（或安装完成后），**先打开一次 VMware，确认英文版能正常启动**。如果英文版打不开或报错，不要继续汉化，先重新运行对应版本官方安装包做修复安装（装到同一个目录），修好能正常启动再继续。
4. 确认正常后，关闭 VMware 主窗口。任务栏托盘图标不用管它，下一步用命令统一结束进程和服务（托盘右键「退出」是灰色点不动属于正常现象）。

## 第二步：复制汉化文件

### 完全关闭 VMware 并停止服务

VMware 的后台服务会占用安装目录里的文件，不先停止，复制时就会提示「文件正在使用」。

以管理员身份打开 PowerShell：按 `Win + X`，选择「终端（管理员）」或「Windows PowerShell（管理员）」；菜单里没有这一项时，在任务栏搜索框输入 `PowerShell`，右键选择「以管理员身份运行」，弹出用户账户控制确认时点「是」。窗口标题带「管理员」才算打开对了。

执行下面命令，停止 VMware 服务和残留进程：

```powershell
Stop-Service VMAuthdService,VMUSBArbService,"VMware NAT Service",VMnetDHCP -Force -ErrorAction SilentlyContinue
Stop-Process -Name vmware,vmware-tray,vmware-authd,vmware-usbarbitrator64,vmnetdhcp,vmnat,dllhost -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 5
```

命令带 `-ErrorAction SilentlyContinue`，某个服务不存在或已经停止不会报错中断；最后一行等待 5 秒是等进程和服务完全退出、文件解锁，不要跳过。命令里包含 `dllhost`：Windows 的 COM 代理进程会加载 `vmwarebase.dll` 并长期占用，不结束它复制就会一直提示文件正在使用；结束它不影响系统，Windows 需要时会自动重新启动。执行完没有红色报错、回到输入提示符，就是成功。

### 解压汉化包

下载与你的 VMware 版本严格对应的汉化包 zip，右键选择「全部解压缩」。解压后打开文件夹，确认能直接看到 `messages` 文件夹和 `vmwarebase.dll`；如果只看到一个同名文件夹，说明多套了一层，再打开里面那层，直到看到 `messages` 为止，后面复制的是这一层里的内容。

包内文件与安装目录结构一致，整体复制即可：

| 汉化包内文件 | 复制目标位置 | 作用 |
| --- | --- | --- |
| `messages\zh_CN\vmui-zh_CN.dll` | 安装目录的 `messages\zh_CN\` | 主界面汉化 |
| `messages\zh_CN\vmappsdk-zh_CN.dll` | 安装目录的 `messages\zh_CN\` | 主界面汉化 |
| `messages\zh_CN\vmware.vmsg` | 安装目录的 `messages\zh_CN\` | 界面词条汉化 |
| `vmwarebase.dll` | 安装目录根目录（覆盖） | 虚拟网络编辑器汉化 |
| `vmnetcfg.exe` | 安装目录根目录（覆盖） | 虚拟网络编辑器汉化 |
| `vmware-tray.exe`（仅 26H1u1 / 26H2） | 安装目录根目录（覆盖） | 系统托盘汉化 |
| `使用说明.txt` | 不用复制 | 包内说明，含原文件与汉化文件哈希对照 |
| `SHA256SUMS.txt` | 不用复制 | 文件哈希清单 |

覆盖前可以核对原文件哈希：包内 `使用说明.txt` 写有每个文件原版与汉化版的 SHA256，安装目录里原文件的哈希对不上，说明版本不对，不要覆盖。

### 备份原文件

打开 VMware 安装目录，把以下同名原文件复制到开始之前准备的备份文件夹：

- `vmwarebase.dll`
- `vmnetcfg.exe`
- `vmware-tray.exe`（26H1u1 / 26H2 需要；26H1 不替换托盘，不用备份）

`messages\zh_CN` 是新增文件夹，官方版没有，不需要备份，恢复英文时删掉它即可。

### 复制覆盖

1. 在解压出的汉化包文件夹里（能看到 `messages` 的那一层），按 `Ctrl + A` 全选，再按住 `Ctrl` 点选取消 `使用说明.txt` 和 `SHA256SUMS.txt`，只复制其余文件和 `messages` 文件夹。
2. 复制到 VMware 安装目录，弹出「替换或跳过文件」时选择「替换目标中的文件」，并勾选「为所有当前项目执行此操作」；弹出文件夹合并提示时同样确认合并；弹出管理员权限确认时点「继续」。
3. 复制完成后，确认安装目录下存在 `messages\zh_CN` 文件夹，里面有三个文件。

如果提示某个文件「正在使用」无法复制，说明还有进程或服务没停干净：重新执行上面的停止命令后再复制；仍不行就重启电脑，**重启后不要打开 VMware**，先执行停止命令，再立刻复制。

### 恢复服务

复制完成后，在管理员 PowerShell 里启动刚才停止的服务：

```powershell
Start-Service VMAuthdService,VMUSBArbService,"VMware NAT Service",VMnetDHCP -ErrorAction SilentlyContinue
```

此时打开 VMware 可能还是英文，还差第三步设置语言。

## 第三步：设置语言

按 `Win + R`，输入下面命令后按回车，用记事本打开配置文件：

```text
notepad %APPDATA%\VMware\preferences.ini
```

如果提示找不到文件，说明 VMware 还没生成配置：先打开一次 VMware 再关闭，然后重试；或在该目录手动新建 `preferences.ini` 文件。

在文件末尾加入一行：

```ini
pref.locale = "zh_CN"
```

如果文件里已经有 `pref.locale` 这一行，不要新增第二行，把它的值改成 `"zh_CN"` 即可。保存并关闭记事本，配置文件中存在且仅存在一行 `pref.locale = "zh_CN"` 就对了。

## 验证汉化结果

打开 VMware，逐项检查：

| 检查点 | 预期结果 |
| --- | --- |
| 主界面菜单（文件、编辑、查看、虚拟机、选项卡、帮助） | 全部中文 |
| 主页按钮（创建新虚拟机、打开虚拟机、连接远程服务器） | 全部中文 |
| 任务栏托盘图标右键菜单（图标可能藏在右下角隐藏图标里） | 中文 |
| 菜单「编辑 → 虚拟网络编辑器」 | 标题为「虚拟网络编辑器」，界面中文 |

四项都为中文，汉化完成。

## 恢复英文界面

1. 关闭所有虚拟机和 VMware，按第二步的方法停止进程和服务。
2. 删除安装目录下的 `messages\zh_CN` 文件夹。
3. 把备份文件夹里的原文件（`vmwarebase.dll`、`vmnetcfg.exe`，以及 26H1u1 / 26H2 的 `vmware-tray.exe`）复制回安装目录，覆盖汉化文件。
4. 打开 `%APPDATA%\VMware\preferences.ini`，删除 `pref.locale = "zh_CN"` 这一行，保存。
5. 启动服务，打开 VMware，界面恢复英文。

备份文件丢失时，重新运行对应版本官方安装包做修复安装，也能恢复官方文件；再删掉 `messages\zh_CN` 并去掉 `pref.locale` 行即可。

## 常见问题

### 复制完打开还是英文

按顺序排查：

1. **语言设置没生效**：检查 `preferences.ini` 里是否有 `pref.locale = "zh_CN"`，注意引号和下划线不能写错，且只能有一行。改完要完全关闭 VMware 再重新打开。
2. **汉化文件没复制到位**：检查安装目录下是否有 `messages\zh_CN` 文件夹且里面有三个文件。没有就是复制没成功，回到第二步重做。
3. **复制到了错误目录**：确认复制目标是你实际安装 VMware 的目录。右键桌面 VMware 快捷方式 → 属性 →「目标」里就是实际安装路径。
4. **版本不对**：汉化包版本与 VMware 版本不一致时可能不生效甚至报错。核对 build 号，换对应汉化包。

### 复制时提示文件正在使用

进程或服务还在运行。关闭主窗口，用管理员 PowerShell 结束进程、停止服务后重试；仍被占用就重启电脑，重启后不要打开 VMware，先停服务再立刻复制。

### 报错「无法定位程序输入点 … 于动态链接库 vmwarecui.dll」

`vmwarecui.dll` 不在汉化包内，这个报错是官方文件版本不一致：通常是官方安装提示重启但没重启（退出码 3010，文件未落全）就复制了汉化，或安装目录混入了不同版本的文件。

处理方法：重启电脑 → 重新运行对应版本官方安装包，修复安装到同一个目录 → 打开确认英文版能正常启动 → 关闭后重新复制汉化。

### 杀毒软件或 SmartScreen 提示

汉化包内的 `vmwarebase.dll`、`vmnetcfg.exe` 是打过汉化补丁的文件，Broadcom 官方数字签名已失效，个别杀毒软件可能误报，SmartScreen 也可能对下载文件弹出提示。只从可信来源下载并先核对哈希：哈希一致后，SmartScreen 弹窗点「更多信息 → 仍要运行」，杀毒软件拦截时把 VMware 安装目录加入信任列表；哈希对不上就不要运行，删除后重新下载。

核对哈希的方法：在下载文件所在目录打开 PowerShell，以 26H2 汉化包为例执行：

```powershell
Get-FileHash .\VMware-Workstation-26H2-zh_CN.zip -Algorithm SHA256
```

把输出的哈希与对应版本发布页面 `SHA256SUMS.txt` 中的值对比，一致即文件完整。

### 升级 VMware 后汉化没了

升级或重装官方版会覆盖汉化文件，界面变回英文，这是正常现象。升级到哪个版本，就下载对应版本的新汉化包，按本教程重新复制替换（`pref.locale` 设置一般还在，不在就按第三步补上）。

### 托盘图标右键「退出」是灰色的，点不动

正常现象，不是故障。主窗口开着、有虚拟机在后台运行，或托盘图标由后台服务托管时，「退出」会被禁用。本教程不需要点它：关闭主窗口后用管理员 PowerShell 结束进程、停止服务，再复制汉化文件即可。

## 已知限制与声明

- **签名失效**：`vmwarebase.dll` 与 `vmnetcfg.exe` 覆盖后 Broadcom 官方签名失效，个别杀毒软件可能误报，先核对哈希再用。
- **版本不对不要覆盖**，可能导致 VMware 无法启动；覆盖前务必备份原文件。
- **升级或重装官方版会覆盖汉化**，升级后用对应新版本汉化包重新替换。
- 在线帮助、日志、命令行工具和客户机内 VMware Tools 仍为英文。
- 文件与哈希均已本地校验，真实机器 GUI 显示以首次实际替换为准；发现个别界面未汉化，请带版本和截图反馈。

本汉化包为非官方项目，与 Broadcom / VMware 官方无关，不冒充官方签名或官方发布渠道。VMware、VMware Workstation 是 Broadcom 旗下 VMware 的商标。请在拥有合法授权的本地 VMware Workstation 上使用。

## 致谢

汉化资源与部署方式致谢 [Lunsit/VMware-Workstation-zh_CN](https://github.com/Lunsit/VMware-Workstation-zh_CN)，虚拟网络编辑器补丁参考 [FUHUACHEN0803/VMware-Workstation-zh_CN](https://github.com/FUHUACHEN0803/VMware-Workstation-zh_CN) 并按每个 build 独立定位验证。旧版官方中文资源来源：VMware Workstation 17.6.4。

项目地址：[github.com/MinimaxFlora/VMwareWorkstation-zh_CN](https://github.com/MinimaxFlora/VMwareWorkstation-zh_CN)。下载和交流进 QQ 群「探索无限」（群号 1128603251），群文件文件夹「VMware Workstation Pro 汉化版」里有汉化包和官方原版。
