/**
 * 面试准备：10 个可能追问、需准备的证据、可能夸大的表达、建议补充的数据、自我介绍。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  var GENERIC_QUESTIONS = [
    {
      q: '需求排期冲突时，你怎么做取舍？',
      intent: '考察优先级判断与业务判断力',
      framework: '判断标准（价值 / 成本 / 风险）→ 取舍理由 → 沟通方式 → 事后复盘',
      evidence: '准备 1 个真实被砍需求或延期的案例'
    },
    {
      q: '你怎么衡量一个 AI 功能的业务价值？',
      intent: '考察商业化与结果归因能力',
      framework: '业务目标 → 指标拆解 → 实验设计 → 成本约束 → 上线后复盘',
      evidence: '准备 1 组你定义过的核心指标与口径'
    },
    {
      q: '讲一个你做失败或效果不及预期的项目。',
      intent: '考察复盘深度与诚实度',
      framework: '背景 → 判断失误点 → 当时的应对 → 之后的方法论沉淀',
      evidence: '准备 1 个有明确教训的项目，避免「假失败」'
    },
    {
      q: '你未来 1-2 年的职业规划是什么？',
      intent: '考察稳定性与目标清晰度',
      framework: '短期能力目标 → 与岗位的契合点 → 长期方向',
      evidence: '把规划与 JD 的能力模型对齐'
    }
  ];

  function buildSelfIntro(ctx, finalResume, extraEvidence) {
    var name = finalResume.personal.name || '候选人';
    var years = ctx.resume.years ? ctx.resume.years + ' 年' : '多年';
    var caps = finalResume.coreCapabilities.slice(0, 2).map(function (c) { return c.name; }).join('、') || 'B 端产品与数据分析';
    var best = finalResume.work.concat(finalResume.projects)
      .reduce(function (acc, e) { return acc.concat(e.bullets || []); }, [])
      .filter(function (b) { return K.hasMetric(b); })[0];
    var role = finalResume.intention.role || '目标岗位';
    var targetDirs = ctx.jd.capabilityTable.slice(0, 2).map(function (c) { return c.name; }).join('、') || role;

    var bridge = extraEvidence
      ? '最近半年我持续在 AI 产品方向做实践：' + U.shorten(extraEvidence, 44) + '。'
      : '最近半年我在系统补齐大模型产品能力，重点是场景选型、提示词策略与效果评测。';

    var short = [
      '面试官您好，我是' + name + '，' + years + '产品经验，主要负责 ' + caps + ' 相关产品工作。',
      best ? '过去最有代表性的一段是：' + U.shorten(best, 52) + '。' : '',
      bridge,
      '我希望能加入贵司的 ' + role + ' 岗位，把我在业务理解与数据上的积累，迁移到 ' + targetDirs + ' 方向。'
    ].filter(Boolean).join('');

    var long = [
      '面试官您好，我是' + name + '，' + years + '产品经验，目前主要负责 ' + caps + ' 相关产品工作。',
      best ? '在上一段工作中，我最有成就感的是：' + U.shorten(best, 72) + '。' : '',
      '这段经历让我习惯从业务问题出发，先定义清楚指标和口径，再推动研发和业务一起落地。',
      bridge,
      '我看贵司的 ' + role + ' 岗位强调 ' + targetDirs + '，这正是我接下来想深入的方向：既能发挥我在 B 端业务与数据上的积累，也能让我在 AI 产品上完成从 0 到 1 的完整闭环。',
      '以上就是我的基本情况。'
    ].filter(Boolean).join('');

    return { short: short, long: long };
  }

  function build(ctx, options) {
    var opts = options || {};
    var jd = ctx.jd;
    var res = ctx.resume;
    var match = ctx.match || RX.engine.match(ctx);
    var input = ctx.input;
    var finalResume = opts.finalResume || RX.engine.buildFinalResume(ctx, opts);
    var answers = opts.answers || {};
    var generated = opts.generated || {};

    /* ---------- 10 个可能追问 ---------- */
    var questions = [];
    var seen = {};
    function pushQ(item) {
      if (seen[item.q] || questions.length >= 10) return;
      seen[item.q] = true;
      questions.push(item);
    }

    var resumeTerms = K.scanTerms(input.resume || '').map(function (t) { return t.term; });
    var jdTop = jd.keywords.slice(0, 5).map(function (k) { return k.term; });
    var missingTop = jdTop.filter(function (t) { return resumeTerms.indexOf(t) < 0; });
    var prevDomain = K.CAPABILITIES.filter(function (cap) {
      return cap.id !== 'ai' && cap.terms.some(function (t) { return resumeTerms.indexOf(t) >= 0; });
    }).slice(0, 2).map(function (c) { return c.name; }).join('、') || 'B 端业务系统';

    if (missingTop.length) {
      pushQ({
        q: '你此前主要做 ' + prevDomain + '，为什么现在想转向 ' + (input.targetRole || '这个方向') + '？',
        intent: '判断转型动机真实性与长期投入意愿',
        framework: '过往积累 → 触发点 → 已做的准备 → 未来规划（每段 1-2 句）',
        evidence: '准备 1 个真实的触发事件 + 已完成的实践产出'
      });
    }

    match.gaps.slice(0, 3).forEach(function (gap) {
      var term = gap.terms[0] || U.shorten(gap.requirement, 12);
      pushQ({
        q: 'JD 要求「' + term + '」，你的简历里没有直接证据，能举一个相关经历吗？',
        intent: '验证能力缺口是否可迁移',
        framework: '承认边界 → 最接近的经历 → 迁移方法 → 补齐计划',
        evidence: '准备 1 个 STAR 案例或学习 / 实践产出'
      });
    });

    var unquantified = res.bullets.filter(function (b) { return !K.hasMetric(b.text); }).slice(0, 2);
    unquantified.forEach(function (b) {
      pushQ({
        q: '「' + U.shorten(b.text, 24) + '」的结果怎么衡量？口径是什么？你的角色是主导还是参与？',
        intent: '核实数据真实性与职责边界',
        framework: '指标定义 → 统计口径 → 前后对比 → 你的具体动作',
        evidence: '准备该指标的原始数据来源与计算方式'
      });
    });

    var hasAI = jd.keywords.some(function (k) { return k.category === 'AI技术'; });
    if (hasAI) {
      pushQ({
        q: '你怎么判断一个需求适不适合用大模型做？',
        intent: '考察场景选型与模型能力边界认知',
        framework: '任务确定性 → 容错要求 → 成本与时延 → 是否需要规则兜底',
        evidence: '准备 1 个你判断「不该用大模型」或「适合用」的例子'
      });
      pushQ({
        q: '如果模型输出不稳定（幻觉），你会怎么设计产品兜底方案？',
        intent: '考察工程落地与风险控制意识',
        framework: '评测集与指标 → 检索 / 规则约束 → 人工兜底 → 灰度与监控',
        evidence: '准备评测指标设计或 badcase 处理方式'
      });
    }

    pushQ({
      q: '讲一次你推动跨部门但对方不配合的经历，你是怎么处理的？',
      intent: '考察推动力与冲突处理方式',
      framework: '分歧点 → 你的沟通策略 → 折中方案 → 结果与复盘',
      evidence: '准备 1 个有明确分歧和结果的案例'
    });

    GENERIC_QUESTIONS.forEach(pushQ);

    /* ---------- 需准备的证据 ---------- */
    var evidence = match.rows
      .filter(function (r) { return r.strength === '强' || r.strength === '中'; })
      .slice(0, 6)
      .map(function (r) {
        return {
          title: U.shorten(r.requirement, 30),
          detail: '准备 1 个 STAR 案例：背景 / 你的决策 / 结果数据 / 复盘。优先讲「' + (r.terms[0] || '该能力') + '」相关的那条经历。'
        };
      });
    if (!evidence.length) {
      evidence.push({ title: '核心经历证据', detail: '当前简历缺少强证据，建议先完成「经历追问」，再为每条经历准备 STAR 案例。' });
    }

    /* ---------- 可能夸大的表达 ---------- */
    var exaggeration = [];
    res.bullets.forEach(function (b) {
      var words = K.EXAGGERATION_WORDS.filter(function (w) { return b.text.indexOf(w) >= 0; });
      var claimsOwnership = /主导|独立负责|从0到1|牵头/.test(b.text);
      if (words.length) {
        exaggeration.push({
          expr: U.shorten(b.text, 34),
          risk: '含高风险表述「' + words.join('、') + '」，追问时会要求给出可核验的数据或过程',
          fix: '替换为具体数字与范围，例如「覆盖 N 个仓库 / 提升 X% / 缩短 Y 天」'
        });
      } else if (claimsOwnership && !K.hasMetric(b.text)) {
        exaggeration.push({
          expr: U.shorten(b.text, 34),
          risk: '使用「主导 / 独立」但没有数据支撑，容易被认为夸大职责',
          fix: '补充你的关键决策与结果数据，或改为「负责 / 推进」并说明协作分工'
        });
      }
    });
    if (!exaggeration.length) {
      exaggeration.push({ expr: '未发现明显夸大表达', risk: '仍需准备每条经历的数据口径与决策过程', fix: '保持「动词 + 方法 + 量化结果」的结构' });
    }

    /* ---------- 建议补充的数据 ---------- */
    var dataToAdd = res.bullets
      .filter(function (b) { return !K.hasMetric(b.text); })
      .slice(0, 6)
      .map(function (b) {
        return { text: U.shorten(b.text, 30), metrics: K.metricHints(b.text) };
      });
    if (!dataToAdd.length) {
      dataToAdd.push({ text: '整体数据较完整', metrics: ['补充规模上限', '补充成本 / 时延数据', '补充上线后的长期效果'] });
    }

    /* ---------- 自我介绍 ---------- */
    var extraEvidence = '';
    var aiText = (input.extra || '') + ' ' + Object.keys(answers).map(function (k) { return answers[k]; }).join(' ');
    K.scanTerms(aiText).forEach(function (t) {
      if (t.category === 'AI技术' && !extraEvidence) extraEvidence = aiText.trim();
    });
    if (extraEvidence) {
      extraEvidence = extraEvidence.split(/[。\n]/).filter(function (s) {
        return K.findTerms(s).some(function (t) { return K.termCategory(t) === 'AI技术'; });
      })[0] || extraEvidence;
      extraEvidence = extraEvidence.replace(/^(最近半年|最近|近期|过去半年|过去一年|目前|现在)/, '').replace(/^在/, '').trim();
    }

    return {
      questions: questions,
      evidence: evidence,
      exaggeration: exaggeration.slice(0, 6),
      dataToAdd: dataToAdd,
      selfIntro: buildSelfIntro(ctx, finalResume, extraEvidence),
      generatedCount: Object.keys(generated).length
    };
  }

  RX.engine = RX.engine || {};
  RX.engine.buildInterview = build;
})(typeof window !== 'undefined' ? window : globalThis);
