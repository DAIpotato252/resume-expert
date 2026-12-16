/**
 * 应用控制器：把 store / aiService / engine / views 串起来。
 * 视图层不直接调用 AI，也不直接改状态，全部通过 RX.app。
 *
 * 体验层（只做视觉与交互增强，不改变业务逻辑与数据流）：
 *   - 首屏欢迎页 → 流程页的淡出/淡入上移过渡
 *   - 步骤切换的 250ms ease-out 过渡
 *   - 分析类步骤（JD 解析 / 简历诊断 / 匹配分析）首次进入时的骨架屏
 *   - 第 1 步必填校验（标红 + 提示 + 轻微抖动）
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;
  var U = RX.utils;
  var E = RX.engine;

  var appEl = document.getElementById('app');
  var workspace = document.getElementById('workspace');
  var welcomeEl = document.getElementById('welcome');
  var overlay = document.getElementById('overlay');
  var analyzing = false;

  /* ---------------- 体验层常量与状态 ---------------- */
  var MOTION_MS = 250;              // 与 CSS --motion 保持一致
  var SKELETON_MS = 420;            // 骨架屏展示时长
  var SKELETON_STEPS = [2, 3, 4];   // JD 解析 / 简历诊断 / 匹配分析

  var booted = false;
  var currentScreen = 'welcome';    // 'welcome' | 'flow'
  var screenPending = false;        // 屏幕切换过渡进行中
  var renderedStep = null;          // 当前已渲染的步骤
  var pendingTimer = null;
  var seq = 0;
  var skeletonSeen = {};
  var pendingValidate = false;
  var pendingAnalyze = false;

  /* ---------------- 派生结果重建 ---------------- */

  /** 根据当前优化条目 / 追问产出 / 手动修改，重建最终简历与面试准备 */
  function rebuildDerived(state) {
    var ctx = E.buildFullContext(state.input);
    var opts = {
      items: state.optimization.items,
      generated: state.generated,
      questions: state.analysis ? state.analysis.questions : [],
      answers: state.answers,
      manualEdits: state.manualEdits
    };
    state.finalResume = E.buildFinalResume(ctx, opts);
    state.interview = E.buildInterview(ctx, opts);
  }

  /* ---------------- 渲染 ---------------- */

  function cancelPending() {
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
  }

  function stepTitleOf(id) {
    var step = RX.steps.filter(function (s) { return s.id === id; })[0];
    return step ? step.title : '';
  }

  function runValidation() {
    var view = RX.views[1];
    if (!view || !view.validate) return true;
    return view.validate(workspace);
  }

  function desiredScreen() {
    var s = RX.store.get();
    return s.ui && s.ui.started ? 'flow' : 'welcome';
  }

  /** 立即渲染当前步骤内容（opts.enter=true 时带淡入上移动效） */
  function paint(state, opts) {
    var view = RX.views[state.step] || RX.views[1];
    workspace.innerHTML = '';
    view.render(workspace, state);
    if (view.bind) view.bind(workspace, state);
    renderedStep = state.step;

    /* 记录已查看过的步骤（静默写入，不触发重渲染） */
    if (!((state.ui && state.ui.visited) || {})[state.step]) {
      RX.store.update(function (s) {
        s.ui.visited = s.ui.visited || {};
        s.ui.visited[state.step] = true;
      }, { silent: true });
    }

    var inner = workspace.querySelector('.workspace-inner');
    if (inner && opts && opts.enter) inner.classList.add('view-enter');

    if (state.step !== 1) { pendingValidate = false; pendingAnalyze = false; return; }

    if (pendingValidate) {
      pendingValidate = false;
      var ok = runValidation();
      if (pendingAnalyze) {
        pendingAnalyze = false;
        if (ok) startAnalysis();
        else UI.toast('请先填写必填项', 'error');
      }
    }
  }

  /** 步骤切换：当前内容淡出下移 → 新内容淡入上移；分析类步骤首次进入先出骨架屏 */
  function renderWorkspace() {
    var state = RX.store.get();
    if (state.step === renderedStep) { paint(state); return; }

    cancelPending();
    var token = ++seq;
    var inner = workspace.querySelector('.workspace-inner');
    if (inner) inner.classList.add('view-leave');

    pendingTimer = setTimeout(function () {
      pendingTimer = null;
      if (token !== seq) return;
      var s = RX.store.get();
      var needSkeleton = SKELETON_STEPS.indexOf(s.step) >= 0 && !!s.analysis && !skeletonSeen[s.step];

      if (!needSkeleton) { paint(s, { enter: true }); return; }

      skeletonSeen[s.step] = true;
      workspace.innerHTML = UI.skeleton(stepTitleOf(s.step));
      renderedStep = s.step;
      var sk = workspace.querySelector('.workspace-inner');
      if (sk) sk.classList.add('view-enter');

      pendingTimer = setTimeout(function () {
        pendingTimer = null;
        if (token !== seq) return;
        paint(RX.store.get(), { enter: true });
      }, SKELETON_MS);
    }, MOTION_MS);
  }

  /** 欢迎页 ↔ 流程页切换 */
  function switchScreen(next, immediate) {
    currentScreen = next;
    cancelPending();
    var token = ++seq;

    if (immediate) {
      screenPending = false;
      appEl.classList.toggle('is-welcome', next === 'welcome');
      if (next === 'flow') paint(RX.store.get());
      else renderedStep = null;
      return;
    }

    screenPending = true;

    if (next === 'flow') {
      var wInner = welcomeEl.querySelector('.welcome-inner');
      if (wInner) wInner.classList.add('view-leave');
      pendingTimer = setTimeout(function () {
        pendingTimer = null;
        if (token !== seq) return;
        screenPending = false;
        if (wInner) wInner.classList.remove('view-leave');
        appEl.classList.remove('is-welcome');
        try { global.scrollTo(0, 0); } catch (e) { /* ignore */ }
        paint(RX.store.get(), { enter: true });
        if (desiredScreen() !== currentScreen) render();
      }, MOTION_MS);
    } else {
      var inner = workspace.querySelector('.workspace-inner');
      if (inner) inner.classList.add('view-leave');
      pendingTimer = setTimeout(function () {
        pendingTimer = null;
        if (token !== seq) return;
        screenPending = false;
        appEl.classList.add('is-welcome');
        renderedStep = null;
        var w = welcomeEl.querySelector('.welcome-inner');
        if (w) { w.classList.remove('view-leave'); w.classList.add('view-enter'); }
        try { global.scrollTo(0, 0); } catch (e) { /* ignore */ }
        if (desiredScreen() !== currentScreen) render();
      }, MOTION_MS);
    }
  }

  function render() {
    var nextScreen = desiredScreen();

    RX.shell.renderStepbar();
    RX.shell.renderTopbar();

    /* 屏幕切换过渡中：交给过渡结束后的回调按最新状态渲染 */
    if (screenPending) return;

    if (nextScreen !== currentScreen) {
      switchScreen(nextScreen, !booted);
      booted = true;
      return;
    }
    booted = true;
    if (nextScreen === 'flow') renderWorkspace();
  }

  /* ---------------- 分析流程弹层 ---------------- */

  function showOverlay() {
    overlay.hidden = false;
    document.getElementById('overlay-stages').innerHTML = E.STAGES.map(function (s) {
      return '<li class="stage-item" data-stage="' + s.key + '"><span class="stage-dot"></span><span>' + U.escapeHtml(s.label) + '</span></li>';
    }).join('');
    document.getElementById('overlay-sub').textContent = '准备中…';
  }

  function updateOverlay(progress) {
    var items = document.querySelectorAll('#overlay-stages .stage-item');
    Array.prototype.forEach.call(items, function (el, i) {
      el.classList.toggle('is-done', i < progress.index || (progress.done && i <= progress.index));
      el.classList.toggle('is-active', !progress.done && i === progress.index);
    });
    if (progress.stage) {
      document.getElementById('overlay-sub').textContent = progress.stage.label;
    }
  }

  function hideOverlay() { overlay.hidden = true; }

  /* ---------------- 分析主流程（业务逻辑不变） ---------------- */

  function startAnalysis() {
    if (analyzing) return;
    var input = RX.store.get().input;
    analyzing = true;
    showOverlay();

    RX.aiService.analyze(input, { onProgress: updateOverlay })
      .then(function (analysis) {
        return RX.aiService.optimize(input, {
          variant: 'default',
          generated: {},
          questions: analysis.questions,
          answers: {}
        }).then(function (optimization) {
          skeletonSeen = {};
          RX.store.update(function (s) {
            s.analysis = analysis;
            s.answers = {};
            s.generated = {};
            s.manualEdits = {};
            s.optimization = optimization;
            rebuildDerived(s);
            s.step = 2;
          });
          UI.toast('分析完成，匹配度 ' + analysis.diagnosis.overall + ' 分', 'success');
        });
      })
      .catch(function (err) {
        console.error(err);
        UI.toast('分析失败：' + (err && err.message ? err.message : err), 'error');
      })
      .then(function () {
        analyzing = false;
        hideOverlay();
      });
  }

  /* ---------------- App API ---------------- */

  var app = RX.app = {
    /** 欢迎页「开始优化」：进入原有第 1 步流程 */
    start: function () {
      RX.store.update(function (s) { s.ui.started = true; });
    },

    goto: function (step) {
      var state = RX.store.get();
      var st = RX.stepStatus(state, step);
      if (st.locked) {
        if (state.step === 1 && renderedStep === 1) runValidation();
        UI.toast('请先在「输入材料」点击「开始分析」');
        return;
      }
      RX.store.set({ step: step });
      try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* ignore */ }
    },

    loadSample: function () {
      RX.store.set({ input: Object.assign({}, RX.sampleData), step: 1 });
      UI.toast('已载入示例数据，点击「开始分析」继续', 'success');
    },

    reset: function () {
      UI.dialog({
        title: '重置全部内容',
        body: '将清空输入、分析结果、追问回答与优化记录，并回到欢迎页，此操作不可撤销。',
        actions: [
          { key: 'cancel', label: '取消' },
          { key: 'ok', label: '确认重置', primary: true, onClick: function () {
            RX.store.reset();
            UI.toast('已重置');
          } }
        ]
      });
    },

    analyze: function () {
      var state = RX.store.get();

      /* 不在第 1 步（或第 1 步尚未渲染完成）时：先回到第 1 步，渲染后自动校验并继续 */
      if (state.step !== 1 || renderedStep !== 1) {
        pendingValidate = true;
        pendingAnalyze = true;
        if (state.step !== 1) RX.store.set({ step: 1 });
        else render();
        return;
      }

      if (!runValidation()) {
        UI.toast('请先填写必填项', 'error');
        return;
      }
      startAnalysis();
    },

    /** 追问回答 → 简历 bullet */
    generateBullets: function (qid) {
      var state = RX.store.get();
      var question = (state.analysis.questions || []).filter(function (q) { return q.id === qid; })[0];
      var answer = (state.answers[qid] || '').trim();
      if (!question) return;
      if (!answer) {
        UI.toast('请先填写回答，再生成简历表达', 'error');
        return;
      }
      RX.aiService.generateBullets(question, answer, state.input).then(function (res) {
        var variants = res.variants || [];
        if (!variants.length) { UI.toast('未能生成表达，请补充回答细节', 'error'); return; }
        var s = RX.store.get();
        var generated = Object.assign({}, s.generated);
        generated[qid] = { variants: variants, selected: 0 };
        return app.reoptimize(generated, '已生成简历表达，并加入最终简历');
      }).catch(function (err) {
        console.error(err);
        UI.toast('生成失败：' + (err && err.message ? err.message : err), 'error');
      });
    },

    generateAllBullets: function () {
      var state = RX.store.get();
      var questions = (state.analysis && state.analysis.questions) || [];
      var pending = questions.filter(function (q) { return (state.answers[q.id] || '').trim(); });
      if (!pending.length) {
        UI.toast('还没有填写任何回答', 'error');
        return;
      }
      var generated = Object.assign({}, state.generated);
      var chain = Promise.resolve();
      pending.forEach(function (q) {
        chain = chain.then(function () {
          return RX.aiService.generateBullets(q, state.answers[q.id], state.input).then(function (res) {
            if (res.variants && res.variants.length) generated[q.id] = { variants: res.variants, selected: 0 };
          });
        });
      });
      chain.then(function () {
        return app.reoptimize(generated, '已为 ' + pending.length + ' 个问题生成简历表达');
      }).catch(function (err) {
        console.error(err);
        UI.toast('生成失败：' + (err && err.message ? err.message : err), 'error');
      });
    },

    /** 选择使用哪条生成表达 */
    selectVariant: function (qid, index) {
      RX.store.update(function (s) {
        var g = s.generated[qid];
        if (!g) return;
        g.selected = index;
        var item = s.optimization.items.filter(function (i) { return i.id === 'g-' + qid; })[0];
        if (item) {
          item.after = g.variants[index].text;
          item.risks = [g.variants[index].note || '请核对数据真实性'];
        }
        rebuildDerived(s);
      });
    },

    /** 切换改写视角 */
    setVariant: function (variant) {
      var state = RX.store.get();
      if (state.optimization.variant === variant) return;
      var hadManual = Object.keys(state.manualEdits).length > 0;
      RX.aiService.optimize(state.input, {
        variant: variant,
        generated: state.generated,
        questions: state.analysis.questions,
        answers: state.answers
      }).then(function (optimization) {
        RX.store.update(function (s) {
          s.optimization = optimization;
          s.manualEdits = {};
          rebuildDerived(s);
        });
        UI.toast(hadManual ? '已切换视角，手动修改已重置' : '已切换改写视角', 'success');
      });
    },

    /** 重新生成优化条目（追问产出变化后调用） */
    reoptimize: function (generated, toastMessage) {
      var s = RX.store.get();
      return RX.aiService.optimize(s.input, {
        variant: s.optimization.variant,
        generated: generated,
        questions: s.analysis.questions,
        answers: s.answers
      }).then(function (optimization) {
        RX.store.update(function (st) {
          st.generated = generated;
          st.optimization = optimization;
          rebuildDerived(st);
        });
        if (toastMessage) UI.toast(toastMessage, 'success');
      });
    },

    /** 手动修改「修改后」文本（静默更新，不重渲染以保持输入焦点） */
    manualEdit: function (itemId, text) {
      RX.store.update(function (s) {
        s.manualEdits[itemId] = text;
        rebuildDerived(s);
      }, { silent: true });
    }
  };

  /* ---------------- 全局动作 ---------------- */

  var GLOBAL_ACTIONS = {
    'start': function () { app.start(); },
    'load-sample': function () { app.loadSample(); },
    'reset': function () { app.reset(); },
    'analyze': function () { app.analyze(); },
    'goto': function (el) { app.goto(parseInt(el.getAttribute('data-step'), 10)); },
    'copy-resume-md': function () {
      UI.copy(RX.exporters.resumeMarkdown(RX.store.get().finalResume), '最终简历（Markdown）已复制');
    },
    'copy-resume-text': function () {
      UI.copy(RX.exporters.resumeText(RX.store.get().finalResume), '最终简历（纯文本）已复制');
    },
    'copy-interview': function () {
      UI.copy(RX.exporters.interviewMarkdown(RX.store.get().interview), '面试准备材料已复制');
    },
    'copy-report': function () {
      UI.copy(RX.exporters.reportMarkdown(RX.store.get()), '完整分析报告已复制');
    },
    'copy-intro': function () {
      var s = RX.store.get();
      var iv = s.interview;
      if (!iv) return;
      UI.copy(s.ui.introTab === '90s' ? iv.selfIntro.long : iv.selfIntro.short, '自我介绍已复制');
    },
    'print-resume': function () { global.print(); },
    'export-dialog': function () {
      UI.dialog({
        title: '导出 Word 文档',
        bodyHtml: '<div>文件导出功能为占位实现，当前版本提供以下替代方案：</div>' +
          '<ul style="margin-top:8px;padding-left:18px;list-style:disc">' +
          '<li>使用「复制 Markdown」粘贴到 Notion / 飞书 / 语雀后导出</li>' +
          '<li>使用「打印 / 另存 PDF」通过浏览器导出 PDF</li>' +
          '<li>接入后端后，可在此处生成 .docx 文件</li></ul>',
        actions: [
          { key: 'copy', label: '复制 Markdown', onClick: function () { GLOBAL_ACTIONS['copy-resume-md'](); } },
          { key: 'ok', label: '知道了', primary: true }
        ]
      });
    }
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (GLOBAL_ACTIONS[action]) {
      e.preventDefault();
      GLOBAL_ACTIONS[action](el);
    }
  });

  /* ---------------- 启动 ---------------- */

  RX.store.subscribe(function () { render(); });

  // URL 参数 ?provider=llm 可切换引擎（需先完成 llmProvider 配置）
  try {
    var params = new URLSearchParams(global.location.search);
    var provider = params.get('provider');
    if (provider && RX.providers[provider]) RX.aiService.setProvider(provider);
  } catch (e) { /* ignore */ }

  render();
})(window);
