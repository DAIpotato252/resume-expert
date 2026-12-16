/**
 * 简历优化：生成「修改前 - 修改后 - 修改理由 - 风险提示」对照项。
 * 支持视角切换：默认 / 更简洁 / 降低夸张 / 更偏 AI 产品 / 更偏 ToB SaaS。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  var VARIANTS = [
    { key: 'default', label: '默认', desc: '在忠于原文的前提下补齐动词、量化占位与 JD 术语对齐' },
    { key: 'concise', label: '更简洁', desc: '压缩到一句话，保留动作与结果，适合经历较多的简历' },
    { key: 'conservative', label: '降低夸张', desc: '弱化主导类措辞与形容词，降低面试被追问的风险' },
    { key: 'ai', label: '更偏 AI 产品', desc: '强化数据资产、语料、知识库与评测等 AI 落地叙事' },
    { key: 'tob', label: '更偏 ToB SaaS', desc: '强化可复制方案、多客户交付与续约增购视角' }
  ];

  var RESULT_LEAD_RE = /^(上线后|上线以来|目前|现在|最终|结果|由此|通过上述|项目上线)/;
  var TIME_LEAD_RE = /^(最近半年|最近|近期|过去半年|过去一年|过去|目前|现在|今年)/;
  var INTENTION_RE = /^(希望|想要|计划|打算|期望|目标|未来|下一步)|下一份工作|求职/;
  var MAX_CLAUSE_REUSE = 2; // 同一条追加表达最多用于 2 条经历，避免通篇重复

  function stripEnd(text) {
    return String(text || '').replace(/[。.；;，,\s]+$/, '');
  }

  /** 把「补充信息」拆成可优化的实践条目（过滤求职意向类句子） */
  function extraBullets(input) {
    var extra = String((input && input.extra) || '').trim();
    if (!extra) return [];
    return extra
      .split(/[。\n；;]+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length >= 12 && !INTENTION_RE.test(s); })
      .map(function (s, i) {
        return {
          id: 'e-' + i,
          text: s,
          section: 'extra',
          entryIndex: 0,
          entryLabel: '补充信息',
          terms: K.findTerms(s)
        };
      });
  }

  /** 选择句首动作动词，避免与原文已有动词重复 */
  function leadVerb(text) {
    if (RESULT_LEAD_RE.test(text)) return '';
    if (/^(与|和|跟|会同)/.test(text)) return '协同推进';
    if (/^(在|对|从|为|向)/.test(text)) return '负责';
    var verb = K.pickVerb(text);
    var core = verb.replace(/^(主导|协同)/, '');
    if (core && text.indexOf(core) >= 0) return /主导|牵头|独立/.test(text) ? '主导' : '负责';
    return verb;
  }

  function applyClauses(base, clauses, reasons, risks, used, max) {
    var out = base;
    var count = 0;
    clauses.forEach(function (c) {
      if (count >= max) return;
      if (out.indexOf(c.clause) >= 0) return;
      var key = c.clause;
      used[key] = used[key] || 0;
      if (used[key] >= MAX_CLAUSE_REUSE) return;
      used[key] += 1;
      out = stripEnd(out) + '，' + c.clause;
      reasons.push(c.reason);
      risks.push(c.risk);
      count += 1;
    });
    return out;
  }

  function shortenText(text, max) {
    var parts = String(text).split('，');
    var metricIdx = -1;
    parts.forEach(function (p, i) { if (K.hasMetric(p)) metricIdx = i; });
    var kept = [];
    var len = 0;
    for (var i = 0; i < parts.length; i++) {
      if (len + parts[i].length > max && i !== metricIdx && kept.length > 0) continue;
      kept.push(parts[i]);
      len += parts[i].length;
    }
    if (metricIdx >= 0 && kept.indexOf(parts[metricIdx]) < 0) kept.push(parts[metricIdx]);
    return kept.join('，');
  }

  function soften(text, risks) {
    var out = text;
    var changed = [];
    K.SOFTEN_MAP.forEach(function (pair) {
      if (out.indexOf(pair[0]) >= 0) {
        out = out.split(pair[0]).join(pair[1]);
        changed.push(pair[0] + '→' + pair[1]);
      }
    });
    if (changed.length) risks.push('已弱化措辞：' + changed.join('、') + '，请确认与实际职责一致');
    return out;
  }

  /**
   * 重写单条 bullet。
   * bullet: {id, text, terms, section}
   * ctx: { jd, jdTermSet }
   * variant: 'default' | 'concise' | 'conservative' | 'ai' | 'tob'
   * used: 记录追加表达已使用次数，避免重复
   */
  function rewriteBullet(bullet, ctx, variant, used) {
    var before = bullet.text;
    var reasons = [];
    var risks = [];
    var after = stripEnd(before);
    var isExtra = bullet.section === 'extra';

    if (isExtra) {
      /* 补充信息：整理成「自主实践」条目，不强行加动词 */
      after = after.replace(TIME_LEAD_RE, '').replace(/^在/, '');
      if (!K.ACTION_START_RE.test(after)) after = '自主实践：' + after;
      reasons.push('来自补充信息，整理为可写入简历的实践条目');
      if (!K.hasMetric(after)) risks.push('缺少量化结果，建议补充使用人数、文档数量或准确率等数据');
    } else {
      /* 1. 去掉弱开头 + 补动作动词 */
      var weak = after.match(K.WEAK_START_RE);
      if (weak) {
        after = after.slice(weak[0].length);
        reasons.push('去掉弱开头「' + weak[0] + '」，让职责更直接');
      }
      if (!K.ACTION_START_RE.test(after)) {
        var verb = leadVerb(after);
        if (verb) {
          after = verb + after;
          reasons.push('补充动作动词「' + verb + '」，突出你的角色');
        } else {
          reasons.push('该句是结果描述，建议与上一条动作合并成「动作 + 结果」');
        }
      }

      /* 2. 量化占位 */
      if (!K.hasMetric(after)) {
        var hints = K.metricHints(before);
        after = after + '，实现 [待补充：' + hints[0] + ']';
        reasons.push('补上结果指标位置，让经历可被验证');
        risks.push('含占位符，请填入真实数据后删除方括号');
      }
    }

    /* 3. JD 术语对齐（纯结果描述句不做对齐，避免语义错位） */
    var bulletTerms = bullet.terms || [];
    var alignClauses = [];
    if (!RESULT_LEAD_RE.test(after)) {
      K.ALIGN_RULES.forEach(function (rule) {
        if (!rule.from.test(before)) return;
        var jdHit = rule.need.some(function (t) { return ctx.jdTermSet[t]; });
        if (!jdHit) return;
        if (bulletTerms.some(function (t) { return rule.need.indexOf(t) >= 0; })) return;
        alignClauses.push({ clause: rule.clause, reason: rule.reason, risk: rule.risk });
      });
    }
    after = applyClauses(after, alignClauses, reasons, risks, used, 1);

    /* 4. 视角变体 */
    if (variant === 'ai') {
      var aiClauses = [];
      K.AI_FOCUS_RULES.forEach(function (rule) {
        if (rule.from.test(before)) aiClauses.push({ clause: rule.clause, reason: '强化 AI 产品叙事', risk: rule.risk });
      });
      after = applyClauses(after, aiClauses, reasons, risks, used, 1);
      if (!aiClauses.length) risks.push('该经历与 AI 的关联较弱，未做 AI 化改写，避免生硬包装');
    } else if (variant === 'tob') {
      var tobClauses = [];
      K.TOB_FOCUS_RULES.forEach(function (rule) {
        if (rule.from.test(before)) tobClauses.push({ clause: rule.clause, reason: '强化 ToB SaaS 叙事', risk: rule.risk });
      });
      after = applyClauses(after, tobClauses, reasons, risks, used, 1);
      if (!tobClauses.length) risks.push('该经历与 B 端客户价值关联较弱，未做 ToB 化改写');
    } else if (variant === 'conservative') {
      after = soften(after, risks);
      if (/主导|牵头|独立/.test(before) && !K.hasMetric(before)) {
        risks.push('原文使用「主导 / 独立」但无数据支撑，已弱化措辞，建议补充证据');
      }
    } else if (variant === 'concise') {
      after = shortenText(after, 44);
      reasons.push('压缩为单句，保留动作与结果');
    }

    /* 5. 夸大用词提示 */
    K.EXAGGERATION_WORDS.forEach(function (w) {
      if (before.indexOf(w) >= 0) risks.push('原文含「' + w + '」，属于高风险表述，面试易被追问，建议替换为具体数据');
    });
    if (!reasons.length) reasons.push('原文表达已较完整，仅做措辞规范化');
    if (!risks.length) risks.push('无明显风险');

    return {
      id: bullet.id,
      section: bullet.section,
      entryIndex: bullet.entryIndex,
      entryLabel: bullet.entryLabel,
      source: isExtra ? 'extra' : 'resume',
      before: before,
      after: after,
      reasons: reasons,
      risks: U.uniq(risks)
    };
  }

  /**
   * 生成完整优化清单。
   * options: { variant, generated: {qid: {variants, selected}}, questions, answers }
   */
  function optimize(ctx, options) {
    var opts = options || {};
    var variant = opts.variant || 'default';
    var items = [];
    var used = {};

    var all = ctx.resume.bullets.concat(extraBullets(ctx.input));
    all.forEach(function (b) {
      items.push(rewriteBullet(b, ctx, variant, used));
    });

    // 追问生成的新表达
    var generated = opts.generated || {};
    var questions = opts.questions || [];
    Object.keys(generated).forEach(function (qid) {
      var g = generated[qid];
      if (!g || !g.variants || !g.variants.length) return;
      var picked = g.variants[g.selected || 0] || g.variants[0];
      var q = questions.filter(function (x) { return x.id === qid; })[0];
      items.push({
        id: 'g-' + qid,
        section: 'generated',
        entryIndex: 0,
        entryLabel: q ? q.placeLabel : '补充经历',
        source: 'question',
        questionId: qid,
        before: q ? '（追问回答）' + U.shorten((opts.answers && opts.answers[qid]) || '', 40) : '',
        after: picked.text,
        reasons: ['来自经历追问：' + (q ? q.tag : '补充')],
        risks: [picked.note || '请核对数据真实性'],
        place: q ? q.place : { type: 'newProject' }
      });
    });

    return { variant: variant, items: items };
  }

  RX.engine = RX.engine || {};
  RX.engine.optimize = optimize;
  RX.engine.OPTIMIZE_VARIANTS = VARIANTS;
  RX.engine.extraBullets = extraBullets;
})(typeof window !== 'undefined' ? window : globalThis);
