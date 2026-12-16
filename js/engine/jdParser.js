/**
 * JD 解析：把自由文本 JD 结构化为
 * 职责 / 硬性要求 / 隐性要求 / 关键词 / 理想候选人 / 核心能力表。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  var DUTY_HEAD_RE = /^(负责|主导|参与|推动|协助|配合|搭建|设计|规划|制定|跟进|完成|管理|输出|落地|迭代|梳理|分析|研究|跟踪|沉淀|支持|协同|与)/;
  var DUTY_SIG_RE = /(负责|主导|参与|推动|协助|搭建|设计|规划|制定|跟进|落地|迭代|梳理|输出|管理|协同|合作)/;
  var HARD_SIG_RE = /(必须|要求|需具备|需要具备|至少|以上|学历|本科|硕士|大专|专业|精通|熟练|扎实|年以上|优先|必备|持有|证书|英语|CET|良好的|优秀的|较强的)/;
  var YEAR_RE = /(\d+)\s*(?:-|~|至|到)?\s*(\d+)?\s*年(?:以上|左右|以内)?/;
  var HEADER_RE = /^(岗位职责|工作职责|职责|工作内容|你将|任职要求|岗位要求|职位要求|任职资格|要求|加分项|优先条件|福利待遇|我们提供)/;

  function cleanLine(line) {
    return String(line || '')
      .replace(/^[\s\-•·*、]+/, '')
      .replace(/^\d+\s*[.、)\]]\s*/, '')
      .replace(/^[（(]\d+[)）]\s*/, '')
      .replace(/^\d+\s+/, '')
      .trim();
  }

  function splitLines(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map(cleanLine)
      .filter(function (l) { return l.length > 1; });
  }

  function isHeader(line) {
    return HEADER_RE.test(line) && line.length <= 14;
  }

  function requirementType(text) {
    if (/学历|本科|硕士|大专|专业/.test(text)) return '学历';
    if (YEAR_RE.test(text)) return '经验';
    if (/证书|英语|CET|持有/.test(text)) return '证书';
    if (/熟练|精通|扎实|掌握|熟悉/.test(text)) return '技能';
    return '综合';
  }

  function parse(input) {
    var text = (input && input.jd) || '';
    var lines = splitLines(text);
    var mode = null;
    var duties = [];
    var hards = [];

    lines.forEach(function (line) {
      if (isHeader(line)) {
        mode = /要求|资格|加分|优先/.test(line) ? 'hard' : 'duty';
        return;
      }
      if (line.length < 4) return;

      var yearMatch = line.match(YEAR_RE);
      var cls;
      if (DUTY_HEAD_RE.test(line)) cls = 'duty';
      else if (HARD_SIG_RE.test(line) || yearMatch) cls = 'hard';
      else if (mode === 'hard') cls = 'hard';
      else cls = 'duty';

      var item = {
        text: line,
        terms: K.findTerms(line),
        years: yearMatch ? yearMatch[0] : null
      };
      if (cls === 'duty') duties.push(item);
      else {
        item.type = requirementType(line);
        hards.push(item);
      }
    });

    duties = duties.slice(0, 10);
    hards = hards.slice(0, 10);

    /* 关键词 */
    var keywords = K.scanTerms(text)
      .map(function (k) {
        return { term: k.term, category: k.category, count: k.count, weight: k.count };
      })
      .sort(function (a, b) { return b.weight - a.weight || a.term.localeCompare(b.term); });

    var yearsRequired = 0;
    var ym = text.match(/(\d+)\s*年以上/);
    if (ym) yearsRequired = parseInt(ym[1], 10);

    /* 隐性要求 */
    var implicit = [];
    K.IMPLICIT_RULES.forEach(function (rule) {
      if (rule.re.test(text)) {
        implicit.push({ text: rule.text, basis: rule.basis });
      }
    });
    implicit = implicit.slice(0, 6);

    /* 核心能力表 */
    var termCount = {};
    keywords.forEach(function (k) { termCount[k.term] = k.count; });
    var caps = K.CAPABILITIES.map(function (cap) {
      var hits = cap.terms.filter(function (t) { return termCount[t]; });
      var score = hits.reduce(function (acc, t) { return acc + termCount[t]; }, 0);
      return { id: cap.id, name: cap.name, desc: cap.desc, hits: hits, score: score };
    }).filter(function (c) { return c.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });

    if (!caps.length) {
      caps = K.CAPABILITIES.slice(0, 4).map(function (cap) {
        return { id: cap.id, name: cap.name, desc: cap.desc, hits: [], score: 1 };
      });
    }
    var total = U.sum(caps.map(function (c) { return c.score; })) || 1;
    var capabilityTable = caps.map(function (c) {
      var weight = Math.round(c.score / total * 100);
      return {
        id: c.id,
        name: c.name,
        desc: c.desc,
        evidence: c.hits,
        weight: weight,
        importance: weight >= 25 ? '高' : (weight >= 12 ? '中' : '低')
      };
    });
    // 权重取整后补齐到 100
    var diff = 100 - U.sum(capabilityTable.map(function (c) { return c.weight; }));
    if (capabilityTable.length && diff !== 0) capabilityTable[0].weight += diff;

    /* 理想候选人画像 */
    var topTerms = keywords.slice(0, 8).map(function (k) { return k.term; });
    var topCaps = capabilityTable.slice(0, 3).map(function (c) { return c.name; });
    var yearsText = yearsRequired ? yearsRequired + ' 年以上' : '未明确年限（建议按 3 年左右准备）';
    var summary = '理想候选人应具备 ' + yearsText + '相关经验，在' +
      (topCaps.length ? topCaps.join('、') : '岗位核心能力') +
      '方面有可验证的落地成果' +
      (duties.length ? '，能够独立完成「' + U.shorten(duties[0].text, 24) + '」这类工作' : '') + '。';

    var ideal = {
      summary: summary,
      bullets: [
        { label: '硬性门槛', text: hards.length ? hards.slice(0, 3).map(function (h) { return U.shorten(h.text, 30); }).join('；') : 'JD 未明确硬性门槛' },
        { label: '关键词画像', text: topTerms.length ? topTerms.join('、') : '未识别到明确关键词' },
        { label: '隐性标准', text: implicit.length ? implicit.slice(0, 2).map(function (i) { return i.text; }).join('；') : '需在面试中进一步确认' },
        { label: '差异化来源', text: capabilityTable.length ? '在「' + capabilityTable[0].name + '」上给出可量化、可追问的证据，是拉开差距的关键' : '用量化结果与清晰职责边界拉开差距' }
      ]
    };

    return {
      duties: duties,
      hardRequirements: hards,
      implicitRequirements: implicit,
      keywords: keywords,
      yearsRequired: yearsRequired,
      idealCandidate: ideal,
      capabilityTable: capabilityTable
    };
  }

  RX.engine = RX.engine || {};
  RX.engine.parseJD = parse;
  RX.engine.jdUtils = { cleanLine: cleanLine, splitLines: splitLines, YEAR_RE: YEAR_RE, DUTY_SIG_RE: DUTY_SIG_RE };
})(typeof window !== 'undefined' ? window : globalThis);
