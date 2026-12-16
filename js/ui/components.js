/** 展示层通用组件：全部返回 HTML 字符串，便于视图拼装 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var U = RX.utils;
  var esc = U.escapeHtml;

  var UI = RX.ui = {};

  UI.esc = esc;

  UI.badge = function (text, tone) {
    return '<span class="badge' + (tone ? ' badge-' + tone : '') + '">' + esc(text) + '</span>';
  };

  UI.progress = function (value, tone, thin) {
    var pct = U.clamp(Math.round(value || 0), 0, 100);
    return '<div class="progress' + (thin ? ' progress-thin' : '') + '" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
      '<div class="progress-bar' + (tone ? ' is-' + tone : '') + '" style="width:' + pct + '%"></div></div>';
  };

  UI.scoreTone = function (score) { return score >= 80 ? 'success' : (score >= 60 ? 'warn' : 'danger'); };
  UI.strengthTone = function (s) { return s === '强' ? 'success' : (s === '中' ? 'accent' : (s === '弱' ? 'warn' : 'danger')); };
  UI.needTone = function (n) { return n === '是' ? 'danger' : (n === '建议量化' ? 'warn' : 'neutral'); };
  UI.severityTone = function (s) { return s === 'high' ? 'danger' : (s === 'medium' ? 'warn' : 'neutral'); };
  UI.severityLabel = function (s) { return s === 'high' ? '高' : (s === 'medium' ? '中' : '低'); };

  UI.card = function (opts) {
    var head = '';
    if (opts.title || opts.sub || opts.right) {
      head = '<div class="card-head"><div>' +
        '<div class="card-title">' + esc(opts.title || '') + '</div>' +
        (opts.sub ? '<div class="card-sub">' + esc(opts.sub) + '</div>' : '') +
        '</div>' + (opts.right || '') + '</div>';
    }
    return '<section class="card' + (opts.className ? ' ' + opts.className : '') + '">' + head +
      '<div class="card-body' + (opts.tight ? ' card-body-tight' : '') + '">' + opts.body + '</div>' +
      (opts.foot ? '<div class="card-foot">' + opts.foot + '</div>' : '') +
      '</section>';
  };

  UI.stat = function (label, value, unit, note) {
    return '<div class="card stat"><div class="stat-label">' + esc(label) + '</div>' +
      '<div class="stat-value">' + esc(value) + (unit ? '<small>' + esc(unit) + '</small>' : '') + '</div>' +
      (note ? '<div class="stat-note">' + esc(note) + '</div>' : '') + '</div>';
  };

  UI.scoreRing = function (score) {
    var pct = U.clamp(score, 0, 100);
    var r = 46;
    var c = 2 * Math.PI * r;
    var offset = c * (1 - pct / 100);
    var tone = pct >= 80 ? 'is-good' : (pct >= 60 ? 'is-mid' : 'is-low');
    return '<div class="score-ring ' + tone + '">' +
      '<svg viewBox="0 0 108 108" aria-hidden="true">' +
      '<circle class="ring-bg" cx="54" cy="54" r="' + r + '"></circle>' +
      '<circle class="ring-fg" cx="54" cy="54" r="' + r + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"></circle>' +
      '</svg>' +
      '<div class="score-number">' + pct + '<small>/ 100</small></div>' +
      '</div>';
  };

  UI.empty = function (title, desc, actionHtml) {
    return '<div class="card"><div class="empty">' +
      '<div class="empty-title">' + esc(title) + '</div>' +
      (desc ? '<div class="text-sm">' + esc(desc) + '</div>' : '') +
      (actionHtml ? '<div style="margin-top:14px">' + actionHtml + '</div>' : '') +
      '</div></div>';
  };

  UI.locked = function () {
    return UI.empty('尚未开始分析', '请先在「输入材料」中填写目标 JD 与原始简历，点击「开始分析」后即可查看该步骤结果。',
      '<button class="btn btn-primary" data-action="goto" data-step="1">前往输入材料</button>');
  };

  UI.pageHead = function (step, rightHtml) {
    return '<div class="page-head"><div>' +
      '<h1 class="page-title">' + esc(step.title) + '</h1>' +
      '<p class="page-desc">' + esc(step.desc) + '</p>' +
      '</div>' + (rightHtml ? '<div class="page-actions">' + rightHtml + '</div>' : '') + '</div>';
  };

  /** 上一步 / 下一步 按钮（仅导航，不改变任何业务逻辑） */
  UI.prevBtn = function (stepId) {
    return stepId ? '<button class="btn btn-sm" data-action="goto" data-step="' + stepId + '">上一步</button>' : '';
  };

  /* ---------- 骨架屏：分析类步骤的加载态 ---------- */
  function sk(cls) { return '<div class="skeleton' + (cls ? ' ' + cls : '') + '"></div>'; }

  UI.skeleton = function (stepTitle) {
    var stats = '<div class="grid grid-4">' + [1, 2, 3, 4].map(function () {
      return '<div class="card skeleton-card">' + sk(' skeleton-line w-40') + sk(' skeleton-line w-60') + '</div>';
    }).join('') + '</div>';

    var cards = '<div class="grid grid-2">' + [1, 2].map(function () {
      return '<div class="card skeleton-card">' + sk(' skeleton-line w-40') + sk(' skeleton-line w-80') +
        sk(' skeleton-line w-60') + sk(' skeleton-line w-80') + '</div>';
    }).join('') + '</div>';

    var wide = '<div class="card skeleton-card">' + sk(' skeleton-line w-40') +
      sk(' skeleton-line w-80') + sk(' skeleton-line w-60') + '</div>';

    return '<div class="workspace-inner skeleton-page" aria-busy="true" aria-live="polite">' +
      '<div class="skeleton-note"><span class="spinner" aria-hidden="true"></span>正在生成 ' + esc(stepTitle || '分析结果') + '…</div>' +
      '<div class="skeleton-head">' + sk(' skeleton-title') + sk(' skeleton-desc') + '</div>' +
      stats + cards + wide +
      '</div>';
  };

  UI.keywordChips = function (keywords, hitSet) {
    if (!keywords.length) return '<span class="muted text-sm">未识别到关键词</span>';
    return '<div class="chip-list">' + keywords.map(function (k) {
      var hit = hitSet && hitSet[k.term];
      return '<span class="chip ' + (hitSet ? (hit ? 'chip-hit' : 'chip-miss') : '') + '">' +
        esc(k.term) + (k.count > 1 ? '<b>×' + k.count + '</b>' : '') + '</span>';
    }).join('') + '</div>';
  };

  /* ---------- 简历文档预览 ---------- */
  function renderEntry(entry, nameKey) {
    var bullets = (entry.bullets || []).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('');
    return '<div class="r-entry">' +
      '<div class="r-entry-head"><span>' + esc(entry[nameKey] || '') + '</span>' +
      (entry.period ? '<span class="r-period">' + esc(entry.period) + '</span>' : '') + '</div>' +
      (entry.role ? '<div class="r-entry-role">' + esc(entry.role) + '</div>' : '') +
      (bullets ? '<ul class="r-bullets">' + bullets + '</ul>' : '') +
      '</div>';
  }

  UI.resumeDoc = function (r) {
    if (!r) return '';
    var contact = [r.personal.phone, r.personal.email, r.personal.city]
      .filter(function (x) { return x && x.indexOf('请填写') < 0; })
      .map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');

    var intent = [r.intention.role, r.intention.industry, r.intention.companyType].filter(Boolean).join(' · ');

    var caps = r.coreCapabilities.length
      ? '<div class="r-cap-grid">' + r.coreCapabilities.map(function (c) {
        return '<div class="r-cap-name">' + esc(c.name) + '</div><div class="r-cap-items">' + esc(c.items.join('、')) + '</div>';
      }).join('') + '</div>'
      : '<div class="r-summary">（待补充核心能力）</div>';

    var work = r.work.map(function (e) { return renderEntry(e, 'company'); }).join('');
    var projects = r.projects.map(function (e) { return renderEntry(e, 'name'); }).join('');
    var skills = r.skills.map(function (g) {
      return '<div class="r-cap-name">' + esc(g.group) + '</div><div class="r-cap-items">' + esc(g.items.join('、')) + '</div>';
    }).join('');
    var edu = r.education.map(function (line) { return '<div class="r-summary">' + esc(line) + '</div>'; }).join('');

    return '<article class="resume-doc">' +
      '<header class="r-head">' +
      '<div class="r-name">' + esc(r.personal.name) + '</div>' +
      '<div class="r-contact">' + contact + '</div>' +
      '<div class="r-intent">求职意向：' + esc(intent) + '</div>' +
      '</header>' +
      '<section class="r-section"><div class="r-section-title">职业摘要</div><div class="r-summary">' + esc(r.summary) + '</div></section>' +
      '<section class="r-section"><div class="r-section-title">核心能力</div>' + caps + '</section>' +
      '<section class="r-section"><div class="r-section-title">工作经历</div>' + (work || '<div class="r-summary">（待补充）</div>') + '</section>' +
      '<section class="r-section"><div class="r-section-title">项目经历</div>' + (projects || '<div class="r-summary">（待补充）</div>') + '</section>' +
      '<section class="r-section"><div class="r-section-title">技能工具</div>' + (skills ? '<div class="r-cap-grid">' + skills + '</div>' : '<div class="r-summary">（待补充）</div>') + '</section>' +
      '<section class="r-section"><div class="r-section-title">教育背景</div>' + edu + '</section>' +
      '</article>';
  };

  /* ---------- Toast / Dialog ---------- */
  UI.toast = function (message, tone) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast' + (tone ? ' toast-' + tone : '');
    el.textContent = message;
    root.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity .2s ease';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
    }, 2200);
  };

  UI.dialog = function (opts) {
    var root = document.getElementById('dialog');
    if (!root) return;
    var actions = (opts.actions || []).map(function (a) {
      return '<button class="btn ' + (a.primary ? 'btn-primary' : '') + '" data-dialog-action="' + esc(a.key) + '">' + esc(a.label) + '</button>';
    }).join('');
    root.innerHTML = '<div class="dialog" role="dialog" aria-modal="true">' +
      '<div class="dialog-title">' + esc(opts.title) + '</div>' +
      '<div class="dialog-body">' + (opts.bodyHtml || esc(opts.body || '')) + '</div>' +
      '<div class="dialog-actions">' + actions + '</div>' +
      '</div>';
    root.hidden = false;

    function close() {
      root.hidden = true;
      root.innerHTML = '';
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);

    root.onclick = function (e) {
      if (e.target === root) { close(); return; }
      var btn = e.target.closest('[data-dialog-action]');
      if (!btn) return;
      var key = btn.getAttribute('data-dialog-action');
      var action = (opts.actions || []).filter(function (a) { return a.key === key; })[0];
      close();
      if (action && action.onClick) action.onClick();
    };
  };

  UI.copy = function (text, label) {
    return U.copyText(text).then(function (ok) {
      UI.toast(ok ? (label || '已复制到剪贴板') : '复制失败，请手动选择文本复制', ok ? 'success' : 'error');
      return ok;
    });
  };
})(window);
