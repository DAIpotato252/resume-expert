/**
 * 真实大模型 Provider（占位实现，尚未接入 API Key）。
 *
 * 接入步骤：
 *   1. 在下方 CONFIG 填入你的网关地址、模型名与鉴权方式（建议走自己的后端代理，避免泄露 Key）；
 *   2. 补全 requestJSON()（fetch 调用）；
 *   3. 在 aiService.js 中 RX.aiService.setProvider('llm')，或在 UI 顶部切换引擎。
 *
 * 接口约定与 mockProvider 完全一致，视图层无需任何改动。
 */
(function (global) {
  'use strict';
  var RX = global.RX;

  var CONFIG = {
    enabled: false,                    // 改为 true 并配置 endpoint 后启用
    endpoint: '/api/resume-agent',     // 建议由后端代理转发到模型服务
    model: 'gpt-4o-mini',
    timeoutMs: 60000
  };

  /* ---------------- Prompt 构造（可直接复用） ---------------- */

  function baseContext(input) {
    return [
      '目标岗位：' + (input.targetRole || '未填写'),
      '行业：' + (input.industry || '未填写'),
      '公司类型：' + (input.companyType || '未填写'),
      '求职阶段：' + (input.stage || '未填写'),
      '希望突出的能力：' + (input.abilities || '未填写'),
      '',
      '【目标 JD】',
      input.jd || '',
      '',
      '【原始简历】',
      input.resume || '',
      '',
      '【补充信息】',
      input.extra || '（无）'
    ].join('\n');
  }

  var SCHEMA_HINT = [
    '请严格输出 JSON，不要包含 Markdown 代码块。结构如下：',
    '{',
    '  "jd": { "duties":[{"text":"","terms":[]}], "hardRequirements":[{"text":"","type":"","terms":[]}],',
    '         "implicitRequirements":[{"text":"","basis":""}], "keywords":[{"term":"","category":"","count":1}],',
    '         "yearsRequired": 0, "idealCandidate":{"summary":"","bullets":[{"label":"","text":""}]},',
    '         "capabilityTable":[{"id":"","name":"","desc":"","evidence":[],"weight":0,"importance":"高|中|低"}] },',
    '  "diagnosis": { "overall":0, "verdict":"", "dimensions":[{"key":"","name":"","desc":"","weight":0,"score":0}],',
    '                 "issues":[{"severity":"high|medium|low","title":"","evidence":"","dimension":""}],',
    '                 "suggestions":[{"title":"","why":"","where":"","impact":""}] },',
    '  "match": { "rows":[{"requirement":"","kind":"","terms":[],"evidence":[{"text":"","source":""}],',
    '              "strength":"强|中|弱|缺失","note":"","need":"是|否|建议量化","suggestion":""}] },',
    '  "questions": [{"id":"","tag":"","target":"","question":"","why":"","hints":[],"place":{"type":"newProject|append","itemId":""}}]',
    '}'
  ].join('\n');

  var prompts = {
    analyze: function (input) {
      return [
        '你是一名资深招聘专家与简历顾问，任务是基于目标岗位 JD 定制优化简历。',
        '要求：1) 只依据用户提供的信息，不虚构经历；2) 结论具体、可执行；3) 中文输出。',
        '',
        baseContext(input),
        '',
        SCHEMA_HINT
      ].join('\n');
    },
    bullets: function (question, answer, input) {
      return [
        '根据候选人对追问的回答，生成 2-3 条可直接写入简历的 bullet。',
        '要求：动词开头 + 方法 + 量化结果；不虚构未提及的数据；中文输出。',
        '',
        '追问：' + question.question,
        '回答：' + answer,
        '',
        '输出 JSON：{"variants":[{"style":"结果导向","text":"","note":""}]}'
      ].join('\n');
    },
    optimize: function (input, options) {
      return [
        '请对简历每条经历做改写，输出「修改前 - 修改后 - 修改理由 - 风险提示」。',
        '改写视角：' + (options && options.variant) || 'default',
        '要求：不虚构经历；量化缺失时使用 [待补充：xxx] 占位；风险提示要具体。',
        '',
        baseContext(input),
        '',
        '输出 JSON：{"variant":"","items":[{"id":"","section":"work|project|extra|generated","entryIndex":0,',
        '"entryLabel":"","before":"","after":"","reasons":[],"risks":[],"place":{"type":"newProject|append","itemId":""}}]}'
      ].join('\n');
    }
  };

  /* ---------------- 请求层（待补全） ---------------- */

  function requestJSON(prompt) {
    if (!CONFIG.enabled) {
      return Promise.reject(new Error('真实大模型尚未配置：请在 llmProvider.js 中启用并填写 endpoint'));
    }
    return global.fetch(CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: CONFIG.model, prompt: prompt })
    }).then(function (res) {
      if (!res.ok) throw new Error('模型服务返回错误：' + res.status);
      return res.json();
    });
  }

  function parseOrThrow(text) {
    try { return JSON.parse(text); } catch (e) { throw new Error('模型输出不是合法 JSON'); }
  }

  /* ---------------- Provider 实现 ---------------- */

  var provider = {
    key: 'llm',
    name: '真实大模型',

    analyze: function (input, options) {
      var onProgress = (options && options.onProgress) || function () {};
      onProgress({ stage: { key: 'jd', label: '调用大模型分析 JD 与简历' }, index: 0, total: 1 });
      return requestJSON(prompts.analyze(input)).then(function (data) {
        var parsed = typeof data === 'string' ? parseOrThrow(data) : data;
        return Object.assign({ meta: { engine: 'llm', createdAt: new Date().toISOString() } }, parsed);
      });
    },

    generateBullets: function (question, answer, input) {
      return requestJSON(prompts.bullets(question, answer, input)).then(function (data) {
        return typeof data === 'string' ? parseOrThrow(data) : data;
      });
    },

    optimize: function (input, options) {
      return requestJSON(prompts.optimize(input, options)).then(function (data) {
        return typeof data === 'string' ? parseOrThrow(data) : data;
      });
    }
  };

  RX.providers = RX.providers || {};
  RX.providers.llm = provider;
  RX.llmConfig = CONFIG;
  RX.llmPrompts = prompts;
})(typeof window !== 'undefined' ? window : globalThis);
