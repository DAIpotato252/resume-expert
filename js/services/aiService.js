/**
 * AI 服务层：视图层唯一允许调用的 AI 入口。
 * 默认使用本地 Mock；切换 Provider 即可替换为真实大模型，视图层零改动。
 */
(function (global) {
  'use strict';
  var RX = global.RX;

  var currentKey = 'mock';

  function getProvider() {
    var p = RX.providers[currentKey];
    if (!p) throw new Error('未找到 AI Provider：' + currentKey);
    return p;
  }

  RX.aiService = {
    /** 切换引擎：RX.aiService.setProvider('llm') */
    setProvider: function (key) {
      if (!RX.providers[key]) throw new Error('未注册的 Provider：' + key);
      currentKey = key;
      return getProvider().name;
    },

    getProviderName: function () { return getProvider().name; },
    getProviderKey: function () { return currentKey; },
    listProviders: function () {
      return Object.keys(RX.providers).map(function (k) {
        return { key: k, name: RX.providers[k].name };
      });
    },

    /** 完整分析 */
    analyze: function (input, options) {
      return getProvider().analyze(input, options || {});
    },

    /** 追问回答 → 简历 bullet */
    generateBullets: function (question, answer, input) {
      return getProvider().generateBullets(question, answer, input);
    },

    /** 重新生成优化对照表 */
    optimize: function (input, options) {
      return getProvider().optimize(input, options || {});
    }
  };
})(window);
