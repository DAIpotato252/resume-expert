/** Step 3 · 简历诊断 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;

  RX.views[3] = {
    render: function (root, state) {
      if (!state.analysis) { root.innerHTML = '<div class="workspace-inner">' + UI.pageHead(RX.steps[2]) + UI.locked() + '</div>'; return; }
      var d = state.analysis.diagnosis;
      var st = d.stats;

      var scoreCard = '<div class="score-card">' + UI.scoreRing(d.overall) +
        '<div class="grow"><div class="score-verdict">' + esc(d.verdict) + '</div>' +
        '<div class="score-desc">JD 关键词覆盖率 ' + d.coverage + '%，共 ' + st.bulletCount + ' 条经历，其中 ' + st.quantifiedCount + ' 条含量化结果。</div>' +
        (d.gate ? '<div class="callout callout-warn" style="margin-top:10px">' + esc(d.gate.text) + '</div>' : '') +
        '</div></div>';

      var dims = '<div class="stack">' + d.dimensions.map(function (dim) {
        return '<div class="metric-row" title="' + esc(dim.desc) + '">' +
          '<span>' + esc(dim.name) + '</span>' +
          UI.progress(dim.score, UI.scoreTone(dim.score)) +
          '<span class="metric-value">' + dim.score + '</span></div>';
      }).join('') + '</div>' +
        '<div class="text-xs muted" style="margin-top:10px">权重：岗位匹配 32% · 经历相关 20% · 结果量化 18% · 表达专业 14% · 结构完整 10% · 差异化 6%</div>';

      var keywords = '<div class="stack">' +
        '<div class="stack-sm"><div class="row"><span class="text-sm strong">已覆盖</span>' + UI.badge(d.matchedKeywords.length + ' 个', 'success') + '</div>' +
        UI.keywordChips(d.matchedKeywords) + '</div>' +
        '<div class="stack-sm"><div class="row"><span class="text-sm strong">缺失</span>' + UI.badge(d.missingKeywords.length + ' 个', 'danger') + '</div>' +
        UI.keywordChips(d.missingKeywords) + '</div>' +
        '</div>';

      var issues = d.issues.length
        ? '<ul class="list-divided">' + d.issues.map(function (i) {
          return '<li class="issue-item"><div>' + UI.badge(UI.severityLabel(i.severity) + '风险', UI.severityTone(i.severity)) + '</div>' +
            '<div class="issue-body"><div class="issue-title">' + esc(i.title) + '</div>' +
            '<div class="issue-evidence">' + esc(i.evidence) + ' · 维度：' + esc(i.dimension) + '</div></div></li>';
        }).join('') + '</ul>'
        : '<div class="muted text-sm">未发现明显问题</div>';

      var suggestions = '<ol class="ordered stack">' + d.suggestions.map(function (s) {
        return '<li><div class="text-sm strong">' + esc(s.title) + '</div>' +
          '<div class="text-sm secondary">' + esc(s.why) + '</div>' +
          '<div class="suggest-meta">' + UI.badge('位置：' + s.where, 'outline') + UI.badge('预期：' + s.impact, 'accent') + '</div></li>';
      }).join('') + '</ol>';

      root.innerHTML = '<div class="workspace-inner">' +
        UI.pageHead(RX.steps[2], UI.prevBtn(2) + '<button class="btn btn-sm btn-primary" data-action="goto" data-step="4">下一步：匹配分析</button>') +
        '<div class="grid grid-2">' +
        UI.card({ title: '匹配度评分', sub: '0-100，综合六个维度加权', body: scoreCard }) +
        UI.card({ title: '维度评分', sub: '每一项都对应明确的判断依据', body: dims }) +
        '</div>' +
        UI.card({ title: '关键词覆盖', sub: '绿色为简历已覆盖，灰色为缺失', body: keywords }) +
        '<div class="grid grid-2">' +
        UI.card({ title: '主要问题', sub: '按风险等级排序', body: issues }) +
        UI.card({ title: '优先修改建议', sub: '按投入产出比排序', body: suggestions }) +
        '</div>' +
        '</div>';
    }
  };
})(window);
