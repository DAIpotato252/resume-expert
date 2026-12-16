/** 极简 DOM 工具 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var D = RX.dom = {};

  D.qs = function (selector, root) { return (root || document).querySelector(selector); };
  D.qsa = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  /** 事件委托：on(root, 'click', '[data-action]', handler) */
  D.on = function (root, type, selector, handler) {
    root.addEventListener(type, function (e) {
      var target = e.target.closest ? e.target.closest(selector) : null;
      if (target && root.contains(target)) handler(e, target);
    });
  };

  D.onInput = function (root, selector, handler) {
    D.on(root, 'input', selector, handler);
  };
})(window);
