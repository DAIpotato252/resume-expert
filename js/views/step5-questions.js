/** Step 5 · 经历追问 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;

  function tagTone(tag) {
    if (tag === '缺口补齐') return 'danger';
    if (tag === '量化补全') return 'warn';
    if (tag === '转型叙事') return 'accent';
    if (tag === '能力补齐') return 'accent';
    return 'neutral';
  }

  function renderCard(q, state) {
    var answer = state.answers[q.id] || '';
    var gen = state.generated[q.id];
    var body = '<div class="q-card">' +
      '<div class="q-head">' + UI.badge(q.tag, tagTone(q.tag)) +
      '<span class="text-xs muted">' + esc(q.target) + '</span></div>' +
      '<div class="q-question">' + esc(q.question) + '</div>' +
      '<div class="q-why">为什么问：' + esc(q.why) + '</div>' +
      '<div class="q-hints">' + (q.hints || []).map(function (h) { return '<span>' + esc(h) + '</span>'; }).join('') + '</div>' +
      '<textarea class="textarea q-answer" data-qid="' + esc(q.id) + '" placeholder="按提示分点回答，尽量带上方法与数据">' + esc(answer) + '</textarea>' +
      '<div class="q-foot">' +
      '<span class="text-xs muted">生成后会自动加入最终简历：' + esc(q.placeLabel || '补充经历') + '</span>' +
      '<div class="row">' +
      '<button class="btn btn-sm" data-action="clear-answer" data-qid="' + esc(q.id) + '">清空</button>' +
      '<button class="btn btn-sm btn-primary" data-action="gen-bullets" data-qid="' + esc(q.id) + '">' + (gen ? '重新生成表达' : '生成简历表达') + '</button>' +
      '</div></div>';

    if (gen && gen.variants && gen.variants.length) {
      body += '<div class="q-result">' +
        '<div class="text-xs muted">选择一条用于简历（可稍后在「简历优化」中继续修改）</div>' +
        gen.variants.map(function (v, idx) {
          var selected = (gen.selected || 0) === idx;
          return '<label class="bullet-option' + (selected ? ' is-selected' : '') + '">' +
            '<input type="radio" name="variant-' + esc(q.id) + '" data-action="select-variant" data-qid="' + esc(q.id) + '" data-index="' + idx + '"' + (selected ? ' checked' : '') + '>' +
            '<span class="bullet-text">' + esc(v.text) +
            '<span class="bullet-meta">' + esc(v.style) + ' · ' + esc(v.note || '') + '</span></span>' +
            '<button class="btn btn-sm btn-ghost" data-action="copy-bullet" data-qid="' + esc(q.id) + '" data-index="' + idx + '">复制</button>' +
            '</label>';
        }).join('') +
        '</div>';
    }

    return UI.card({ body: body });
  }

  RX.views[5] = {
    render: function (root, state) {
      if (!state.analysis) { root.innerHTML = '<div class="workspace-inner">' + UI.pageHead(RX.steps[4]) + UI.locked() + '</div>'; return; }
      var questions = state.analysis.questions;
      var answered = questions.filter(function (q) { return (state.answers[q.id] || '').trim(); }).length;
      var generatedCount = questions.filter(function (q) { return state.generated[q.id]; }).length;

      var head = UI.pageHead(RX.steps[4],
        UI.prevBtn(4) +
        '<button class="btn btn-sm" data-action="gen-all">全部生成表达</button>' +
        '<button class="btn btn-sm btn-primary" data-action="goto" data-step="6">下一步：简历优化</button>');

      var progressCard = UI.card({
        tight: true,
        body: '<div class="row" style="gap:14px"><span class="text-sm">回答进度</span>' +
          '<div class="grow">' + UI.progress(questions.length ? answered / questions.length * 100 : 0, 'accent') + '</div>' +
          '<span class="text-sm strong">' + answered + ' / ' + questions.length + '</span>' +
          '<span class="text-xs muted">已生成表达 ' + generatedCount + ' 条</span></div>'
      });

      root.innerHTML = '<div class="workspace-inner">' +
        head + progressCard +
        questions.map(function (q) { return renderCard(q, state); }).join('') +
        '</div>';
    },

    bind: function (root) {
      var D = RX.dom;

      D.onInput(root, '.q-answer', function (e, el) {
        var qid = el.getAttribute('data-qid');
        RX.store.update(function (s) { s.answers[qid] = el.value; }, { silent: true });
      });

      D.on(root, 'click', '[data-action="gen-bullets"]', function (e, el) {
        RX.app.generateBullets(el.getAttribute('data-qid'));
      });

      D.on(root, 'click', '[data-action="gen-all"]', function () {
        RX.app.generateAllBullets();
      });

      D.on(root, 'click', '[data-action="clear-answer"]', function (e, el) {
        var qid = el.getAttribute('data-qid');
        RX.store.update(function (s) {
          delete s.answers[qid];
          delete s.generated[qid];
        });
      });

      D.on(root, 'change', '[data-action="select-variant"]', function (e, el) {
        RX.app.selectVariant(el.getAttribute('data-qid'), parseInt(el.getAttribute('data-index'), 10));
      });

      D.on(root, 'click', '[data-action="copy-bullet"]', function (e, el) {
        var qid = el.getAttribute('data-qid');
        var idx = parseInt(el.getAttribute('data-index'), 10);
        var gen = RX.store.get().generated[qid];
        if (gen && gen.variants[idx]) UI.copy(gen.variants[idx].text, '已复制该条表达');
      });
    }
  };
})(window);
