/**
 * 匹配分析：逐条对齐「JD 要求 - 简历证据 - 证据强度 - 是否补充 - 优化建议」。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  var STOP_TOKENS = ['的', '和', '与', '及', '等', '有', '具备', '熟练', '掌握', '熟悉', '能够', '优先', '以上', '经验', '能力', '负责', '相关'];

  /** 从要求文本中提取可用于模糊匹配的词元 */
  function tokensOf(text) {
    var raw = String(text || '')
      .replace(/[（()）\[\]【】、,，。；;：:！!？?\/\-—]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    var out = [];
    raw.forEach(function (tk) {
      if (/^[A-Za-z0-9+#.]+$/.test(tk)) {
        if (tk.length >= 2) out.push(tk);
        return;
      }
      // 中文按 2-3 字滑窗提取关键词元
      for (var i = 0; i + 2 <= tk.length; i++) {
        var piece = tk.slice(i, i + 2);
        if (STOP_TOKENS.indexOf(piece) < 0) out.push(piece);
      }
    });
    return U.uniq(out).slice(0, 14);
  }

  /* 术语 → 所属能力，用于「同能力域」的间接证据判断 */
  var TERM_TO_CAPS = {};
  K.CAPABILITIES.forEach(function (cap) {
    cap.terms.forEach(function (t) {
      if (!TERM_TO_CAPS[t]) TERM_TO_CAPS[t] = [];
      TERM_TO_CAPS[t].push(cap.id);
    });
  });

  function buildRows(ctx) {
    var jd = ctx.jd;
    var res = ctx.resume;
    var rows = [];
    var usedTerms = {};

    function addRow(reqText, kind, terms) {
      var tokens = tokensOf(reqText);
      var exact = [];
      var fuzzy = [];
      var other = [];
      var capHit = [];

      res.bullets.forEach(function (b) {
        if (terms.some(function (t) { return b.terms.indexOf(t) >= 0; })) { exact.push(b); return; }
        if (tokens.some(function (tk) { return b.text.indexOf(tk) >= 0; })) fuzzy.push(b);
      });

      (res.otherLines || []).forEach(function (line) {
        var hit = terms.some(function (t) { return line.terms.indexOf(t) >= 0; }) ||
          tokens.some(function (tk) { return line.text.indexOf(tk) >= 0; });
        if (hit) other.push({ text: line.text, source: line.source, id: null });
      });

      var capIds = {};
      terms.forEach(function (t) {
        (TERM_TO_CAPS[t] || []).forEach(function (id) { capIds[id] = true; });
      });
      res.bullets.forEach(function (b) {
        if (exact.indexOf(b) >= 0 || fuzzy.indexOf(b) >= 0) return;
        var sameCap = b.terms.some(function (t) {
          return (TERM_TO_CAPS[t] || []).some(function (id) { return capIds[id]; });
        });
        if (sameCap) capHit.push(b);
      });

      var direct = exact.concat(fuzzy);
      var evidence = direct.concat(other).concat(capHit).slice(0, 3);
      var quantified = evidence.some(function (b) { return K.hasMetric(b.text); });
      var strength, note, need, suggestion;

      var yearReq = reqText.match(/(\d+)\s*年以上/);
      var isEduReq = /学历|本科|硕士|大专|证书/.test(reqText);

      if (yearReq && res.years && res.years >= parseInt(yearReq[1], 10)) {
        strength = '中';
        note = '年限可核验：约 ' + res.years + ' 年';
        need = '否';
        suggestion = '年限已满足：确保起止时间清晰，并在摘要中标注从业年限。';
      } else if (!evidence.length) {
        strength = '缺失';
        note = '简历中未找到相关表述';
        need = '是';
        suggestion = '优先在「经历追问」中挖掘可迁移经验；若确无相关经历，准备一份学习 / 实践产出（如小工具、调研报告）作为替代证据。';
      } else if (exact.length >= 2 && quantified) {
        strength = '强';
        note = exact.length + ' 条直接证据，含量化';
        need = '否';
        suggestion = '证据充分：保留并在摘要与核心能力中前置，面试准备 1 个 STAR 案例。';
      } else if (exact.length >= 1 && quantified) {
        strength = '中';
        note = '1 条直接证据，含量化';
        need = '建议量化';
        suggestion = '证据可用但不够突出：补充规模数据（覆盖范围 / 前后对比），并把该经历在简历中前置。';
      } else if (exact.length >= 1) {
        strength = '弱';
        note = '有相关表述，但无量化结果';
        need = '是';
        suggestion = '补充你的角色（主导 / 参与）、方法与量化结果，否则会被判断为「做过但不深」。';
      } else if (other.length && isEduReq) {
        strength = '中';
        note = '在' + other[0].source + '中可核验';
        need = '否';
        suggestion = '硬性门槛已满足：保持该部分信息完整、表述规范即可。';
      } else if (other.length) {
        strength = '弱';
        note = '仅在' + other[0].source + '中提及';
        need = '是';
        suggestion = '该要求目前只出现在非经历部分：补一条可验证的经历证据，说明你实际做过什么、结果如何。';
      } else {
        strength = '弱';
        note = '仅有同能力域的间接证据';
        need = '是';
        suggestion = '现有经历属于同一能力域但表述不直接：补充一段更贴近该要求的实践，或明确说明方法论如何迁移。';
      }

      rows.push({
        requirement: reqText,
        kind: kind,
        terms: terms,
        evidence: evidence.map(function (b) {
          return { text: b.text, source: b.source, id: b.id };
        }),
        strength: strength,
        note: note,
        need: need,
        suggestion: suggestion
      });
    }

    jd.hardRequirements.forEach(function (h) {
      h.terms.forEach(function (t) { usedTerms[t] = true; });
      addRow(h.text, '硬性要求', h.terms);
    });

    jd.duties.slice(0, 3).forEach(function (d) {
      var fresh = d.terms.filter(function (t) { return !usedTerms[t]; });
      if (!fresh.length) return;
      fresh.forEach(function (t) { usedTerms[t] = true; });
      addRow(d.text, '核心职责', fresh);
    });

    jd.keywords.slice(0, 14).forEach(function (k) {
      if (usedTerms[k.term]) return;
      usedTerms[k.term] = true;
      addRow('关键词：' + k.term, '关键词', [k.term]);
    });

    return rows.slice(0, 16);
  }

  function match(ctx) {
    var rows = buildRows(ctx);
    var counts = { '强': 0, '中': 0, '弱': 0, '缺失': 0 };
    rows.forEach(function (r) { counts[r.strength] += 1; });

    var total = rows.length || 1;
    var weighted = (counts['强'] * 1 + counts['中'] * 0.7 + counts['弱'] * 0.35) / total;
    var gaps = rows.filter(function (r) { return r.strength === '缺失' || r.strength === '弱'; });

    return {
      rows: rows,
      counts: counts,
      coverage: Math.round(weighted * 100),
      gaps: gaps.map(function (r) {
        return { requirement: r.requirement, terms: r.terms, strength: r.strength };
      })
    };
  }

  RX.engine = RX.engine || {};
  RX.engine.match = match;
  RX.engine.matchUtils = { tokensOf: tokensOf };
})(typeof window !== 'undefined' ? window : globalThis);
