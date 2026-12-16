/** Step 4 · 匹配分析 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;

  RX.views[4] = {
    render: function (root, state) {
      if (!state.analysis) { root.innerHTML = '<div class="workspace-inner">' + UI.pageHead(RX.steps[3]) + UI.locked() + '</div>'; return; }
      var m = state.analysis.match;
      var c = m.counts;

      var summary = '<div class="grid grid-4">' +
        UI.stat('证据充分（强）', c['强'], '条', '可直接作为面试案例') +
        UI.stat('证据可用（中）', c['中'], '条', '建议补充规模数据') +
        UI.stat('证据不足（弱）', c['弱'], '条', '需要补充角色与结果') +
        UI.stat('完全缺失', c['缺失'], '条', '需通过追问挖掘') +
        '</div>';

      var coverage = '<div class="row" style="gap:14px"><span class="text-sm">要求覆盖率</span>' +
        '<div class="grow">' + UI.progress(m.coverage, UI.scoreTone(m.coverage)) + '</div>' +
        '<span class="strong">' + m.coverage + '%</span></div>' +
        '<div class="text-xs muted" style="margin-top:6px">按「强 = 1、中 = 0.7、弱 = 0.35、缺失 = 0」加权计算</div>';

      var rows = m.rows.map(function (r) {
        var evidence = r.evidence.length
          ? '<ul class="evidence-list">' + r.evidence.map(function (e) {
            return '<li>' + esc(e.text) + '<span class="ev-src"> — ' + esc(e.source) + '</span></li>';
          }).join('') + '</ul>'
          : '<span class="muted text-sm">未找到相关经历</span>';

        return '<tr>' +
          '<td class="req-cell"><span class="req-kind">' + UI.badge(r.kind, r.kind === '硬性要求' ? 'danger' : (r.kind === '核心职责' ? 'accent' : 'neutral')) + '</span>' +
          esc(r.requirement) + '</td>' +
          '<td>' + evidence + '</td>' +
          '<td class="col-narrow"><div class="strength-cell">' + UI.badge(r.strength, UI.strengthTone(r.strength)) +
          '<span class="strength-note">' + esc(r.note) + '</span></div></td>' +
          '<td class="col-narrow">' + UI.badge(r.need, UI.needTone(r.need)) + '</td>' +
          '<td class="text-sm secondary">' + esc(r.suggestion) + '</td>' +
          '</tr>';
      }).join('');

      var table = '<div class="table-wrap"><table class="table">' +
        '<thead><tr><th style="width:26%">JD 要求</th><th style="width:28%">简历证据</th><th>证据强度</th><th>是否补充</th><th style="width:24%">优化建议</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';

      root.innerHTML = '<div class="workspace-inner">' +
        UI.pageHead(RX.steps[3], UI.prevBtn(3) + '<button class="btn btn-sm btn-primary" data-action="goto" data-step="5">下一步：经历追问</button>') +
        summary +
        UI.card({ title: '覆盖情况', body: coverage, tight: true }) +
        UI.card({ title: 'JD 要求 - 简历证据对照表', sub: '共 ' + m.rows.length + ' 条要求，优先处理「缺失」与「弱」', body: table, tight: true }) +
        '</div>';
    }
  };
})(window);
