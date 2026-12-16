/**
 * 简历诊断：0-100 匹配度评分、六个维度评分、主要问题、优先修改建议。
 * 评分逻辑完全透明、可解释，后续也可作为真实大模型输出的校验参考。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  var DIMENSIONS = [
    { key: 'match', name: '岗位匹配度', weight: 0.32, desc: 'JD 高权重关键词在简历中的覆盖情况' },
    { key: 'relevance', name: '经历相关度', weight: 0.20, desc: '有多少条经历真正命中 JD 要求' },
    { key: 'quant', name: '结果量化', weight: 0.18, desc: '经历是否用数据证明结果' },
    { key: 'expression', name: '表达专业度', weight: 0.14, desc: '动词开头、弱表达与夸大用词控制' },
    { key: 'structure', name: '结构完整度', weight: 0.10, desc: '摘要 / 工作 / 项目 / 技能 / 教育是否齐全' },
    { key: 'highlight', name: '差异化亮点', weight: 0.06, desc: '是否有面向目标岗位的独特叙事' }
  ];

  function scoreTone(score) { return score >= 80 ? 'good' : (score >= 60 ? 'mid' : 'low'); }

  function diagnose(ctx) {
    var jd = ctx.jd;
    var res = ctx.resume;
    var resumeText = ctx.input.resume || '';

    var resumeTerms = {};
    K.scanTerms(resumeText).forEach(function (t) { resumeTerms[t.term] = t.count; });

    /* 1. 岗位匹配度：加权关键词覆盖率 */
    var totalWeight = U.sum(jd.keywords.map(function (k) { return k.weight; })) || 1;
    var hitWeight = U.sum(jd.keywords.filter(function (k) { return resumeTerms[k.term]; }).map(function (k) { return k.weight; }));
    var coverage = hitWeight / totalWeight;
    var missingTop = jd.keywords.filter(function (k) { return !resumeTerms[k.term]; }).slice(0, 8);
    var matchedTop = jd.keywords.filter(function (k) { return resumeTerms[k.term]; }).slice(0, 10);
    var matchScore = U.clamp(Math.round(coverage * 118), 0, 100);

    /* 2. 经历相关度：命中 JD 关键词的 bullet 占比 */
    var jdTermSet = ctx.jdTermSet;
    var bullets = res.bullets;
    var relevant = bullets.filter(function (b) {
      return b.terms.some(function (t) { return jdTermSet[t]; });
    });
    var relevanceScore = bullets.length ? U.clamp(Math.round(relevant.length / bullets.length * 115), 0, 100) : 0;

    /* 3. 结果量化 */
    var quantified = bullets.filter(function (b) { return K.hasMetric(b.text); });
    var quantScore = bullets.length ? U.clamp(Math.round(quantified.length / bullets.length * 135), 0, 100) : 0;

    /* 4. 表达专业度 */
    var actionStart = bullets.filter(function (b) { return K.ACTION_START_RE.test(b.text); }).length;
    var weakCount = bullets.filter(function (b) { return K.WEAK_WORDS_RE.test(b.text); }).length;
    var exaggerated = bullets.filter(function (b) {
      return K.EXAGGERATION_WORDS.some(function (w) { return b.text.indexOf(w) >= 0; });
    });
    var actionRatio = bullets.length ? actionStart / bullets.length : 0;
    var weakRatio = bullets.length ? weakCount / bullets.length : 0;
    var expressionScore = U.clamp(Math.round(actionRatio * 62 + (1 - Math.min(1, weakRatio * 2)) * 38 - exaggerated.length * 4), 0, 100);

    /* 5. 结构完整度 */
    var requiredSections = ['summary', 'work', 'project', 'skills', 'education'];
    var presentCount = requiredSections.filter(function (k) { return res.presentSections.indexOf(k) >= 0; }).length;
    var structureScore = Math.round(presentCount / requiredSections.length * 100);
    if (res.years >= 1 && res.charCount > 350) structureScore = Math.min(100, structureScore + 8);
    if (res.charCount > 2200) structureScore = Math.max(40, structureScore - 10);

    /* 6. 差异化亮点 */
    var aiTermsInResume = K.scanTerms(resumeText).filter(function (t) { return t.category === 'AI技术'; });
    var ownership = bullets.filter(function (b) { return /主导|独立|从0到1|从零|牵头|负责/.test(b.text); }).length;
    var highlightScore = 30;
    highlightScore += Math.min(30, aiTermsInResume.length * 10);
    highlightScore += Math.min(20, ownership * 5);
    highlightScore += Math.min(20, quantified.length * 4);
    highlightScore = U.clamp(highlightScore, 0, 100);

    var scores = {
      match: matchScore,
      relevance: relevanceScore,
      quant: quantScore,
      expression: expressionScore,
      structure: structureScore,
      highlight: highlightScore
    };

    var overall = Math.round(U.sum(DIMENSIONS.map(function (d) { return scores[d.key] * d.weight; })));

    // 硬性门槛未满足时给出上限提示
    var gate = null;
    if (jd.yearsRequired && res.years && res.years < jd.yearsRequired) {
      gate = { type: '经验门槛', text: 'JD 要求 ' + jd.yearsRequired + ' 年以上，简历可核验年限约 ' + res.years + ' 年' };
    }

    /* 主要问题 */
    var issues = [];

    var topCapsMissing = jd.capabilityTable.filter(function (c) {
      return c.importance === '高' && !c.evidence.some(function (t) { return resumeTerms[t]; });
    });
    if (missingTop.length) {
      issues.push({
        severity: 'high',
        title: 'JD 高权重关键词在简历中缺少证据',
        evidence: '缺失：' + missingTop.slice(0, 6).map(function (k) { return k.term; }).join('、'),
        dimension: '岗位匹配度'
      });
    }
    if (topCapsMissing.length) {
      issues.push({
        severity: 'high',
        title: '核心能力「' + topCapsMissing[0].name + '」没有可验证经历',
        evidence: '该能力在 JD 权重 ' + topCapsMissing[0].weight + '%，但简历未出现：' + topCapsMissing[0].evidence.slice(0, 5).join('、'),
        dimension: '岗位匹配度'
      });
    }
    var unquantified = bullets.filter(function (b) { return !K.hasMetric(b.text); });
    if (unquantified.length) {
      issues.push({
        severity: unquantified.length >= Math.max(3, bullets.length / 2) ? 'high' : 'medium',
        title: unquantified.length + ' 条经历缺少量化结果',
        evidence: '例：' + U.shorten(unquantified[0].text, 34),
        dimension: '结果量化'
      });
    }
    if (!res.summary) {
      issues.push({ severity: 'medium', title: '缺少职业摘要，HR 无法在 10 秒内定位你的定位', evidence: '建议补充 3-4 行、面向目标岗位的摘要', dimension: '结构完整度' });
    } else if (aiTermsInResume.length === 0 && jd.capabilityTable[0] && jd.capabilityTable[0].id === 'ai') {
      issues.push({
        severity: 'high',
        title: '摘要没有建立向目标岗位的转型叙事',
        evidence: '当前摘要：' + U.shorten(res.summary, 40),
        dimension: '差异化亮点'
      });
    }
    if (weakCount) {
      issues.push({
        severity: 'medium',
        title: weakCount + ' 条经历使用弱表达或被动语态',
        evidence: '如「参与 / 协助 / 做过 / 有所提升」等，削弱了你的贡献度',
        dimension: '表达专业度'
      });
    }
    if (exaggerated.length) {
      issues.push({
        severity: 'medium',
        title: '存在可能被面试官追问的夸大表达',
        evidence: exaggerated.slice(0, 2).map(function (b) { return U.shorten(b.text, 26); }).join('；'),
        dimension: '表达专业度'
      });
    }
    if (res.charCount && res.charCount < 500) {
      issues.push({ severity: 'medium', title: '简历信息量偏少（' + res.charCount + ' 字）', evidence: '建议补充项目背景、你的决策与结果数据', dimension: '结构完整度' });
    }
    if (gate) {
      issues.push({ severity: 'medium', title: gate.text, evidence: '建议标注可核验的起止时间，并在摘要中说明职责边界', dimension: '岗位匹配度' });
    }

    var order = { high: 0, medium: 1, low: 2 };
    issues.sort(function (a, b) { return order[a.severity] - order[b.severity]; });

    /* 优先修改建议 */
    var suggestions = [];
    if (missingTop.length) {
      suggestions.push({
        title: '补齐 JD 高权重关键词对应的经历证据',
        why: '关键词缺失是匹配度失分的最大来源，' + missingTop.slice(0, 3).map(function (k) { return k.term; }).join('、') + ' 属于初筛必看项',
        where: '核心能力 / 项目经历',
        impact: '匹配度 +8~15'
      });
    }
    if (unquantified.length) {
      suggestions.push({
        title: '为 ' + unquantified.length + ' 条经历补充量化结果',
        why: '没有数据的经历无法被验证，面试官会默认贡献度低',
        where: '工作经历 / 项目经历',
        impact: '量化维度 +15~25'
      });
    }
    suggestions.push({
      title: '重写职业摘要，指向目标岗位',
      why: '摘要决定 HR 是否继续读下去，也是转型叙事的主战场',
      where: '职业摘要',
      impact: '差异化 +10'
    });
    if (weakCount || exaggerated.length) {
      suggestions.push({
        title: '统一动词开头的表达，并替换夸大用词',
        why: '动词开头能明确职责边界，夸大用词会在追问中失分',
        where: '全部经历 bullet',
        impact: '表达专业度 +8~12'
      });
    }
    suggestions.push({
      title: '把与 JD 强相关的经历前置',
      why: '阅读顺序影响判断，把命中 JD 的经历放在第一条',
      where: '工作经历排序',
      impact: '相关性 +5'
    });

    var verdict = overall >= 80 ? '基础较好，重点是补齐证据与量化'
      : (overall >= 60 ? '方向可行，但需要重构表达与补齐缺口'
        : '与目标岗位差距较大，建议先补经历证据再谈润色');

    return {
      overall: overall,
      tone: scoreTone(overall),
      verdict: verdict,
      gate: gate,
      dimensions: DIMENSIONS.map(function (d) {
        return { key: d.key, name: d.name, desc: d.desc, weight: d.weight, score: scores[d.key] };
      }),
      coverage: Math.round(coverage * 100),
      matchedKeywords: matchedTop,
      missingKeywords: missingTop,
      issues: issues.slice(0, 8),
      suggestions: suggestions.slice(0, 5),
      stats: {
        bulletCount: bullets.length,
        relevantCount: relevant.length,
        quantifiedCount: quantified.length,
        weakCount: weakCount,
        exaggeratedCount: exaggerated.length,
        presentSections: res.presentSections
      }
    };
  }

  RX.engine = RX.engine || {};
  RX.engine.diagnose = diagnose;
  RX.engine.scoreTone = scoreTone;
})(typeof window !== 'undefined' ? window : globalThis);
