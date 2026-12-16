/**
 * 分析引擎入口：把各解析器串成一条完整流水线。
 * 这里全部是纯函数（无 DOM、无网络），便于单元测试，也便于被真实 LLM Provider 复用。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;
  var E = RX.engine;

  var STAGES = [
    { key: 'jd', label: '解析目标岗位 JD' },
    { key: 'resume', label: '结构化解析原始简历' },
    { key: 'diagnosis', label: '计算匹配度与维度评分' },
    { key: 'match', label: '对齐 JD 要求与简历证据' },
    { key: 'questions', label: '生成经历追问卡片' },
    { key: 'optimize', label: '重构简历表达' },
    { key: 'interview', label: '生成面试准备材料' }
  ];

  /** 构建分析上下文（输入不变时可缓存复用） */
  function buildContext(input) {
    var ctx = { input: input };
    ctx.jd = E.parseJD(input);
    ctx.resume = E.parseResume(input);
    ctx.jdTermSet = {};
    ctx.jd.keywords.forEach(function (k) { ctx.jdTermSet[k.term] = k.count; });
    return ctx;
  }

  /** 完整上下文：包含诊断、匹配与追问（重建最终简历 / 面试准备时使用） */
  function buildFullContext(input) {
    var ctx = buildContext(input);
    ctx.diagnosis = E.diagnose(ctx);
    ctx.match = E.match(ctx);
    ctx.questions = E.buildQuestions(ctx);
    return ctx;
  }

  /**
   * 完整分析：返回 analysis（不含最终简历，简历随优化结果动态重算）
   * onStage(stage, index, total) 用于驱动 UI 进度。
   */
  function analyze(input, onStage) {
    var started = Date.now();
    var ctx = buildContext(input);
    var total = STAGES.length;
    function stage(key) {
      if (typeof onStage === 'function') {
        var idx = STAGES.map(function (s) { return s.key; }).indexOf(key);
        onStage(STAGES[idx], idx, total);
      }
    }

    stage('jd');
    stage('resume');
    ctx.diagnosis = E.diagnose(ctx);

    stage('diagnosis');
    ctx.match = E.match(ctx);

    stage('match');
    var questions = E.buildQuestions(ctx);

    stage('questions');
    var optimization = E.optimize(ctx, { variant: 'default', generated: {}, questions: questions, answers: {} });

    stage('optimize');
    var finalResume = E.buildFinalResume(ctx, {
      items: optimization.items,
      generated: {},
      questions: questions,
      manualEdits: {}
    });
    var interview = E.buildInterview(ctx, {
      items: optimization.items,
      generated: {},
      questions: questions,
      answers: {},
      finalResume: finalResume
    });
    stage('interview');

    return {
      meta: {
        createdAt: new Date().toISOString(),
        engine: 'mock',
        inputHash: U.hash(JSON.stringify(input)),
        durationMs: Date.now() - started
      },
      jd: ctx.jd,
      resume: {
        contact: ctx.resume.contact,
        work: ctx.resume.work,
        projects: ctx.resume.projects,
        bullets: ctx.resume.bullets,
        summary: ctx.resume.summary,
        skills: ctx.resume.skills,
        education: ctx.resume.education,
        years: ctx.resume.years,
        charCount: ctx.resume.charCount,
        presentSections: ctx.resume.presentSections
      },
      diagnosis: ctx.diagnosis,
      match: ctx.match,
      questions: questions
    };
  }

  E.STAGES = STAGES;
  E.buildContext = buildContext;
  E.buildFullContext = buildFullContext;
  E.analyze = analyze;
})(typeof window !== 'undefined' ? window : globalThis);
