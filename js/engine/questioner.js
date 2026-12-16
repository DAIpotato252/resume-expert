/**
 * 经历追问：针对匹配缺口、量化缺失与转型叙事生成 5-10 张追问卡片，
 * 并把用户的回答转写为可直接放进简历的 bullet。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  var TAG_GAP = '缺口补齐';
  var TAG_QUANT = '量化补全';
  var TAG_ROLE = '角色澄清';
  var TAG_STORY = '转型叙事';
  var TAG_LEARN = '能力补齐';
  var TAG_DEPTH = '成果深挖';

  function buildQuestions(ctx) {
    var jd = ctx.jd;
    var res = ctx.resume;
    var input = ctx.input;
    var match = ctx.match;
    var qs = [];
    var seen = {};

    function push(q) {
      var key = q.question;
      if (seen[key]) return;
      seen[key] = true;
      q.id = 'q' + (qs.length + 1);
      qs.push(q);
    }

    /* 1. 缺口补齐 */
    match.gaps.slice(0, 4).forEach(function (gap) {
      var term = gap.terms[0] || U.shorten(gap.requirement, 14);
      var lead = gap.strength === '缺失'
        ? '简历里没有直接证据'
        : '简历里只有间接表述，证据不足';
      push({
        tag: TAG_GAP,
        target: 'JD 要求：' + U.shorten(gap.requirement, 36),
        question: 'JD 强调「' + term + '」，但' + lead + '。你是否做过相关实践？内部试点、调研、自学项目、工具试用都算。',
        why: '这是当前匹配度的主要失分点，补上真实证据能显著提升简历说服力。',
        hints: ['当时的业务问题 / 场景是什么？', '你具体负责了哪一部分？', '用了什么方法或工具？', '结果如何（数据、反馈、使用人数）？'],
        place: { type: 'newProject' },
        placeLabel: '项目经历 · 补充经历'
      });
    });

    /* 2. 量化补全 */
    res.bullets.filter(function (b) { return !K.hasMetric(b.text); }).slice(0, 3).forEach(function (b) {
      push({
        tag: TAG_QUANT,
        target: '简历原文：' + U.shorten(b.text, 30),
        question: '「' + U.shorten(b.text, 28) + '」这个结果怎么衡量？涉及哪些规模数据？',
        why: '缺少量化是该经历无法被验证的直接原因，也是最容易补齐的一项。',
        hints: K.metricHints(b.text),
        place: { type: 'append', itemId: b.id },
        placeLabel: '追加到原经历之后'
      });
    });

    /* 3. 角色澄清 */
    push({
      tag: TAG_ROLE,
      target: '职责边界',
      question: '这些经历里，哪些是你独立主导的，哪些是协作完成的？',
      why: '面试官会重点核实职责边界；提前区分清楚，可以避免表达夸大被追问。',
      hints: ['主导的项目 / 模块', '你做的关键决策', '协作方与分工'],
      place: { type: 'newProject' },
      placeLabel: '项目经历 · 补充经历'
    });

    /* 4. 转型叙事 */
    var resumeTerms = K.scanTerms(input.resume || '').map(function (t) { return t.term; });
    var jdTop = jd.keywords.slice(0, 5).map(function (k) { return k.term; });
    var missingTop = jdTop.filter(function (t) { return resumeTerms.indexOf(t) < 0; });
    var prevDomain = K.CAPABILITIES.filter(function (cap) {
      return cap.id !== 'ai' && cap.terms.some(function (t) { return resumeTerms.indexOf(t) >= 0; });
    }).slice(0, 2).map(function (c) { return c.name; }).join(' / ') || '过往方向';

    if (missingTop.length) {
      push({
        tag: TAG_STORY,
        target: '目标岗位：' + (input.targetRole || '目标岗位'),
        question: '你此前主要做' + prevDomain + '，为什么现在想转向 ' + (input.targetRole || '这个方向') + '？',
        why: '转型动机是面试必问题，也是简历摘要的骨架。',
        hints: ['触发点（某次工作经历 / 观察）', '已经做的准备', '为什么这个岗位适合你', '未来 1-2 年的规划'],
        place: { type: 'newProject' },
        placeLabel: '项目经历 · 补充经历'
      });
    }

    /* 5. 能力补齐 */
    push({
      tag: TAG_LEARN,
      target: '学习与实践',
      question: '为了转向 ' + (input.targetRole || '目标岗位') + '，你最近半年做过哪些学习或动手实践？',
      why: '转型候选人需要用「已经在做」证明意愿与能力，而不是只表达兴趣。',
      hints: ['课程 / 书籍 / 社区', '自己搭的工具或 Demo', '在现有工作中的落地尝试', '产出（文档 / 机器人 / 报告）'],
      place: { type: 'newProject' },
      placeLabel: '项目经历 · 补充经历'
    });

    /* 6. 成果深挖（补足到 5 张以上） */
    var strongest = res.bullets.filter(function (b) { return K.hasMetric(b.text); }).slice(0, 2);
    strongest.forEach(function (b) {
      push({
        tag: TAG_DEPTH,
        target: '简历原文：' + U.shorten(b.text, 30),
        question: '「' + U.shorten(b.text, 26) + '」背后，你做的最关键的一个决策是什么？为什么这么选？',
        why: '有数据的经历会被追问决策过程，这决定了你被认为是执行者还是负责人。',
        hints: ['当时的备选方案', '取舍依据', '如果重来会怎么做'],
        place: { type: 'append', itemId: b.id },
        placeLabel: '追加到原经历之后'
      });
    });

    /* 兜底补齐 */
    var fallbacks = [
      {
        tag: TAG_DEPTH,
        target: '业务理解',
        question: '你怎么理解' + (input.industry || '这个行业') + '当前的核心痛点？AI 能在哪一环创造最大价值？',
        why: '考察业务判断力，也是你与 JD「场景定义」能力的直接对应。',
        hints: ['痛点排序', '现有解决方案的不足', 'AI 的可行切入点', '判断依据'],
        place: { type: 'newProject' },
        placeLabel: '项目经历 · 补充经历'
      },
      {
        tag: TAG_DEPTH,
        target: '协作与冲突',
        question: '讲一次你推动跨部门但对方不配合的经历，最后是怎么解决的？',
        why: 'JD 强调跨部门推动，需要有具体冲突场景支撑。',
        hints: ['分歧点', '你的沟通策略', '最终结果', '事后复盘'],
        place: { type: 'newProject' },
        placeLabel: '项目经历 · 补充经历'
      }
    ];
    fallbacks.forEach(function (f) { if (qs.length < 6) push(f); });

    return qs.slice(0, 10);
  }

  /* ---------------- 回答 → 简历 bullet ---------------- */

  function splitClauses(text) {
    return String(text || '')
      .split(/[，,。；;\n]+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length >= 2; });
  }

  var VERB_SCORE = [
    { re: /(搭建|设计|开发|主导|规划|重构|构建)/, score: 3 },
    { re: /(推动|梳理|优化|建立|输出|组织|调研|分析|制定|引入)/, score: 2 },
    { re: /(接入|完成|上线|落地|试点|支持|配置|培训|部署|验证|实现|整理|编写)/, score: 1 }
  ];
  var METHOD_RE = /^(通过|基于|使用|借助|引入|采用|利用|结合)/;
  var METHOD_HINT_RE = /(通过|使用|基于|借助|引入|采用|利用|结合|用\s*[A-Za-z\u4e00-\u9fa5])/;

  function verbScore(clause) {
    var best = 0;
    VERB_SCORE.forEach(function (v) { if (v.re.test(clause) && v.score > best) best = v.score; });
    return best;
  }

  function trimClause(clause) {
    var s = String(clause || '');
    var prev;
    do {
      prev = s;
      s = s.replace(/^(我|我们|本人|当时|最近|然后|并且|同时|另外|其实|大概|主要负责|主要|负责了|参与了|协助了|就|也|还)/, '');
    } while (s !== prev);
    return s.replace(/[，,。；;]+$/, '').trim();
  }

  function cleanBullet(text) {
    return String(text || '')
      .replace(/，+/g, '，')
      .replace(/，$/, '')
      .replace(/^，/, '')
      .trim();
  }

  /**
   * 生成 2-3 个可用 bullet 变体。
   * 做法：切分回答 → 识别「动作 / 方法 / 数据」子句 → 按简历句式重组。
   * 返回 [{ style, text, note }]
   */
  function generateBullets(question, answer, ctx) {
    var text = String(answer || '').trim();
    if (!text) return [];

    if (text.length < 12) {
      return [{
        style: '直接采用',
        text: cleanBullet(text),
        note: '回答偏短，建议补充「方法 + 结果数据」后再生成一次'
      }];
    }

    var clauses = splitClauses(text).map(trimClause).filter(function (c) { return c.length >= 2; });
    var dataClauses = clauses.filter(function (c) { return K.hasMetric(c) || /\d/.test(c); });
    var narrative = clauses.filter(function (c) { return dataClauses.indexOf(c) < 0; });

    /* 动作子句：动词强度最高的非数据子句 */
    var head = narrative.slice().sort(function (a, b) { return verbScore(b) - verbScore(a); })[0] || clauses[0];
    var method = narrative.filter(function (c) {
      return c !== head && (METHOD_RE.test(c) || METHOD_HINT_RE.test(c));
    })[0] || '';
    var context = narrative.filter(function (c) { return c !== head && c !== method; })[0] || '';

    /* 结果子句：优先带比率指标（%/倍），其次规模类数字 */
    var rateScore = function (c) { return /[%％倍]/.test(c) ? 2 : 1; };
    var metricClauses = dataClauses.filter(function (c) { return K.hasMetric(c); })
      .sort(function (a, b) { return rateScore(b) - rateScore(a); });
    var numericClauses = dataClauses.filter(function (c) { return !K.hasMetric(c); });
    var results = metricClauses.slice(0, 2);
    if (results.length < 2) results = results.concat(numericClauses.slice(0, 2 - results.length));
    results.sort(function (a, b) { return clauses.indexOf(a) - clauses.indexOf(b); });

    var role = /主导|独立|牵头|我负责/.test(text) ? '主导' : (/参与|协助|配合/.test(text) ? '参与' : '负责');
    var headOut = (K.ACTION_START_RE.test(head) || verbScore(head) > 0) ? head : role + head;

    var hasMetric = K.hasMetric(text);
    var variants = [];

    // 变体一：结果导向（动作 + 方法 + 结果）
    variants.push({
      style: '结果导向',
      text: cleanBullet([headOut, method].concat(results).filter(Boolean).join('，')),
      note: hasMetric ? '含量化结果，优先推荐' : '缺少量化数据，建议补充后重新生成'
    });

    // 变体二：方法导向（方法 + 动作 + 结果）
    if (method) {
      var methodHead = METHOD_RE.test(method) ? method : '通过' + method;
      var v2 = cleanBullet([methodHead, headOut].concat(results.slice(0, 1)).filter(Boolean).join('，'));
      if (v2 !== variants[0].text) {
        variants.push({ style: '方法导向', text: v2, note: '突出方法与工具，适合偏技术 / 偏落地的岗位' });
      }
    }

    // 变体三：精简版（动作 + 核心结果）
    var v3 = cleanBullet([headOut].concat(results.slice(0, 1)).filter(Boolean).join('，'));
    if (v3 !== variants[0].text && v3.length <= 60) {
      variants.push({ style: '精简版', text: v3, note: '一句话版本，适合经历较多的简历' });
    }

    if (context && variants.length < 3) {
      variants.push({
        style: '背景补充',
        text: cleanBullet([headOut, context].concat(results.slice(0, 1)).filter(Boolean).join('，')),
        note: '补充了业务背景，信息更完整'
      });
    }

    return variants.slice(0, 3);
  }

  RX.engine = RX.engine || {};
  RX.engine.buildQuestions = buildQuestions;
  RX.engine.generateBullets = generateBullets;
})(typeof window !== 'undefined' ? window : globalThis);
