/** 视图注册表：每个步骤提供 render(root, state) 与可选的 bind(root, state) */
(function (global) {
  'use strict';
  var RX = global.RX;
  RX.views = RX.views || {};

  /** 步骤完成状态（用于左侧导航） */
  RX.stepStatus = function (state, id) {
    var hasAnalysis = !!state.analysis;
    var filled = !!(state.input.jd && state.input.resume);
    switch (id) {
      case 1: return { done: filled, locked: false, label: filled ? '已填写' : '待填写' };
      case 2:
      case 3:
      case 4: return { done: hasAnalysis, locked: !hasAnalysis, label: hasAnalysis ? '已完成' : '待分析' };
      case 5: {
        var count = Object.keys(state.generated || {}).length;
        return { done: count > 0, locked: !hasAnalysis, label: count > 0 ? '已生成 ' + count : '待填写' };
      }
      case 6: return { done: !!(state.optimization && state.optimization.items.length), locked: !hasAnalysis, label: hasAnalysis ? '可查看' : '待分析' };
      case 7: return { done: !!state.interview, locked: !hasAnalysis, label: hasAnalysis ? '可查看' : '待分析' };
      case 8: return { done: !!state.finalResume, locked: !hasAnalysis, label: hasAnalysis ? '可导出' : '待分析' };
      default: return { done: false, locked: false, label: '' };
    }
  };
})(window);
