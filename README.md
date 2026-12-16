<p align="center">
  <img src="assets/logo.png" width="88" alt="简历专家">
</p>

# 简历专家

**JD 定制简历优化 Agent**

> 投递前，先让简历精准匹配岗位。
>
> 输入岗位 JD 与原始简历，一键完成岗位拆解、简历诊断、内容优化与面试准备。

**[在线直接使用 →](https://daipotato252.github.io/resume-expert/)**　｜　无需安装，打开浏览器就能用；数据只存在你自己的浏览器里。

它不是普通的简历润色工具，而是围绕**某一个目标岗位的 JD** 展开的定制化优化 Agent：先拆 JD，再诊断简历与 JD 的差距，然后追问挖掘可迁移经历、重构表达，最后产出可直接投递的简历与面试准备材料。

## 数据安全

**数据仅保存在本机浏览器，安全不外泄。**

- 所有输入（JD、简历、补充信息）、分析结果、追问回答与最终简历，都只写入浏览器 `localStorage`（键名 `resume-expert:state:v1`），不上传任何服务器。
- 当前版本使用**本地 Mock AI**，分析逻辑完全在浏览器内执行，可离线运行。
- 刷新页面数据不会丢失；点击右上角「重置」可一键清空全部本地数据并回到欢迎页。
- 后续若接入真实大模型，数据会随请求发送给你配置的模型服务（建议通过自有后端代理，避免泄露 API Key），届时请自行评估数据合规要求。

## 快速开始

### 在线使用（推荐，无需安装）

打开 **https://daipotato252.github.io/resume-expert/**，点「开始优化」即可。

### 下载到本地使用

**方式一：下载 ZIP** —— 本页右上角绿色 `Code` 按钮 → `Download ZIP`，解压后双击 `index.html`。

**方式二：git clone**

```bash
git clone https://github.com/DAIpotato252/resume-expert.git
cd resume-expert
```

零依赖、零构建、不引 CDN，**不需要安装 Node 或任何环境**，双击 `index.html`（或拖进浏览器）就能运行，离线也能用。

### 体验步骤

1. 首屏点击「开始优化」；
2. 第 1 步点击右上角「使用示例数据」——示例用户为 3-5 年经验的产品经理，做过 ERP / WMS / 经营数据报表，现在想转 AI 产品经理；
3. 点击「开始分析」，按顶部步骤条依次查看 8 步结果。

## 使用流程（8 步）

| 步骤 | 名称 | 产出 |
| --- | --- | --- |
| 1 | 输入材料 | 目标岗位、目标 JD、原始简历（必填）；行业、公司类型、求职阶段、希望突出的能力（收纳在「高级选项」） |
| 2 | JD 解析 | 职责、硬性要求、隐性要求、关键词（按类别分组）、理想候选人画像、核心能力表（权重归一到 100%） |
| 3 | 简历诊断 | 0-100 匹配度评分、6 个维度评分、主要问题（按风险排序）、优先修改建议（含位置与预期收益） |
| 4 | 匹配分析 | 「JD 要求 - 简历证据 - 证据强度（强/中/弱/缺失）- 是否补充 - 优化建议」逐条对照 |
| 5 | 经历追问 | 5-10 张追问卡片；填写回答后按「动作 + 方法 + 结果」重组出 2-3 个 bullet 变体，可选一条写入简历 |
| 6 | 简历优化 | 「修改前 - 修改后（可编辑）- 修改理由 - 风险提示」对照表；支持更简洁 / 降低夸张 / 更偏 AI 产品 / 更偏 ToB SaaS 四种视角；同页可切到「最终简历」 |
| 7 | 面试准备 | 10 个可能追问（含考察点、回答框架、需准备的证据）、可能夸大的表达、建议补充的数据、60 秒 / 90 秒自我介绍 |
| 8 | 导出结果 | 复制 Markdown / 纯文本 / 面试准备 / 完整报告，打印另存 PDF；导出 Word 为占位 Dialog |

**最终简历**包含：个人信息、求职意向、职业摘要、核心能力、工作经历、项目经历、技能工具、教育背景。

## 设计原则

- **不编造经历**：量化缺失处保留 `[待补充：xxx]` 占位符并写入风险提示；AI 化改写会提示「需有真实实践支撑」。
- **证据强度分级**：每条 JD 要求都对应到简历中的具体证据，并区分强 / 中 / 弱 / 缺失，避免「看起来相关但说不清」。
- **可回退、可编辑**：已完成的步骤可随时点击步骤条回退；优化后的表达可直接在表格中手改，最终简历实时联动。

## 架构

视图只读 `RX.store`，AI 调用只走 `RX.aiService`；引擎层是纯函数、不依赖 DOM，可单独测试。

```
index.html
css/      tokens（设计令牌）· base · components · views · experience（欢迎页/步骤条/动效/骨架屏/校验）
js/
  core/       namespace · utils · store（状态 + localStorage）· dom
  data/       knowledge（术语库 / 能力模型 / 对齐规则）· sample（示例数据）
  engine/     jdParser · resumeParser · diagnosis · matcher · questioner
              · optimizer · resumeBuilder · interview · index   ← 纯逻辑，无 DOM
  services/   aiService（唯一 AI 入口）+ providers/mockProvider、llmProvider
  ui/         components（卡片 / 表格 / Badge / Progress / 骨架屏 / 简历文档）· exporters
  views/      step1…step8 + shell（顶栏与步骤条）· main.js（控制器）
tools/    smoke-test.js（引擎冒烟测试）
```

## 接入真实大模型

`js/services/providers/llmProvider.js` 已写好 Prompt 构造与输出 JSON schema，接口约定与 mock 完全一致，**视图层零改动**：

1. 在 `CONFIG` 中把 `enabled` 改为 `true`，填写 `endpoint`（建议由后端代理转发到模型服务，避免泄露 Key）与 `model`；
2. 按需调整 `requestJSON()` 的鉴权方式；
3. 在 `js/services/aiService.js` 中调用 `RX.aiService.setProvider('llm')`（或做 UI 引擎切换）。

需要实现的三个方法：`analyze(input, options)`、`generateBullets(question, answer, input)`、`optimize(input, options)`。

## 测试

```bash
node tools/smoke-test.js   # 引擎冒烟测试（纯 Node，无需浏览器）
```

## 已知取舍

- 导出 Word 目前是占位弹窗（提供复制 Markdown 与打印 PDF 的替代方案）；真正生成 `.docx` 需要后端或引入文档库。
- 导航为顶部横向步骤条，窄屏（≤820px）自动降级为「第 X 步・步骤名称」文字进度。
- 当前分析规则基于内置术语库与能力模型，面向产品 / B 端 / AI 产品类岗位效果最好；其他岗位可通过补充「希望突出的能力」与追问回答来弥补。
