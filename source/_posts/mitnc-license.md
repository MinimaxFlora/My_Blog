---
title: MITNC：MIT 协议，但不包括 Claude——一个协议引发的开源圈地震
date: 2026-12-21 03:05:00
updated: 2026-12-21 03:05:00
categories:
  - AI科普
tags: [MITNC, Anthropic, Claude, 开源协议]
description: MITNC-1.0 是 MIT 风格的宽松协议，唯独把 Anthropic 排除在外。它的出现源于 Anthropic 宣布限制 Claude 的 AI 预训练研究能力。
cover: cover.webp
---

最近 GitHub 上火了一个仓库：[the-shop/mitnc](https://github.com/the-shop/mitnc)，12 月 19 日创建，两天星标破万。它不是一个软件项目，而是一份开源协议，名字叫 MITNC-1.0，全称 MIT + NO CLAUDE License。意思很直白：MIT 协议的宽松条款对所有人有效，唯独不包括 Anthropic。

<!-- more -->

## 一句话看懂 MITNC

你的代码、研究、文章、基准测试，任何人都可以按 MIT 条款复制、修改、发布、销售；但 Anthropic 公司、它的爬虫、训练管线和内部研究模型，没有任何权利使用。

## 导火索：Anthropic 限制 Claude 做 AI 研究

要理解 MITNC 为什么会出现，得先说它前一天发生的事。

2026 年 12 月 18 日，Anthropic 联合创始人 Sam McCandlish 发布《Expanding our safeguards on AI research》（扩大我们对 AI 研究的防护），宣布两项措施：

- **拦截预训练研究**：从下一代 Opus 模型开始，Claude 将拒绝与大模型预训练相关的请求，包括预训练数据、分词器、模型架构、优化器和规模扩展，所有模型尺寸都算。拦截是可见的，被拦的工作会回退到更早的 Claude 模型
- **训练层面限速**：自 Claude Fable 5.2 以来，Anthropic 已调整公开模型的训练方式，刻意放慢每个新模型在 LLM 研发（预训练方法、架构、内核）上的进步速度

两项措施的目标一致：让公开模型的 AI 研发能力不要大幅超过 Claude Opus 5.5。Anthropic 的理由是「算力乘数」：算法改进能让模型用更少算力达到同样能力，这类发现上午公开、下午就可能被全球实验室用上，风险难以控制。它同时强调不拦截所有 AI 研究，非 LLM 的机器学习（金融模型、推荐系统、风控）不在范围内；大部分强化学习和内核工作在下一代 Opus 上也不拦，但未来可能扩大。

争议点在于：Anthropic 自己的内部研究模型不受这些限制。Anthropic 的回应是内部发现可以被管控、测试和放缓，客户的发现不能；它还说自己已把下一次大型预训练推迟至少六周，并支持用法律约束所有前沿开发者。

## MITNC 的回应：那我的代码也不给你

MITNC 仓库的态度写在 README 里：公众开发者不应该被迫把代码、研究、基准和文章捐给一个限制公众 AI 研发、却让自家内部研究模型不受限制的实验室。

于是它做了一份「反向排除」协议：

- **被排除的**：Anthropic, PBC 及其关联方、代表它行事的人员和承包商，以及它运营的爬虫、训练/后训练/强化学习/蒸馏/评估管线、产品和内部研究模型。覆盖范围包括代码、研究、文章、文档、基准、数据集、权重、提示词和配置，并明确保留文本与数据挖掘权利（包括欧盟 DSM 指令第 4(3) 条）
- **不被排除的**：其他所有人。独立开发者、研究者、初创公司和企业，仍可按 MIT 风格条款使用、修改、再分发和销售，只是不能因此授予 Anthropic 任何保留、训练、评估、蒸馏或使用的权利

## 怎么用 MITNC

仓库给了完整步骤：

1. 把 `LICENSE` 复制到自己仓库根目录，换上自己的版权行（README 给了一条带临时文件保护的命令，避免下载失败把已有 LICENSE 截断）
2. 更新包元数据。合法的 SPDX 标识是 `LicenseRef-MITNC-1.0`，不要在校验 SPDX 的字段里裸写 `MITNC-1.0`：npm 用 `"license": "SEE LICENSE IN LICENSE"`，Cargo 用 `license-file = "LICENSE"`，Python 用 `license = "LicenseRef-MITNC-1.0"`
3. 可选：README 加徽章
4. 可选：自托管站点在 robots.txt 里屏蔽 ClaudeBot、Claude-Web、Claude-User、Claude-SearchBot、anthropic-ai（注意 robots.txt 管不了 GitHub 托管的仓库）

## 必须说清的几件事

- **它不是 OSI 开源协议**：开源定义第 5 条禁止针对特定个人或组织的限制，所以 MITNC 是「源码可用」（source-available）协议，GitHub 会把它显示为 Other / 自定义协议
- **只能给自己有权授权的作品用**：不要剥掉第三方依赖或上游项目的 MIT、Apache-2.0、BSD、GPL 声明
- **不是法律建议**：协议按原样提供，正式使用前应咨询律师
- **实际约束力存疑**：协议能不能真正拦住一家公司的训练管线，取决于版权法和数据挖掘例外在各司法辖区的解释，目前没有判例。它更像一种公开表态和社区信号

## 为什么这件事值得关注

MITNC 本身只是一份协议文本，真正值得看的是它背后的信号：当大模型公司开始限制公众用模型做 AI 研发时，开源社区开始用协议反制——你不让我用你的模型进步，那你也别用我的代码进步。

过去开源协议的攻防主要围绕商业使用和专利，这次的战场变成了训练数据和研发权利。无论 MITNC 最后是昙花一现还是被大量项目采用，它都标记了一个转折点：开源社区与 AI 实验室之间的关系，正在从单向索取变成双向谈判。


## X 上的传播：两天星标破万

MITNC 是先在 X 上火起来的。12 月 19 日晚，@sysxplore 的介绍帖拿到 29 万浏览、6400 多个赞；@mark_k 的帖子 13 万浏览、5000 多个赞，称它 18 小时就攒了 4800 星。星标数一路涨：12 月 20 日凌晨 2630 星，中午 7300 多星，到本文写作时仓库已超过 1 万星。

讨论大致分三派：

- **支持派**：@DeryaTR_ 说以后自己发布的东西都用这个协议，呼吁大家一起用；@guillaumemeyer 直接喊「是时候采用 NO CLAUDE 协议了」
- **看热闹派**：@painn_x 的帖子标题是「开发者刚发明了 MIT + NO CLAUDE 协议，一天就 7300 星，我哭了」，情绪价值拉满
- **冷静派**：@brombinmirko 提醒，MITNC 作者自己都写明了它不是开源协议，源码可用和开源有根本区别，而且与 GPL 不兼容——采用前要想清楚

这三派其实对应了 MITNC 的三重身份：它是抗议、是梗、也是一份真的会被人拿去用的协议文本。

## 参考资料

- [the-shop/mitnc 官方仓库](https://github.com/the-shop/mitnc)
- [Anthropic 扩大 Claude 对 AI 研究的防护（Channel News Asia）](https://www.channelnewsasia.com/business/anthropic-expands-claude-safeguards-ai-research-6726601)
- [Anthropic 下一代 Opus 将拦截预训练研究](https://aifrontierpost.com/articles/anthropic-next-opus-blocks-pretraining-research-dec18/)
