/** 导出器：把结构化结果转成 Markdown / 纯文本，便于复制到其他工具 */
(function (global) {
  'use strict';
  var RX = global.RX;

  function bullets(list) {
    return (list || []).map(function (b) { return '- ' + b; }).join('\n');
  }

  function resumeMarkdown(r) {
    if (!r) return '';
    var out = [];
    out.push('# ' + r.personal.name);
    out.push([r.personal.phone, r.personal.email, r.personal.city].filter(Boolean).join(' | '));
    out.push('求职意向：' + [r.intention.role, r.intention.industry, r.intention.companyType].filter(Boolean).join(' · '));
    out.push('');
    out.push('## 职业摘要');
    out.push(r.summary);
    out.push('');
    out.push('## 核心能力');
    r.coreCapabilities.forEach(function (c) { out.push('- **' + c.name + '**：' + c.items.join('、')); });
    out.push('');
    out.push('## 工作经历');
    r.work.forEach(function (e) {
      out.push('### ' + e.company + (e.role ? ' · ' + e.role : '') + (e.period ? '（' + e.period + '）' : ''));
      out.push(bullets(e.bullets));
      out.push('');
    });
    out.push('## 项目经历');
    r.projects.forEach(function (e) {
      out.push('### ' + e.name + (e.role ? ' · ' + e.role : '') + (e.period ? '（' + e.period + '）' : ''));
      out.push(bullets(e.bullets));
      out.push('');
    });
    out.push('## 技能工具');
    r.skills.forEach(function (g) { out.push('- **' + g.group + '**：' + g.items.join('、')); });
    out.push('');
    out.push('## 教育背景');
    r.education.forEach(function (line) { out.push('- ' + line); });
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function resumeText(r) {
    if (!r) return '';
    var out = [];
    out.push(r.personal.name);
    out.push([r.personal.phone, r.personal.email, r.personal.city].filter(Boolean).join(' | '));
    out.push('求职意向：' + [r.intention.role, r.intention.industry, r.intention.companyType].filter(Boolean).join(' · '));
    out.push('');
    out.push('职业摘要');
    out.push(r.summary);
    out.push('');
    out.push('核心能力');
    r.coreCapabilities.forEach(function (c) { out.push('· ' + c.name + '：' + c.items.join('、')); });
    out.push('');
    out.push('工作经历');
    r.work.forEach(function (e) {
      out.push(e.company + (e.role ? ' | ' + e.role : '') + (e.period ? ' | ' + e.period : ''));
      (e.bullets || []).forEach(function (b) { out.push('· ' + b); });
      out.push('');
    });
    out.push('项目经历');
    r.projects.forEach(function (e) {
      out.push(e.name + (e.role ? ' | ' + e.role : '') + (e.period ? ' | ' + e.period : ''));
      (e.bullets || []).forEach(function (b) { out.push('· ' + b); });
      out.push('');
    });
    out.push('技能工具');
    r.skills.forEach(function (g) { out.push('· ' + g.group + '：' + g.items.join('、')); });
    out.push('');
    out.push('教育背景');
    r.education.forEach(function (line) { out.push('· ' + line); });
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function interviewMarkdown(iv) {
    if (!iv) return '';
    var out = ['# 面试准备', ''];
    out.push('## 自我介绍（60 秒）');
    out.push(iv.selfIntro.short);
    out.push('');
    out.push('## 自我介绍（90 秒）');
    out.push(iv.selfIntro.long);
    out.push('');
    out.push('## 可能的追问');
    iv.questions.forEach(function (q, i) {
      out.push('### Q' + (i + 1) + '. ' + q.q);
      out.push('- 考察点：' + q.intent);
      out.push('- 回答框架：' + q.framework);
      out.push('- 需准备：' + q.evidence);
      out.push('');
    });
    out.push('## 需准备的证据');
    iv.evidence.forEach(function (e) { out.push('- **' + e.title + '**：' + e.detail); });
    out.push('');
    out.push('## 可能夸大的表达');
    iv.exaggeration.forEach(function (e) { out.push('- 「' + e.expr + '」\n  - 风险：' + e.risk + '\n  - 建议：' + e.fix); });
    out.push('');
    out.push('## 建议补充的数据');
    iv.dataToAdd.forEach(function (d) { out.push('- 「' + d.text + '」→ ' + d.metrics.join('、')); });
    return out.join('\n');
  }

  function reportMarkdown(state) {
    var a = state.analysis;
    if (!a) return '';
    var out = ['# 简历专家 · 分析报告', ''];
    out.push('目标岗位：' + (state.input.targetRole || '未填写') + '（' + (state.input.industry || '未填写') + '）');
    out.push('');
    out.push('## 一、JD 解析');
    out.push('### 核心能力表');
    out.push('| 能力项 | 权重 | 重要性 | JD 依据 |');
    out.push('| --- | --- | --- | --- |');
    a.jd.capabilityTable.forEach(function (c) {
      out.push('| ' + c.name + ' | ' + c.weight + '% | ' + c.importance + ' | ' + (c.evidence.join('、') || '—') + ' |');
    });
    out.push('');
    out.push('### 硬性要求');
    a.jd.hardRequirements.forEach(function (h) { out.push('- ' + h.text); });
    out.push('');
    out.push('### 隐性要求');
    a.jd.implicitRequirements.forEach(function (h) { out.push('- ' + h.text + '（依据：' + h.basis + '）'); });
    out.push('');
    out.push('## 二、简历诊断');
    out.push('匹配度评分：**' + a.diagnosis.overall + ' / 100** —— ' + a.diagnosis.verdict);
    out.push('');
    out.push('| 维度 | 得分 |');
    out.push('| --- | --- |');
    a.diagnosis.dimensions.forEach(function (d) { out.push('| ' + d.name + ' | ' + d.score + ' |'); });
    out.push('');
    out.push('### 主要问题');
    a.diagnosis.issues.forEach(function (i) { out.push('- [' + RX.ui.severityLabel(i.severity) + '] ' + i.title + '（' + i.evidence + '）'); });
    out.push('');
    out.push('### 优先修改建议');
    a.diagnosis.suggestions.forEach(function (s, i) { out.push((i + 1) + '. **' + s.title + '** —— ' + s.why + '（位置：' + s.where + '，预期：' + s.impact + '）'); });
    out.push('');
    out.push('## 三、匹配分析');
    out.push('| JD 要求 | 简历证据 | 证据强度 | 是否补充 | 优化建议 |');
    out.push('| --- | --- | --- | --- | --- |');
    a.match.rows.forEach(function (r) {
      var ev = r.evidence.map(function (e) { return e.text; }).join('；') || '—';
      out.push('| ' + r.requirement + ' | ' + ev + ' | ' + r.strength + ' | ' + r.need + ' | ' + r.suggestion + ' |');
    });
    out.push('');
    out.push('## 四、最终简历');
    out.push(resumeMarkdown(state.finalResume));
    out.push('');
    out.push('## 五、面试准备');
    out.push(interviewMarkdown(state.interview));
    return out.join('\n');
  }

  RX.exporters = {
    resumeMarkdown: resumeMarkdown,
    resumeText: resumeText,
    interviewMarkdown: interviewMarkdown,
    reportMarkdown: reportMarkdown
  };
})(window);
