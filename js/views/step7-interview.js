/** Step 7 · 面试准备 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;

  RX.views[7] = {
    render: function (root, state) {
      if (!state.analysis || !state.interview) { root.innerHTML = '<div class="workspace-inner">' + UI.pageHead(RX.steps[6]) + UI.locked() + '</div>'; return; }
      var iv = state.interview;
      var introTab = state.ui.introTab || '60s';

      var introBody = '<div class="row-between" style="margin-bottom:10px">' +
        '<div class="segmented">' +
        '<button data-action="intro-tab" data-tab="60s"' + (introTab === '60s' ? ' class="is-active"' : '') + '>60 秒版</button>' +
        '<button data-action="intro-tab" data-tab="90s"' + (introTab === '90s' ? ' class="is-active"' : '') + '>90 秒版</button>' +
        '</div>' +
        '<button class="btn btn-sm" data-action="copy-intro">复制自我介绍</button></div>' +
        '<div class="intro-box">' + esc(introTab === '90s' ? iv.selfIntro.long : iv.selfIntro.short) + '</div>';

      var qRows = iv.questions.map(function (q, i) {
        return '<tr><td class="q-col"><span class="text-xs muted">Q' + (i + 1) + '</span> ' + esc(q.q) + '</td>' +
          '<td>' + esc(q.intent) + '</td>' +
          '<td>' + esc(q.framework) + '</td>' +
          '<td class="text-sm secondary">' + esc(q.evidence) + '</td></tr>';
      }).join('');

      var evidence = '<ul class="list-divided">' + iv.evidence.map(function (e) {
        return '<li><div class="text-sm strong">' + esc(e.title) + '</div><div class="text-sm secondary">' + esc(e.detail) + '</div></li>';
      }).join('') + '</ul>';

      var exaggeration = '<div class="table-wrap"><table class="table">' +
        '<thead><tr><th style="width:30%">简历中的表达</th><th>风险</th><th style="width:30%">建议改法</th></tr></thead><tbody>' +
        iv.exaggeration.map(function (e) {
          return '<tr><td>' + esc(e.expr) + '</td><td class="text-sm secondary">' + esc(e.risk) + '</td><td class="text-sm">' + esc(e.fix) + '</td></tr>';
        }).join('') + '</tbody></table></div>';

      var data = '<div class="table-wrap"><table class="table">' +
        '<thead><tr><th style="width:40%">缺少量化的经历</th><th>建议补充的指标</th></tr></thead><tbody>' +
        iv.dataToAdd.map(function (d) {
          return '<tr><td>' + esc(d.text) + '</td><td><div class="tag-row">' + d.metrics.map(function (m) {
            return '<span class="chip">' + esc(m) + '</span>';
          }).join('') + '</div></td></tr>';
        }).join('') + '</tbody></table></div>';

      root.innerHTML = '<div class="workspace-inner">' +
        UI.pageHead(RX.steps[6], UI.prevBtn(6) + '<button class="btn btn-sm" data-action="copy-interview">复制面试准备</button>' +
          '<button class="btn btn-sm btn-primary" data-action="goto" data-step="8">下一步：导出结果</button>') +
        UI.card({ title: '自我介绍', sub: '按「过往积累 → 代表成果 → 转型准备 → 岗位契合」组织', body: introBody }) +
        UI.card({ title: '可能被追问的 10 个问题', sub: '缺口题优先，前 3 题几乎一定会问', tight: true,
          body: '<div class="table-wrap"><table class="table"><thead><tr><th>问题</th><th>考察点</th><th>回答框架</th><th>需准备</th></tr></thead><tbody>' + qRows + '</tbody></table></div>' }) +
        '<div class="grid grid-2">' +
        UI.card({ title: '需准备的证据', sub: '每条能力都要有可追问的案例', body: evidence }) +
        UI.card({ title: '可能夸大的表达', sub: '面试官最容易在这里追问', body: exaggeration, tight: true }) +
        '</div>' +
        UI.card({ title: '建议补充的数据', sub: '补齐后可直接回到「简历优化」更新', body: data, tight: true }) +
        '</div>';
    },

    bind: function (root) {
      RX.dom.on(root, 'click', '[data-action="intro-tab"]', function (e, el) {
        RX.store.update(function (s) { s.ui.introTab = el.getAttribute('data-tab'); });
      });
    }
  };
})(window);
