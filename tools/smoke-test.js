/**
 * 引擎冒烟测试（Node 直接运行，无需浏览器）：
 *   node tools/smoke-test.js
 * 校验：示例数据能跑通「解析 → 诊断 → 匹配 → 追问 → 优化 → 简历 → 面试」全链路。
 */
'use strict';
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const files = [
  'js/core/namespace.js',
  'js/core/utils.js',
  'js/data/knowledge.js',
  'js/data/sample.js',
  'js/engine/jdParser.js',
  'js/engine/resumeParser.js',
  'js/engine/diagnosis.js',
  'js/engine/matcher.js',
  'js/engine/questioner.js',
  'js/engine/optimizer.js',
  'js/engine/resumeBuilder.js',
  'js/engine/interview.js',
  'js/engine/index.js'
];

files.forEach(function (f) {
  const code = fs.readFileSync(path.join(root, f), 'utf8');
  // eslint-disable-next-line no-eval
  (0, eval)(code);
});

const RX = globalThis.RX;
const E = RX.engine;
const input = RX.sampleData;

const analysis = E.analyze(input);
const ctx = E.buildFullContext(input);
const opt = E.optimize(ctx, { variant: 'default', generated: {}, questions: analysis.questions, answers: {} });
const final = E.buildFinalResume(ctx, { items: opt.items, generated: {}, questions: analysis.questions, manualEdits: {} });
const interview = E.buildInterview(ctx, { items: opt.items, generated: {}, questions: analysis.questions, answers: {}, finalResume: final });

const checks = [];
function check(name, cond, detail) {
  checks.push({ name, ok: !!cond, detail: detail || '' });
}

check('JD 职责条目', analysis.jd.duties.length >= 3, analysis.jd.duties.length + ' 条');
check('JD 硬性要求', analysis.jd.hardRequirements.length >= 3, analysis.jd.hardRequirements.length + ' 条');
check('JD 关键词', analysis.jd.keywords.length >= 10, analysis.jd.keywords.length + ' 个');
check('JD 隐性要求', analysis.jd.implicitRequirements.length >= 3, analysis.jd.implicitRequirements.length + ' 条');
check('经验门槛=3年', analysis.jd.yearsRequired === 3, String(analysis.jd.yearsRequired));
check('能力表权重合计100', analysis.jd.capabilityTable.reduce((a, c) => a + c.weight, 0) === 100);
check('诊断评分区间', analysis.diagnosis.overall > 0 && analysis.diagnosis.overall <= 100, String(analysis.diagnosis.overall));
check('维度6项', analysis.diagnosis.dimensions.length === 6);
check('主要问题非空', analysis.diagnosis.issues.length > 0, analysis.diagnosis.issues.length + ' 条');
check('匹配行数', analysis.match.rows.length >= 6, analysis.match.rows.length + ' 行');
check('追问 5-10 张', analysis.questions.length >= 5 && analysis.questions.length <= 10, analysis.questions.length + ' 张');
check('优化条目', opt.items.length >= 8, opt.items.length + ' 条');
check('最终简历-摘要', !!final.summary && final.summary.length > 30);
check('最终简历-工作经历', final.work.length >= 2, final.work.length + ' 段');
check('最终简历-核心能力', final.coreCapabilities.length >= 2);
check('最终简历-技能', final.skills.length >= 2);
check('面试-10问', interview.questions.length === 10, interview.questions.length + ' 问');
check('面试-自我介绍', interview.selfIntro.short.length > 60);

// 追问 → bullet
const q0 = analysis.questions[0];
const answer = '我当时用 Coze 搭建了一个内部制度问答机器人，接入了 30 多份制度文档，通过提示词约束回答范围，上线后有 30 多位同事使用，回答准确率约 80%';
const variants = E.generateBullets(q0, answer, ctx);
check('追问生成 bullet', variants.length >= 1 && variants[0].text.length > 15, variants.map(v => v.style).join('/'));

// 各视角都能生成
['concise', 'conservative', 'ai', 'tob'].forEach(function (v) {
  const o = E.optimize(ctx, { variant: v, generated: {}, questions: analysis.questions, answers: {} });
  check('视角 ' + v, o.items.length === opt.items.length && o.items[0].after.length > 0, o.items[0].after.slice(0, 40));
});

let failed = 0;
checks.forEach(function (c) {
  if (!c.ok) failed += 1;
  console.log((c.ok ? '  PASS  ' : '  FAIL  ') + c.name + (c.detail ? '  —  ' + c.detail : ''));
});
console.log('\n匹配度评分: ' + analysis.diagnosis.overall + '  |  覆盖率: ' + analysis.match.coverage + '%');
console.log('追问示例: ' + q0.question);
console.log('bullet 示例: ' + (variants[0] ? variants[0].text : ''));
console.log('\n' + (failed ? failed + ' 项失败' : '全部通过'));
process.exit(failed ? 1 : 0);
