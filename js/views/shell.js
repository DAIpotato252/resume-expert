/** 应用外壳：顶部进度步骤条 + 顶栏状态
 * 步骤条只在首次构建 DOM，之后原地更新 class，让圆点与连线的状态变化走 CSS 过渡。 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;

  var shell = RX.shell = {};

  var CHECK_SVG = '<svg class="step-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3.6 8.4l2.9 2.9 5.9-6.2"></path></svg>';

  function nodeHtml(step, isLast) {
    return '<li class="step-node" data-node="' + step.id + '">' +
      '<button class="step-item" type="button" data-action="goto" data-step="' + step.id + '" title="' + esc(step.title) + '">' +
      '<span class="step-dot"><span class="step-num">' + step.id + '</span>' + CHECK_SVG + '</span>' +
      '<span class="step-title">' + esc(step.short || step.title) + '</span>' +
      '</button>' +
      (isLast ? '' : '<span class="step-line" aria-hidden="true"></span>') +
      '</li>';
  }

  function build(box) {
    box.innerHTML = '<div class="stepbar-inner">' +
      '<ol class="stepper">' + RX.steps.map(function (s, i) {
        return nodeHtml(s, i === RX.steps.length - 1);
      }).join('') + '</ol>' +
      '<div class="stepbar-compact">' +
      '<div class="compact-head"><span class="compact-label" id="compact-label"></span>' +
      '<span class="compact-count" id="compact-count"></span></div>' +
      '<div class="progress progress-thin"><div class="progress-bar is-accent" id="compact-bar" style="width:0%"></div></div>' +
      '</div></div>';
  }

  shell.renderStepbar = function () {
    var state = RX.store.get();
    var box = document.getElementById('stepbar');
    if (!box) return;
    if (!box.querySelector('.stepper')) build(box);

    RX.steps.forEach(function (step) {
      var node = box.querySelector('.step-node[data-node="' + step.id + '"]');
      if (!node) return;
      var st = RX.stepStatus(state, step.id);
      var active = state.step === step.id;
      var visited = !!((state.ui && state.ui.visited) || {})[step.id];
      /* 步骤条语义：已走过 / 已查看且业务上已完成 → 对勾；当前 → 主色高亮；其余 → 置灰 */
      var completed = !active && !!st.done && (step.id < state.step || visited);

      node.classList.toggle('is-active', active);
      node.classList.toggle('is-done', completed);
      node.classList.toggle('is-locked', !!st.locked);
      node.classList.toggle('is-todo', !active && !completed && !st.locked);

      var btn = node.querySelector('.step-item');
      if (btn) {
        if (active) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
        btn.setAttribute('aria-label', '第 ' + step.id + ' 步：' + step.title + '（' + st.label + '）');
      }
    });

    /* 窄屏文字进度：第 X 步・步骤名称 */
    var cur = RX.steps.filter(function (s) { return s.id === state.step; })[0] || RX.steps[0];
    var label = document.getElementById('compact-label');
    if (label) label.textContent = '第 ' + cur.id + ' 步・' + cur.title;
    var count = document.getElementById('compact-count');
    if (count) count.textContent = cur.id + ' / ' + RX.steps.length;
    var bar = document.getElementById('compact-bar');
    if (bar) bar.style.width = Math.round(cur.id / RX.steps.length * 100) + '%';
  };

  shell.renderTopbar = function () {
    var chip = document.getElementById('engine-chip');
    if (chip) chip.textContent = RX.aiService.getProviderName();
  };
})(window);
