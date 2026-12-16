/**
 * 全局状态仓库：单一数据源 + 订阅 + localStorage 持久化。
 * 视图层只读 state，所有写操作通过 RX.store.set / update。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var STORAGE_KEY = 'resume-expert:state:v1';

  function emptyInput() {
    return {
      targetRole: '',
      industry: '',
      companyType: '',
      stage: '',
      abilities: '',
      jd: '',
      resume: '',
      extra: ''
    };
  }

  function initialState() {
    return {
      step: 1,
      input: emptyInput(),
      analysis: null,          // { meta, jd, resume, diagnosis, match, questions }
      answers: {},             // questionId -> 用户回答文本
      generated: {},           // questionId -> { variants:[{text,note}], selected:0 }
      optimization: { variant: 'default', items: [] },
      manualEdits: {},         // itemId -> 用户手动修改后的文本
      finalResume: null,
      interview: null,
      // ui.started=false 时展示首屏欢迎页；advancedOpen 控制「高级选项」折叠面板；
      // visited 记录已查看过的步骤，用于步骤条的「已完成」显示
      ui: { resumeTab: 'compare', introTab: '60s', started: false, advancedOpen: false, visited: {} }
    };
  }

  var state = initialState();
  var listeners = [];

  function persist() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // 超出配额时只保留输入，避免刷新丢失用户材料
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify({ step: state.step, input: state.input }));
      } catch (e2) { /* ignore */ }
    }
  }

  function notify(patch) {
    listeners.forEach(function (fn) {
      try { fn(state, patch); } catch (e) { console.error('[store] listener error', e); }
    });
  }

  RX.store = {
    get: function () { return state; },

    /** set({step:2})；opts.silent=true 时不触发重渲染（用于表单输入） */
    set: function (patch, opts) {
      Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });
      persist();
      if (!(opts && opts.silent)) notify(patch);
    },

    /** 直接修改 state 引用（适合深层更新） */
    update: function (mutator, opts) {
      mutator(state);
      persist();
      if (!(opts && opts.silent)) notify({});
    },

    subscribe: function (fn) {
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
    },

    reset: function () {
      state = initialState();
      persist();
      notify({});
    }
  };

  // 启动时恢复上次会话
  try {
    var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      var base = initialState();
      state = Object.assign(base, saved);
      state.input = Object.assign(emptyInput(), saved.input || {});
      state.ui = Object.assign(base.ui, saved.ui || {});
      state.optimization = Object.assign(base.optimization, saved.optimization || {});
    }
  } catch (e) {
    console.warn('[store] 恢复本地状态失败，使用默认状态', e);
  }
})(typeof window !== 'undefined' ? window : globalThis);
