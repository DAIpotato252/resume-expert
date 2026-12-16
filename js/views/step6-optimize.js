/** Step 6 · 简历优化（修改对照 + 最终简历） */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;
  var VARIANTS = RX.engine.OPTIMIZE_VARIANTS;

  function placeholderNote(text) {
    var tokens = String(text || '').match(/\[待补充：[^\]]*\]/g) || [];
    if (!tokens.length) return '';
    return '<div class="text-xs muted" style="margin-top:4px">待补充：' +
      tokens.map(function (t) {
        return '<span class="placeholder-token">' + esc(t.replace(/^\[待补充：/, '').replace(/\]$/, '')) + '</span>';
      }).join(' ') + '</div>';
  }

  function renderRows(items, manualEdits) {
    return items.map(function (item) {
      var value = manualEdits[item.id] || item.after;
      var reasons = '<ul class="opt-reason">' + item.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
      var risks = '<ul class="opt-risk">' + item.risks.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
      return '<tr data-item-id="' + esc(item.id) + '">' +
        '<td class="col-narrow"><div class="text-xs muted">' + esc(item.entryLabel || '') + '</div>' +
        (item.source === 'question' ? '<div style="margin-top:4px">' + UI.badge('追问新增', 'accent') + '</div>' : '') +
        (manualEdits[item.id] ? '<div class="manual-flag">已手动修改</div>' : '') + '</td>' +
        '<td class="opt-before">' + esc(item.before) + '</td>' +
        '<td><textarea class="opt-after" data-item-id="' + esc(item.id) + '" rows="3">' + esc(value) + '</textarea>' +
        placeholderNote(item.after) + '</td>' +
        '<td class="col-mid">' + reasons + '</td>' +
        '<td class="col-mid">' + risks + '</td>' +
        '</tr>';
    }).join('');
  }

  RX.views[6] = {
    render: function (root, state) {
      if (!state.analysis) { root.innerHTML = '<div class="workspace-inner">' + UI.pageHead(RX.steps[5]) + UI.locked() + '</div>'; return; }
      var opt = state.optimization;
      var variant = VARIANTS.filter(function (v) { return v.key === opt.variant; })[0] || VARIANTS[0];
      var tab = state.ui.resumeTab || 'compare';

      var variantBar = '<div class="variant-bar"><span class="label">改写视角</span>' +
        '<div class="segmented">' + VARIANTS.map(function (v) {
          return '<button data-action="set-variant" data-variant="' + esc(v.key) + '"' + (v.key === opt.variant ? ' class="is-active"' : '') + '>' + esc(v.label) + '</button>';
        }).join('') + '</div>' +
        '<span class="text-xs muted">' + esc(variant.desc) + '</span></div>';

      var tabs = '<div class="segmented">' +
        '<button data-action="resume-tab" data-tab="compare"' + (tab === 'compare' ? ' class="is-active"' : '') + '>修改对照</button>' +
        '<button data-action="resume-tab" data-tab="final"' + (tab === 'final' ? ' class="is-active"' : '') + '>最终简历</button>' +
        '</div>';

      var body;
      if (tab === 'compare') {
        body = UI.card({
          title: '修改前 - 修改后 对照表',
          sub: '共 ' + opt.items.length + ' 条 · 「修改后」可直接编辑，最终简历会同步更新',
          tight: true,
          body: '<div class="table-wrap"><table class="table">' +
            '<thead><tr><th>来源</th><th style="width:22%">修改前</th><th style="width:30%">修改后</th><th>修改理由</th><th>风险提示</th></tr></thead>' +
            '<tbody>' + renderRows(opt.items, state.manualEdits) + '</tbody></table></div>'
        });
      } else {
        body = UI.card({
          title: '最终简历预览',
          sub: '由优化后的表达、追问产出与补充信息组装',
          right: '<div class="row"><button class="btn btn-sm" data-action="copy-resume-md">复制 Markdown</button>' +
            '<button class="btn btn-sm" data-action="copy-resume-text">复制纯文本</button></div>',
          body: UI.resumeDoc(state.finalResume)
        });
      }

      root.innerHTML = '<div class="workspace-inner">' +
        UI.pageHead(RX.steps[5], UI.prevBtn(5) + '<button class="btn btn-sm btn-primary" data-action="goto" data-step="7">下一步：面试准备</button>') +
        '<div class="opt-toolbar">' + variantBar + tabs + '</div>' +
        body +
        '</div>';
    },

    bind: function (root) {
      var D = RX.dom;

      D.on(root, 'click', '[data-action="set-variant"]', function (e, el) {
        RX.app.setVariant(el.getAttribute('data-variant'));
      });

      D.on(root, 'click', '[data-action="resume-tab"]', function (e, el) {
        RX.store.update(function (s) { s.ui.resumeTab = el.getAttribute('data-tab'); });
      });

      D.onInput(root, '.opt-after', function (e, el) {
        var id = el.getAttribute('data-item-id');
        RX.app.manualEdit(id, el.value);
      });
    }
  };
})(window);
