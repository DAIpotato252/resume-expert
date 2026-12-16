/**
 * Mock AI Provider —— 本地规则引擎实现。
 * 完整模拟一个「JD 定制简历优化 Agent」的分析过程：分阶段推进 + 可替换接口。
 *
 * 替换为真实大模型时，只需实现同样的三个方法：
 *   analyze(input, { onProgress }) -> analysis
 *   generateBullets(question, answer, input) -> { variants: [{style,text,note}] }
 *   optimize(input, { variant, generated, questions, answers }) -> { variant, items }
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var E = RX.engine;
  var U = RX.utils;

  var STAGE_DELAY = 260; // 模拟推理耗时，让流程可感知

  function delay(ms) { return U.sleep(ms); }

  var provider = {
    key: 'mock',
    name: '本地 Mock AI',

    /** 完整分析 */
    analyze: function (input, options) {
      var opts = options || {};
      var onProgress = opts.onProgress || function () {};
      var stages = E.STAGES;
      var chain = Promise.resolve();

      stages.forEach(function (stage, i) {
        chain = chain.then(function () {
          onProgress({ stage: stage, index: i, total: stages.length });
          return delay(STAGE_DELAY);
        });
      });

      return chain.then(function () {
        var analysis = E.analyze(input, function (stage, index, total) {
          onProgress({ stage: stage, index: index, total: total, done: true });
        });
        return analysis;
      });
    },

    /** 追问回答 → 简历 bullet */
    generateBullets: function (question, answer, input) {
      var ctx = E.buildContext(input);
      return delay(220).then(function () {
        return { variants: E.generateBullets(question, answer, ctx) };
      });
    },

    /** 重新生成优化对照表（切换视角 / 新增追问表达后调用） */
    optimize: function (input, options) {
      var ctx = E.buildContext(input);
      return delay(180).then(function () {
        return E.optimize(ctx, options);
      });
    }
  };

  RX.providers = RX.providers || {};
  RX.providers.mock = provider;
})(typeof window !== 'undefined' ? window : globalThis);
