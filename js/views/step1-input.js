/** Step 1 · 输入材料
 * 展示层级：必填项（目标岗位 / 目标 JD / 原始简历）置顶完整展示；
 * 选填项（行业 / 公司类型 / 求职阶段 / 希望突出的能力）收纳进「高级选项」折叠面板。
 * 字段、存储与「开始分析」逻辑保持不变。 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var esc = UI.esc;

  var COMPANY_TYPES = ['互联网大厂', 'AI 创业公司', 'ToB SaaS 厂商', '传统企业数字化部门', '外企', '其他'];
  var STAGES = ['在职看机会', '离职求职', '内部转岗', '应届 / 实习', '准备中'];

  /** 必填项定义（用于校验与提示） */
  var REQUIRED = [
    { field: 'targetRole', label: '目标岗位', message: '请填写目标岗位，例如：AI 产品经理' },
    { field: 'jd', label: '目标 JD', message: '请粘贴目标岗位的 JD' },
    { field: 'resume', label: '原始简历', message: '请粘贴你的原始简历' }
  ];
  var OPTIONAL_FIELDS = ['industry', 'companyType', 'stage', 'abilities'];

  function options(list, value) {
    return '<option value="">请选择</option>' + list.map(function (x) {
      return '<option value="' + esc(x) + '"' + (x === value ? ' selected' : '') + '>' + esc(x) + '</option>';
    }).join('');
  }

  function fillRate(input) {
    var fields = ['targetRole', 'industry', 'companyType', 'stage', 'abilities', 'jd', 'resume', 'extra'];
    var weights = { jd: 3, resume: 3, targetRole: 1, industry: 0.5, companyType: 0.5, stage: 0.5, abilities: 0.5, extra: 1 };
    var total = fields.reduce(function (a, f) { return a + weights[f]; }, 0);
    var got = fields.reduce(function (a, f) { return a + (input[f] && input[f].trim() ? weights[f] : 0); }, 0);
    return Math.round(got / total * 100);
  }

  function missingLabels(input) {
    return REQUIRED.filter(function (r) { return !(input[r.field] || '').trim(); })
      .map(function (r) { return r.label; });
  }

  function errorSlot(field) {
    return '<div class="field-error" data-error-for="' + field + '" hidden></div>';
  }

  function labelHtml(label, required, hint) {
    return '<span class="field-label">' + esc(label) + (required ? ' <span class="field-required">*</span>' : '') + '</span>' +
      (hint ? '<span class="field-hint">' + esc(hint) + '</span>' : '');
  }

  function textField(field, label, value, opts) {
    opts = opts || {};
    return '<label class="field">' + labelHtml(label, opts.required, opts.hint) +
      '<input class="input" data-field="' + field + '"' + (opts.required ? ' data-required="1"' : '') +
      ' value="' + esc(value) + '" placeholder="' + esc(opts.placeholder || '') + '">' +
      errorSlot(field) + '</label>';
  }

  function selectField(field, label, list, value) {
    return '<label class="field">' + labelHtml(label, false, '') +
      '<select class="select" data-field="' + field + '">' + options(list, value) + '</select>' +
      errorSlot(field) + '</label>';
  }

  function areaField(field, label, value, opts) {
    opts = opts || {};
    return '<label class="field">' + labelHtml(label, opts.required, opts.hint) +
      '<textarea class="textarea' + (opts.mono ? ' textarea-mono' : '') + '" data-field="' + field + '"' +
      (opts.required ? ' data-required="1"' : '') + ' rows="' + (opts.rows || 4) + '" placeholder="' + esc(opts.placeholder || '') + '">' +
      esc(value) + '</textarea>' + errorSlot(field) + '</label>';
  }

  RX.views[1] = {
    render: function (root, state) {
      var i = state.input;
      var rate = fillRate(i);
      var missing = missingLabels(i);
      var advancedOpen = !!(state.ui && state.ui.advancedOpen);
      var filledOptional = OPTIONAL_FIELDS.filter(function (f) { return (i[f] || '').trim(); }).length;

      /* 必填区：目标岗位 + JD / 简历并排 */
      var requiredBlock = '<div class="required-block">' +
        textField('targetRole', '目标岗位', i.targetRole, {
          required: true,
          hint: '决定分析口径与转型叙事方向',
          placeholder: '如：AI 产品经理'
        }) +
        '<div class="input-split">' +
        areaField('jd', '目标 JD', i.jd, {
          required: true, mono: true, rows: 16,
          hint: '粘贴岗位职责与任职要求，越完整分析越准确',
          placeholder: '岗位职责：\n1. ...\n任职要求：\n1. ...'
        }) +
        areaField('resume', '原始简历', i.resume, {
          required: true, mono: true, rows: 16,
          hint: '支持纯文本粘贴，建议保留「工作经历 / 项目经历」分段',
          placeholder: '个人信息\n工作经历\n项目经历\n技能工具\n教育背景'
        }) +
        '</div></div>';

      /* 选填区：折叠面板，默认收起 */
      var advanced = '<details class="advanced" id="advanced-panel"' + (advancedOpen ? ' open' : '') + '>' +
        '<summary class="advanced-summary">' +
        '<span class="advanced-title">高级选项</span>' +
        '<span class="advanced-meta">行业 · 公司类型 · 求职阶段 · 希望突出的能力（选填）</span>' +
        '<span class="advanced-count">已填 ' + filledOptional + ' / ' + OPTIONAL_FIELDS.length + '</span>' +
        '<svg class="advanced-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"></path></svg>' +
        '</summary>' +
        '<div class="advanced-body"><div class="form-grid">' +
        textField('industry', '行业', i.industry, { placeholder: '如：企业服务 / SaaS' }) +
        selectField('companyType', '公司类型', COMPANY_TYPES, i.companyType) +
        selectField('stage', '求职阶段', STAGES, i.stage) +
        textField('abilities', '希望突出的能力', i.abilities, { placeholder: '用顿号分隔，如：数据产品化、跨部门推动' }) +
        '</div></div></details>';

      var extra = '<label class="field">' +
        '<textarea class="textarea" data-field="extra" rows="4" placeholder="如：最近半年用 Coze 搭过一个内部制度问答机器人，有 30 多位同事在用">' + esc(i.extra) + '</textarea>' +
        '</label>';

      var foot = '<div class="form-foot">' +
        '<div class="fill-meter"><span>材料完整度</span>' + UI.progress(rate, UI.scoreTone(rate)) + '<span id="fill-rate">' + rate + '%</span></div>' +
        '<div class="row wrap">' +
        '<span class="form-ready' + (missing.length ? '' : ' is-ok') + '" id="form-ready">' +
        (missing.length ? '还需填写：' + esc(missing.join('、')) : '必填项已完整，可以开始分析') + '</span>' +
        '<button class="btn" data-action="clear-input">清空</button>' +
        '<button class="btn btn-primary btn-lg" data-action="analyze" id="btn-analyze">开始分析</button>' +
        '</div></div>';

      root.innerHTML = '<div class="workspace-inner">' +
        UI.pageHead(RX.steps[0], '<button class="btn btn-sm" data-action="load-sample">使用示例数据</button>') +
        UI.card({ title: '必填信息', sub: '目标岗位、目标 JD 与原始简历，分析的核心输入', body: requiredBlock }) +
        advanced +
        UI.card({ title: '补充信息', sub: '简历里没写但值得挖掘的内容：自学实践、工具试用、内部试点、转行动机等', body: extra }) +
        UI.card({ body: foot, tight: true }) +
        '</div>';
    },

    bind: function (root, state) {
      var D = RX.dom;

      D.qsa('[data-field]', root).forEach(function (el) {
        el.addEventListener('input', function () {
          var field = el.getAttribute('data-field');
          RX.store.update(function (s) { s.input[field] = el.value; }, { silent: true });

          var input = RX.store.get().input;
          var rate = fillRate(input);
          var rateEl = D.qs('#fill-rate', root);
          if (rateEl) rateEl.textContent = rate + '%';
          var bar = D.qs('.fill-meter .progress-bar', root);
          if (bar) bar.style.width = rate + '%';

          var missing = missingLabels(input);
          var readyEl = D.qs('#form-ready', root);
          if (readyEl) {
            readyEl.textContent = missing.length ? '还需填写：' + missing.join('、') : '必填项已完整，可以开始分析';
            readyEl.classList.toggle('is-ok', !missing.length);
          }

          /* 填写后即时清除该字段的错误态 */
          if (el.hasAttribute('data-required') && el.value.trim()) {
            el.classList.remove('is-invalid', 'shake');
            var err = D.qs('[data-error-for="' + field + '"]', root);
            if (err) { err.textContent = ''; err.hidden = true; }
          }
        });
      });

      var panel = D.qs('#advanced-panel', root);
      if (panel) {
        panel.addEventListener('toggle', function () {
          RX.store.update(function (s) { s.ui.advancedOpen = panel.open; }, { silent: true });
        });
      }

      D.on(root, 'click', '[data-action="clear-input"]', function () {
        RX.store.update(function (s) {
          s.input = { targetRole: '', industry: '', companyType: '', stage: '', abilities: '', jd: '', resume: '', extra: '' };
        });
        UI.toast('已清空输入');
      });
    },

    /** 必填校验：空值标红 + 简短提示 + 轻微抖动；返回是否全部通过 */
    validate: function (root) {
      var D = RX.dom;
      var scope = root || document;
      var input = RX.store.get().input;
      var firstInvalid = null;

      REQUIRED.forEach(function (r) {
        var el = D.qs('[data-field="' + r.field + '"]', scope);
        var err = D.qs('[data-error-for="' + r.field + '"]', scope);
        if (!el) return;
        var empty = !(input[r.field] || '').trim();

        el.classList.toggle('is-invalid', empty);
        if (err) {
          err.textContent = empty ? r.message : '';
          err.hidden = !empty;
        }
        if (empty) {
          el.classList.remove('shake');
          void el.offsetWidth; // 强制重排以便重新触发抖动动画
          el.classList.add('shake');
          if (!firstInvalid) firstInvalid = el;
        } else {
          el.classList.remove('shake');
        }
      });

      if (firstInvalid && firstInvalid.focus) {
        try { firstInvalid.focus(); } catch (e) { /* ignore */ }
      }
      return !firstInvalid;
    }
  };
})(window);
