/** Step 2 · JD 解析 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;

  function categoryTone(cat) {
    if (cat === 'AI技术') return 'accent';
    if (cat === '数据') return 'success';
    if (cat === '业务系统') return 'warn';
    return 'neutral';
  }

  RX.views[2] = {
    render: function (root, state) {
      if (!state.analysis) { root.innerHTML = '<div class="workspace-inner">' + UI.pageHead(RX.steps[1]) + UI.locked() + '</div>'; return; }
      var jd = state.analysis.jd;

      var stats = '<div class="grid grid-4">' +
        UI.stat('职责条目', jd.duties.length, '条') +
        UI.stat('硬性要求', jd.hardRequirements.length, '条') +
        UI.stat('识别关键词', jd.keywords.length, '个') +
        UI.stat('经验门槛', jd.yearsRequired ? jd.yearsRequired : '未明确', jd.yearsRequired ? '年以上' : '') +
        '</div>';

      var duties = jd.duties.length
        ? '<ol class="ordered duty-list stack-sm">' + jd.duties.map(function (d) {
          return '<li><span class="duty-text">' + esc(d.text) + '</span>' +
            (d.terms.length ? '<span class="chip-list">' + d.terms.slice(0, 4).map(function (t) {
              return '<span class="chip">' + esc(t) + '</span>';
            }).join('') + '</span>' : '') + '</li>';
        }).join('') + '</ol>'
        : '<div class="muted text-sm">未识别到明确的职责描述</div>';

      var hards = jd.hardRequirements.length
        ? '<ul class="list-divided req-list">' + jd.hardRequirements.map(function (h) {
          return '<li><span class="req-type">' + UI.badge(h.type || '综合', h.type === '经验' || h.type === '学历' ? 'danger' : 'neutral') + '</span>' +
            '<span class="grow">' + esc(h.text) + '</span></li>';
        }).join('') + '</ul>'
        : '<div class="muted text-sm">未识别到硬性要求</div>';

      var implicit = jd.implicitRequirements.length
        ? '<ul class="list-divided">' + jd.implicitRequirements.map(function (i) {
          return '<li><div class="text-sm">' + esc(i.text) + '</div><div class="text-xs muted">依据：' + esc(i.basis) + '</div></li>';
        }).join('') + '</ul>'
        : '<div class="muted text-sm">未推断出隐性要求</div>';

      var grouped = RX.utils.groupBy(jd.keywords, function (k) { return k.category; });
      var keywordBody = Object.keys(grouped).map(function (cat) {
        return '<div class="stack-sm"><div class="row">' + UI.badge(cat, categoryTone(cat)) +
          '<span class="text-xs muted">' + grouped[cat].length + ' 个</span></div>' +
          UI.keywordChips(grouped[cat]) + '</div>';
      }).join('') || '<div class="muted text-sm">未识别到关键词</div>';

      var ideal = '<p class="ideal-summary">' + esc(jd.idealCandidate.summary) + '</p>' +
        '<ul class="list-divided" style="margin-top:12px">' + jd.idealCandidate.bullets.map(function (b) {
          return '<li><div class="text-xs muted">' + esc(b.label) + '</div><div class="text-sm">' + esc(b.text) + '</div></li>';
        }).join('') + '</ul>';

      var capRows = jd.capabilityTable.map(function (c) {
        var tone = c.importance === '高' ? 'danger' : (c.importance === '中' ? 'warn' : 'neutral');
        return '<tr>' +
          '<td><div class="strong">' + esc(c.name) + '</div><div class="text-xs muted">' + esc(c.desc) + '</div></td>' +
          '<td class="col-mid"><div class="cap-weight">' + UI.progress(c.weight, c.importance === '高' ? 'accent' : '') + '<span>' + c.weight + '%</span></div></td>' +
          '<td class="col-narrow">' + UI.badge(c.importance, tone) + '</td>' +
          '<td>' + (c.evidence.length ? '<div class="chip-list">' + c.evidence.slice(0, 6).map(function (t) {
            return '<span class="chip">' + esc(t) + '</span>';
          }).join('') + '</div>' : '<span class="muted text-xs">—</span>') + '</td>' +
          '</tr>';
      }).join('');

      var capTable = '<div class="table-wrap"><table class="table">' +
        '<thead><tr><th>能力项</th><th>JD 权重</th><th>重要性</th><th>JD 依据（关键词）</th></tr></thead>' +
        '<tbody>' + capRows + '</tbody></table></div>';

      root.innerHTML = '<div class="workspace-inner">' +
        UI.pageHead(RX.steps[1], UI.prevBtn(1) + '<button class="btn btn-sm btn-primary" data-action="goto" data-step="3">下一步：简历诊断</button>') +
        stats +
        '<div class="grid grid-2">' +
        UI.card({ title: '岗位职责', sub: 'JD 明确要求你做的事', body: duties }) +
        UI.card({ title: '硬性要求', sub: '初筛门槛，缺失会直接被筛掉', body: hards }) +
        '</div>' +
        '<div class="grid grid-2">' +
        UI.card({ title: '隐性要求', sub: 'JD 没直说但面试一定会考', body: implicit }) +
        UI.card({ title: '理想候选人画像', sub: '综合职责、门槛与隐性标准', body: ideal }) +
        '</div>' +
        UI.card({ title: '关键词', sub: '按类别分组，面试与简历都应对齐这些词', body: '<div class="stack">' + keywordBody + '</div>' }) +
        UI.card({ title: '核心能力表', sub: '权重来自关键词在 JD 中的出现频次', body: capTable, tight: true }) +
        '</div>';
    }
  };
})(window);
