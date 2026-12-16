/** 通用工具函数（无 DOM 依赖，可在 Node 中直接测试） */
(function (global) {
  'use strict';
  var RX = global.RX;
  var U = RX.utils = {};

  U.escapeHtml = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  U.clamp = function (n, min, max) { return Math.max(min, Math.min(max, n)); };

  U.uniq = function (arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) {
      var k = typeof x === 'string' ? x : JSON.stringify(x);
      if (!seen[k]) { seen[k] = 1; out.push(x); }
    });
    return out;
  };

  U.sum = function (arr) { return arr.reduce(function (a, b) { return a + b; }, 0); };

  /** 字符串哈希，用于稳定地生成可复现的随机序列 */
  U.hash = function (str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  /** 基于种子的伪随机数发生器 */
  U.rng = function (seed) {
    var s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  };

  U.sleep = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  };

  U.shorten = function (str, max) {
    var s = String(str || '').trim();
    if (s.length <= max) return s;
    return s.slice(0, max - 1) + '…';
  };

  U.countChars = function (str) { return String(str || '').replace(/\s/g, '').length; };

  U.groupBy = function (arr, keyFn) {
    var map = {};
    arr.forEach(function (item) {
      var k = keyFn(item);
      if (!map[k]) map[k] = [];
      map[k].push(item);
    });
    return map;
  };

  /** 复制文本到剪贴板（带降级方案） */
  U.copyText = function (text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(text); });
    }
    return Promise.resolve(fallback(text));
  };

  function fallback(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
