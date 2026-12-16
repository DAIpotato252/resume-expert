/**
 * 最终简历组装：把优化后的条目、追问产出的新表达、补充信息
 * 组装成结构化简历（个人信息 / 求职意向 / 职业摘要 / 核心能力 /
 * 工作经历 / 项目经历 / 技能工具 / 教育背景）。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  function itemText(item, manualEdits) {
    if (manualEdits && manualEdits[item.id]) return manualEdits[item.id];
    return item.after;
  }

  function ownedCapabilities(text) {
    var found = K.scanTerms(text);
    var set = {};
    found.forEach(function (t) { set[t.term] = t.count; });
    return K.CAPABILITIES.map(function (cap) {
      var hits = cap.terms.filter(function (t) { return set[t]; });
      return { id: cap.id, name: cap.name, items: hits, score: hits.length };
    }).filter(function (c) { return c.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });
  }

  function groupSkills(text, rawSkillLines) {
    var groups = [
      { group: '产品与协作工具', categories: ['工具'] },
      { group: '数据与分析', categories: ['数据'] },
      { group: 'AI 相关', categories: ['AI技术'] },
      { group: '业务系统与领域', categories: ['业务系统'] }
    ];
    var found = K.scanTerms(text);
    groups.forEach(function (g) {
      g.items = found
        .filter(function (t) { return g.categories.indexOf(t.category) >= 0; })
        .map(function (t) { return t.term; });
    });
    var result = groups.filter(function (g) { return g.items.length; });

    // 原始技能行里有词典未覆盖的内容（如「SQL（基础）」）时保留
    var covered = {};
    result.forEach(function (g) { g.items.forEach(function (i) { covered[i] = true; }); });
    var leftovers = [];
    (rawSkillLines || []).forEach(function (line) {
      line.split(/[、,，/／\s]+/).forEach(function (piece) {
        var p = piece.trim();
        if (!p || p.length < 2 || /^（.*）$/.test(p)) return;
        var base = p.replace(/（.*）|\(.*\)/, '').trim();
        if (!base) return;
        var dup = Object.keys(covered).some(function (c) {
          var cl = c.toLowerCase();
          var bl = base.toLowerCase();
          return cl === bl || cl.indexOf(bl) >= 0 || bl.indexOf(cl) >= 0;
        });
        if (dup) return;
        covered[base] = true;
        leftovers.push(p);
      });
    });
    if (leftovers.length) {
      var toolGroup = result.filter(function (g) { return g.group === '产品与协作工具'; })[0];
      if (toolGroup) toolGroup.items = toolGroup.items.concat(leftovers);
      else result.push({ group: '其他技能', items: leftovers });
    }
    return result;
  }

  function cleanForSummary(text) {
    return String(text || '')
      .replace(K.WEAK_START_RE, '')
      .replace(/\[待补充：[^\]]*\]/g, '')
      .replace(/[，,。；;\s]+$/, '')
      .trim();
  }

  function buildSummary(ctx, combinedText, aiEvidence, items) {
    var res = ctx.resume;
    var input = ctx.input;
    var jd = ctx.jd;
    var years = res.years ? res.years + ' 年' : (jd.yearsRequired ? jd.yearsRequired + ' 年' : '多年');
    var caps = ownedCapabilities(combinedText).slice(0, 3).map(function (c) { return c.name; });

    var best = items.filter(function (i) { return K.hasMetric(i.after) && i.section === 'work'; })[0];
    var highlight = best ? U.shorten(cleanForSummary(best.before), 58) : '';

    var parts = [];
    parts.push(years + '产品相关经验，聚焦 ' + (caps.length ? caps.join('、') : 'B 端产品与数据分析') + '。');
    if (highlight) parts.push(highlight + '。');

    var targetIsAI = /AI|大模型|智能|AIGC|Agent/i.test((input.targetRole || '') + jd.keywords.slice(0, 5).map(function (k) { return k.term; }).join(''));
    if (targetIsAI) {
      if (aiEvidence) {
        parts.push('近期持续投入 AI 产品实践：' + U.shorten(aiEvidence, 44) + '。');
      } else {
        parts.push('正在系统补齐大模型产品能力（场景选型、提示词策略、效果评测），可将既有业务理解与数据能力迁移到 AI 场景。');
      }
    } else {
      parts.push('擅长把业务理解、数据分析与跨部门推动能力转化为可落地的产品方案。');
    }
    return parts.join('');
  }

  /**
   * options: { items, generated, questions, manualEdits }
   */
  function build(ctx, options) {
    var opts = options || {};
    var items = opts.items || [];
    var manualEdits = opts.manualEdits || {};
    var input = ctx.input;
    var res = ctx.resume;
    var jd = ctx.jd;

    var generatedItems = items.filter(function (i) { return i.source === 'question'; });

    /* 工作经历 */
    var work = res.work.map(function (entry, ei) {
      var bullets = items
        .filter(function (i) { return i.section === 'work' && i.entryIndex === ei; })
        .map(function (i) { return itemText(i, manualEdits); });
      return { company: entry.company || '公司名称', role: entry.role || '', period: entry.period || '', bullets: bullets };
    });

    /* 项目经历 */
    var projects = res.projects.map(function (entry, ei) {
      var bullets = items
        .filter(function (i) { return i.section === 'project' && i.entryIndex === ei; })
        .map(function (i) { return itemText(i, manualEdits); });
      return { name: entry.company || '项目名称', role: entry.role || '', period: entry.period || '', bullets: bullets };
    });

    /* 追问「追加到原经历之后」的新表达 */
    var bulletOwner = {};
    res.bullets.forEach(function (b) { bulletOwner[b.id] = b; });
    generatedItems.forEach(function (item) {
      var place = item.place || { type: 'newProject' };
      if (place.type !== 'append') return;
      var origin = bulletOwner[place.itemId];
      if (!origin) return;
      var target = origin.section === 'work' ? work[origin.entryIndex] : projects[origin.entryIndex];
      if (!target) return;
      var idx = target.bullets.length;
      var originIndex = items
        .filter(function (i) { return i.section === origin.section && i.entryIndex === origin.entryIndex; })
        .findIndex(function (i) { return i.id === place.itemId; });
      if (originIndex >= 0) idx = originIndex + 1;
      target.bullets.splice(idx, 0, itemText(item, manualEdits));
    });

    /* 补充信息 → 个人实践项目 */
    var extraItems = items.filter(function (i) { return i.section === 'extra'; });
    if (extraItems.length) {
      projects.push({
        name: '个人实践与能力补齐',
        role: '自主实践',
        period: '近期',
        bullets: extraItems.map(function (i) { return itemText(i, manualEdits); }),
        isExtra: true
      });
    }

    /* 追问「新建补充经历」 */
    var newProjectItems = generatedItems.filter(function (i) {
      return !i.place || i.place.type === 'newProject';
    });
    if (newProjectItems.length) {
      projects.push({
        name: '补充经历（经历追问）',
        role: '',
        period: '',
        bullets: newProjectItems.map(function (i) { return itemText(i, manualEdits); }),
        isExtra: true
      });
    }

    /* 文本汇总，用于能力 / 技能 / 摘要 */
    var answersText = Object.keys(opts.generated || {}).map(function (qid) {
      var g = opts.generated[qid];
      return g && g.variants ? g.variants.map(function (v) { return v.text; }).join(' ') : '';
    }).join(' ');
    var combinedText = [input.resume, input.extra, answersText].filter(Boolean).join('\n');

    var aiEvidence = '';
    var aiSource = (input.extra || '') + ' ' + answersText;
    K.scanTerms(aiSource).forEach(function (t) {
      if (t.category === 'AI技术' && !aiEvidence) aiEvidence = aiSource.trim();
    });
    if (aiEvidence) {
      aiEvidence = aiEvidence.split(/[。\n]/).filter(function (s) { return K.findTerms(s).some(function (t) { return K.termCategory(t) === 'AI技术'; }); })[0] || aiEvidence;
      aiEvidence = aiEvidence.replace(/^(最近半年|最近|近期|过去半年|过去一年|目前|现在)/, '').replace(/^在/, '').trim();
    }

    var caps = ownedCapabilities(combinedText).slice(0, 5).map(function (c) {
      return { name: c.name, items: c.items.slice(0, 6) };
    });

    var final = {
      personal: {
        name: res.contact.name || '（请填写姓名）',
        phone: res.contact.phone || '（请填写手机号）',
        email: res.contact.email || '（请填写邮箱）',
        city: res.contact.city || '',
        years: res.years || 0
      },
      intention: {
        role: input.targetRole || '目标岗位',
        industry: input.industry || '',
        companyType: input.companyType || '',
        stage: input.stage || '',
        abilities: input.abilities || ''
      },
      summary: buildSummary(ctx, combinedText, aiEvidence, items),
      coreCapabilities: caps,
      work: work.filter(function (w) { return w.bullets.length || w.company; }),
      projects: projects.filter(function (p) { return p.bullets.length; }),
      skills: groupSkills(combinedText, res.skills),
      education: res.education.length ? res.education : ['（请补充教育背景）']
    };

    return final;
  }

  RX.engine = RX.engine || {};
  RX.engine.buildFinalResume = build;
})(typeof window !== 'undefined' ? window : globalThis);
