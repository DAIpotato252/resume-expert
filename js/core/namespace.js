/**
 * 全局命名空间。所有模块以 IIFE 挂载到 window.RX 上，
 * 不使用打包工具，双击 index.html 即可运行；也便于将来迁移到 ES Module / 框架。
 */
(function (global) {
  'use strict';
  var RX = global.RX = global.RX || {};

  RX.version = '1.0.0';
  RX.product = { name: '简历专家', tagline: 'JD 定制简历优化 Agent' };

  /** 流程步骤定义（顶部步骤条与路由共用；short 为步骤条上的精简名称） */
  RX.steps = [
    { id: 1, short: '材料', title: '输入材料', desc: '填写目标岗位、目标 JD 与原始简历。可一键载入示例数据。' },
    { id: 2, short: 'JD', title: 'JD 解析', desc: '把 JD 拆成职责、硬性要求、隐性要求、关键词与核心能力表。' },
    { id: 3, short: '诊断', title: '简历诊断', desc: '给出 0-100 匹配度评分、维度评分、主要问题与优先修改建议。' },
    { id: 4, short: '匹配', title: '匹配分析', desc: '逐条对齐「JD 要求 - 简历证据 - 证据强度 - 是否补充 - 优化建议」。' },
    { id: 5, short: '追问', title: '经历追问', desc: '针对缺口与量化缺失生成追问，回答后可直接产出可用 bullet。' },
    { id: 6, short: '优化', title: '简历优化', desc: '查看修改前后对照、修改理由与风险提示，并生成最终简历。' },
    { id: 7, short: '面试', title: '面试准备', desc: '预测追问、需准备的证据、可能夸大的表达与建议补充的数据。' },
    { id: 8, short: '导出', title: '导出结果', desc: '复制最终简历与面试准备材料，或打印为 PDF。' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
