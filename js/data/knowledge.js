/**
 * 领域知识库：术语词典、能力模型、隐性要求规则、表达对齐规则。
 * Mock 引擎的分析质量主要来自这里；接入真实大模型后，这套知识库可作为
 * Prompt 的补充上下文或后处理校验规则继续复用。
 */
(function (global) {
  'use strict';
  var RX = global.RX;

  /* ---------------- 术语词典 ---------------- */
  // t: 标准术语；a: 同义词/别名；c: 分类
  var TERMS = [
    // AI 技术
    { t: '大模型', a: ['LLM', '大语言模型', 'GPT', '生成式AI', '生成式 AI', '生成式'], c: 'AI技术' },
    { t: 'AIGC', a: ['AI生成', 'AI 生成', '生成式内容'], c: 'AI技术' },
    { t: 'Agent', a: ['智能体', 'AI Agent', 'AI智能体', '多智能体'], c: 'AI技术' },
    { t: 'RAG', a: ['检索增强', '向量检索', '向量数据库'], c: 'AI技术' },
    { t: '提示词', a: ['Prompt', '提示工程', '提示词工程'], c: 'AI技术' },
    { t: '微调', a: ['Fine-tune', 'SFT', 'LoRA', '模型训练'], c: 'AI技术' },
    { t: '知识库', a: ['企业知识库', '知识库问答', '语料'], c: 'AI技术' },
    { t: '模型评测', a: ['评测集', '评测标准', '效果评估', 'badcase', 'Bad Case', '准确率评测'], c: 'AI技术' },
    { t: '多模态', a: ['图像生成', '语音识别', '语音合成', '视觉理解'], c: 'AI技术' },
    { t: '幻觉', a: ['模型幻觉', '可解释性'], c: 'AI技术' },
    { t: 'Copilot', a: ['AI助手', 'AI 助手', '智能助手', '对话机器人', '问答机器人'], c: 'AI技术' },
    { t: 'AI产品', a: ['AI 产品', 'AI产品经理', '智能化', 'AI 能力'], c: 'AI技术' },
    { t: '模型能力边界', a: ['能力边界', '时延', '推理成本', 'Token', '上下文长度'], c: 'AI技术' },
    { t: 'AI合规', a: ['数据安全', '隐私', '合规', '内容安全'], c: 'AI技术' },

    // 产品方法
    { t: '需求分析', a: ['需求梳理', '需求管理', '需求池'], c: '产品方法' },
    { t: '用户调研', a: ['用户访谈', '调研', '客户调研'], c: '产品方法' },
    { t: '竞品分析', a: ['竞品', '行业动态', '市场调研'], c: '产品方法' },
    { t: 'PRD', a: ['需求文档', '产品文档', '功能清单', '配置清单'], c: '产品方法' },
    { t: '原型设计', a: ['原型', '交互设计', '线框图'], c: '产品方法' },
    { t: '产品规划', a: ['产品路线', '版本规划', '迭代规划'], c: '产品方法' },
    { t: '需求评审', a: ['评审'], c: '产品方法' },
    { t: '路线图', a: ['Roadmap'], c: '产品方法' },
    { t: 'MVP', a: ['最小可行产品', '快速验证'], c: '产品方法' },
    { t: '场景设计', a: ['场景', '业务流程'], c: '产品方法' },
    { t: '敏捷', a: ['Scrum', '敏捷开发', '迭代'], c: '产品方法' },
    { t: '项目管理', a: ['项目推进', '排期', '进度管理'], c: '产品方法' },

    // 数据
    { t: '数据分析', a: ['数据统计', '数据洞察', '取数'], c: '数据' },
    { t: '指标体系', a: ['指标', '核心指标', '口径'], c: '数据' },
    { t: '经营分析', a: ['经营数据', '经营看板', '经营报表'], c: '数据' },
    { t: '报表', a: ['数据报表', '统计报表'], c: '数据' },
    { t: '看板', a: ['数据看板', '仪表盘', 'Dashboard'], c: '数据' },
    { t: 'BI', a: ['商业智能', 'BI工具'], c: '数据' },
    { t: 'SQL', a: ['sql', '数据库查询'], c: '数据' },
    { t: 'Python', a: ['python', 'pandas'], c: '数据' },
    { t: 'Excel', a: ['excel', '表格'], c: '数据' },
    { t: '数据治理', a: ['数据质量', '主数据'], c: '数据' },
    { t: '数据仓库', a: ['数仓', 'ETL'], c: '数据' },
    { t: 'AB测试', a: ['A/B', 'A/B测试', 'AB实验', '实验'], c: '数据' },
    { t: '漏斗', a: ['转化漏斗', '漏斗分析'], c: '数据' },
    { t: '埋点', a: ['数据采集', '日志采集'], c: '数据' },
    { t: '归因', a: ['归因分析', '效果归因'], c: '数据' },
    { t: '预测', a: ['预测模型', '销量预测', '需求预测'], c: '数据' },

    // 业务 / 行业
    { t: 'ERP', a: ['erp', '企业资源计划'], c: '业务系统' },
    { t: 'WMS', a: ['wms', '仓储管理系统', '仓储系统'], c: '业务系统' },
    { t: '供应链', a: ['供应链管理', 'Supply Chain'], c: '业务系统' },
    { t: '仓储物流', a: ['仓储', '物流', '履约'], c: '业务系统' },
    { t: '库存', a: ['库存管理', '库存周转', '盘点'], c: '业务系统' },
    { t: '采购', a: ['采购管理', '供应商'], c: '业务系统' },
    { t: 'ToB', a: ['B端', 'B 端', '企业客户', '企业服务'], c: '业务系统' },
    { t: 'SaaS', a: ['saas', '订阅', '续费', '续约', '增购'], c: '业务系统' },
    { t: '私有化部署', a: ['私有化', '本地部署'], c: '业务系统' },
    { t: '交付实施', a: ['实施', '交付', '上线交付', '系统上线'], c: '业务系统' },
    { t: '客户成功', a: ['客户满意度', 'NPS', '客户反馈'], c: '业务系统' },
    { t: '招投标', a: ['招标', '投标'], c: '业务系统' },
    { t: '解决方案', a: ['行业方案', '方案设计'], c: '业务系统' },
    { t: '零售', a: ['门店', '新零售'], c: '业务系统' },
    { t: '电商', a: ['跨境电商', '平台电商'], c: '业务系统' },
    { t: '制造', a: ['生产制造', '工厂', 'MES'], c: '业务系统' },

    // 商业化 / 增长
    { t: '商业化', a: ['变现', '商业模式', '营收'], c: '商业增长' },
    { t: '定价', a: ['价格策略', '套餐'], c: '商业增长' },
    { t: '增长', a: ['用户增长', '拉新'], c: '商业增长' },
    { t: '留存', a: ['用户留存', '活跃'], c: '商业增长' },
    { t: '转化', a: ['转化率'], c: '商业增长' },
    { t: 'ROI', a: ['投入产出', '成本收益'], c: '商业增长' },
    { t: '成本', a: ['降本', '降本增效', '人工成本'], c: '商业增长' },
    { t: '用户画像', a: ['目标用户', '用户分层'], c: '商业增长' },

    // 工具
    { t: 'Figma', a: ['figma'], c: '工具' },
    { t: 'Axure', a: ['axure'], c: '工具' },
    { t: '墨刀', a: ['Mockplus'], c: '工具' },
    { t: 'Jira', a: ['jira', 'JIRA'], c: '工具' },
    { t: '禅道', a: ['Zentao'], c: '工具' },
    { t: 'PowerBI', a: ['Power BI', 'powerbi'], c: '工具' },
    { t: 'Tableau', a: ['tableau'], c: '工具' },
    { t: 'SAP', a: ['sap'], c: '工具' },
    { t: '用友', a: ['U8', 'NC'], c: '工具' },
    { t: '金蝶', a: ['K3', '云星空'], c: '工具' },
    { t: '飞书', a: ['Lark'], c: '工具' },
    { t: 'Coze', a: ['coze', '扣子'], c: '工具' },
    { t: 'Dify', a: ['dify'], c: '工具' },
    { t: 'LangChain', a: ['langchain'], c: '工具' },

    // 软技能
    { t: '跨部门协作', a: ['跨部门', '协同', '协作', '协调'], c: '软技能' },
    { t: '沟通', a: ['沟通能力', '表达能力'], c: '软技能' },
    { t: '推动力', a: ['推动', '推进', '落地能力'], c: '软技能' },
    { t: '抗压', a: ['抗压能力', '承压'], c: '软技能' },
    { t: '学习能力', a: ['自驱', '自我驱动', '快速学习'], c: '软技能' },
    { t: '结构化表达', a: ['结构化', '逻辑思维', '逻辑清晰'], c: '软技能' },
    { t: '团队管理', a: ['带团队', '团队协作', '管理'], c: '软技能' },
    { t: '优先级', a: ['取舍', '优先级判断'], c: '软技能' },
    { t: '影响力', a: ['说服', '影响'], c: '软技能' },
    { t: '独立性', a: ['独立负责', '独立推进'], c: '软技能' }
  ];

  /* ---------------- 能力模型 ---------------- */
  var CAPABILITIES = [
    {
      id: 'ai',
      name: 'AI 产品设计与落地',
      desc: '理解大模型能力边界，能定义 AI 场景、提示词策略与评测标准，并推动工程落地',
      terms: ['大模型', 'AIGC', 'Agent', 'RAG', '提示词', '微调', '知识库', '模型评测', '多模态', '幻觉', 'Copilot', 'AI产品', '模型能力边界', 'AI合规']
    },
    {
      id: 'product',
      name: '产品规划与需求管理',
      desc: '从业务问题出发完成调研、定义、方案设计与迭代闭环',
      terms: ['需求分析', '用户调研', '竞品分析', 'PRD', '原型设计', '产品规划', '需求评审', '路线图', 'MVP', '场景设计', '敏捷', '项目管理']
    },
    {
      id: 'data',
      name: '数据分析与指标驱动',
      desc: '搭建指标体系，用数据验证决策与产品效果',
      terms: ['数据分析', '指标体系', '经营分析', '报表', '看板', 'BI', 'SQL', 'Python', 'Excel', '数据治理', '数据仓库', 'AB测试', '漏斗', '埋点', '归因', '预测']
    },
    {
      id: 'biz',
      name: 'B 端业务与系统能力',
      desc: '理解企业业务流程与系统结构，能沉淀可复制的行业解决方案',
      terms: ['ERP', 'WMS', '供应链', '仓储物流', '库存', '采购', 'ToB', 'SaaS', '私有化部署', '交付实施', '客户成功', '招投标', '解决方案', '零售', '电商', '制造']
    },
    {
      id: 'growth',
      name: '商业化与增长',
      desc: '对业务结果负责，关注转化、留存、成本与 ROI',
      terms: ['商业化', '定价', '增长', '留存', '转化', 'ROI', '成本', '用户画像']
    },
    {
      id: 'collab',
      name: '跨部门推动与协作',
      desc: '在没有直接汇报关系的情况下推动多方达成一致并交付结果',
      terms: ['跨部门协作', '沟通', '推动力', '项目管理', '团队管理', '优先级', '影响力', '抗压', '结构化表达', '独立性', '学习能力']
    },
    {
      id: 'tools',
      name: '工具与效率',
      desc: '熟练使用产品、数据与协作工具提升交付效率',
      terms: ['Figma', 'Axure', '墨刀', 'Jira', '禅道', 'PowerBI', 'Tableau', 'SAP', '用友', '金蝶', '飞书', 'Coze', 'Dify', 'LangChain']
    }
  ];

  /* ---------------- 隐性要求推断规则 ---------------- */
  var IMPLICIT_RULES = [
    { re: /跨部门|协作|协同|推动|沟通/, text: '需要在没有直接汇报关系的情况下推动多方达成一致', basis: 'JD 多次出现协作 / 推动类表述' },
    { re: /大模型|AIGC|Agent|智能体|提示词|评测|算法/, text: '需要理解模型能力边界，能与算法、工程团队用同一套语言对话，并定义效果验收标准', basis: 'JD 涉及大模型能力与评测' },
    { re: /模糊|从0到1|0-1|0 到 1|孵化|探索|创新/, text: '需求高度不确定，需要具备问题定义能力与对不确定性的容忍度', basis: 'JD 提到从 0 到 1 / 模糊需求' },
    { re: /商业化|营收|增长|留存|转化|ROI|成本/, text: '对业务结果负责，需要商业敏感度与结果归因能力', basis: 'JD 含商业化与增长指标' },
    { re: /ToB|B\s*端|SaaS|客户|交付|实施|续约/, text: '面向企业客户，需要价值表达、方案讲解与客户预期管理能力', basis: 'JD 面向 B 端客户' },
    { re: /数据|指标|分析|实验|A\/B/, text: '以数据验证决策，需要指标拆解与实验设计能力', basis: 'JD 强调数据与实验' },
    { re: /快速|节奏|迭代|敏捷|高压/, text: '节奏快、需求变化频繁，需要优先级判断与抗压能力', basis: 'JD 强调迭代节奏' },
    { re: /优先|加分/, text: '加分项是同岗竞争者的差异化来源，建议准备 1 个可验证的加分能力', basis: 'JD 含优先 / 加分项' },
    { re: /(\d+)\s*年以上/, text: '年限是初筛门槛，简历需明确标注可核验的年限与职责边界', basis: 'JD 设定了经验门槛' }
  ];

  /* ---------------- 表达对齐规则（简历优化用） ----------------
     from: 命中简历原文；need: JD 中存在任一术语时才生效；
     clause: 追加/替换到 bullet 的表达；reason: 修改理由；risk: 风险提示 */
  var ALIGN_RULES = [
    { id: 'metrics', from: /报表|看板|数据统计|经营数据/, need: ['指标体系', '数据分析', '经营分析'], clause: '统一指标口径并沉淀为可复用的数据资产', reason: '对齐 JD 的指标体系 / 数据分析要求', risk: '需确认指标口径确实由你定义' },
    { id: 'research', from: /调研|需求分析|需求梳理|客户需求|反馈/, need: ['用户调研', '需求分析', '竞品分析', 'PRD'], clause: '输出标准化需求文档与优先级排序', reason: '对齐 JD 的需求分析与调研方法', risk: '需确认调研与文档由你独立完成' },
    { id: 'ai-ready', from: /算法|规则|路径|策略|智能/, need: ['大模型', 'Agent', 'AI产品', 'AIGC', '模型评测', 'RAG'], clause: '将规则经验沉淀为可被大模型 / Agent 复用的策略与评测集', reason: '建立向 AI 产品迁移的叙事桥梁', risk: 'AI 化表述需有真实实践支撑，面试会追问实现细节' },
    { id: 'b2b', from: /ERP|WMS|仓储|库存|供应链|采购/, need: ['ToB', 'SaaS', '解决方案', '私有化部署'], clause: '形成可复制的 B 端产品方案', reason: '对齐 JD 的 B 端 / SaaS 经验要求', risk: '需确认方案是否可复制到多客户' },
    { id: 'delivery', from: /上线|交付|实施|培训|客户/, need: ['客户成功', '交付实施', 'SaaS'], clause: '保障交付质量并沉淀客户成功经验', reason: '对齐 JD 的客户交付与落地要求', risk: '需确认你承担的角色边界' },
    { id: 'collab', from: /沟通|协调|协作|配合|推动/, need: ['跨部门协作', '推动力', '沟通'], clause: '在无直接汇报关系下推动多方达成一致', reason: '对齐 JD 的跨部门推动要求', risk: '需补充具体协作方与冲突处理方式' },
    { id: 'manual', from: /Excel|手工|统计/, need: ['数据分析', 'BI', '报表'], clause: '替代手工统计，降低人工取数成本', reason: '突出效率提升与数据价值', risk: '需补充节省工时等量化数据' },
    { id: 'efficiency', from: /效率|时效|准确率|提升|优化/, need: ['成本', 'ROI'], clause: '形成可量化的降本增效结果', reason: '对齐 JD 的结果导向要求', risk: '需补充前后对比数据' }
  ];

  var AI_FOCUS_RULES = [
    { from: /报表|数据|指标|看板/, clause: '并沉淀结构化数据与语料资产，为大模型 / Agent 落地提供数据基础', risk: '需说明数据治理与语料准备的具体做法' },
    { from: /规则|流程|制度|知识|文档/, clause: '并将流程知识结构化为知识库 / RAG 可直接使用的内容资产', risk: '需确认是否有知识库化实践' },
    { from: /调研|场景/, clause: '并结合大模型能力边界评估场景可行性、定义评测标准', risk: '需准备场景选型与评测方法的具体案例' }
  ];

  var TOB_FOCUS_RULES = [
    { from: /ERP|WMS|系统|模块/, clause: '形成可复制的行业解决方案，支撑客户续约与增购', risk: '需确认产品是否具备多客户复制能力' },
    { from: /报表|看板|数据/, clause: '支持多角色权限与客户自助分析，提升产品续费率', risk: '需确认是否具备多租户 / 权限设计经验' },
    { from: /上线|实施|培训|客户/, clause: '标准化交付流程，缩短实施周期', risk: '需补充实施周期等数据' }
  ];

  /* ---------------- 表达词表 ---------------- */
  var ACTION_VERBS = ['主导', '搭建', '设计', '推动', '规划', '重构', '落地', '建立', '沉淀', '梳理', '协同', '优化', '迭代', '验证', '统筹', '输出', '制定', '引入', '组织', '负责'];
  var ACTION_START_RE = /^(主导|负责|搭建|设计|推动|规划|重构|落地|建立|沉淀|梳理|协同|优化|迭代|验证|统筹|输出|参与|协助|完成|制定|管理|引入|组织|策划|支持|用|使用|基于)/;
  var WEAK_START_RE = /^(我|本人|主要|主要负责|参与了?|协助了?|配合|做过|完成了?|帮助|日常|负责了)/;
  var WEAK_WORDS_RE = /我|本人|做过|帮忙|打杂|日常|大概|可能|一些|有所|比较好|还不错|尽量/;
  var EXAGGERATION_WORDS = ['大幅', '显著', '极致', '全面', '颠覆', '独家', '唯一', '完美', '巨大', '领先', '从0到1', '从零到一', '深度赋能', '全方位', '海量', '顶级', '最强', '100%', '零失误'];
  var SOFTEN_MAP = [
    ['主导', '负责'], ['全面', '系统'], ['大幅', '明显'], ['显著', '可量化'], ['极致', '高'],
    ['从0到1', '从零起步'], ['独家', '自有'], ['唯一', '核心'], ['深度赋能', '支持'],
    ['颠覆', '重构'], ['完美', '稳定'], ['巨大', '较大'], ['领先', '较优'], ['全方位', '多维度']
  ];

  /* ---------------- 指标检测 ---------------- */
  // 允许「20 余张」「30 多位」「约 80%」这类中间带修饰词的表达
  var METRIC_RE = /(\d+(\.\d+)?\s*[余多近约超]?\s*(%|％|倍|万|亿|天|小时|人|位|名|个|家|条|款|项|次|分钟|秒|元|张|份|部门|客户|仓库|门店|台|套|篇|场|单|笔))|(\d+\s*\+)|(\d{3,})/;

  var METRIC_HINTS = {
    'AI技术': ['意图识别准确率', '任务完成率', '人工干预率', '平均响应时延', '单次调用成本', '用户采纳率'],
    '数据': ['覆盖报表 / 指标数量', '取数耗时下降', '数据更新时效', '口径统一率'],
    '业务系统': ['覆盖仓库 / 客户数', '订单处理量', '库存准确率', '履约时效', '实施周期', '客户续费率'],
    '产品方法': ['需求交付周期', '需求吞吐量', '上线后使用率', 'NPS'],
    '商业增长': ['转化率提升', '留存率', '成本下降', 'ROI'],
    '工具': ['节省工时', '自动化覆盖率'],
    '软技能': ['协作团队数', '项目周期', '沟通成本下降']
  };

  /* ---------------- 简历分节识别 ---------------- */
  var SECTION_HEADERS = [
    { key: 'personal', re: /^(个人信息|基本信息|联系方式)/ },
    { key: 'intention', re: /^(求职意向|求职目标|意向岗位|目标岗位)/ },
    { key: 'summary', re: /^(职业摘要|个人总结|个人简介|自我评价|个人优势|简介)/ },
    { key: 'work', re: /^(工作经历|工作经验|职业经历|任职经历)/ },
    { key: 'project', re: /^(项目经历|项目经验|主要项目|代表项目)/ },
    { key: 'skills', re: /^(技能工具|专业技能|技能|工具|技术栈|技能清单)/ },
    { key: 'education', re: /^(教育背景|教育经历|学历)/ },
    { key: 'other', re: /^(证书|获奖|荣誉|语言|其他|附加)/ }
  ];

  /* ---------------- 术语扫描（带重叠消解） ---------------- */
  var ENTRIES = [];
  TERMS.forEach(function (obj) {
    ENTRIES.push({ alias: obj.t, obj: obj });
    obj.a.forEach(function (alias) { ENTRIES.push({ alias: alias, obj: obj }); });
  });
  ENTRIES.sort(function (x, y) { return y.alias.length - x.alias.length; });

  function scanTerms(text) {
    var lower = String(text || '').toLowerCase();
    if (!lower) return [];
    var matches = [];
    ENTRIES.forEach(function (e) {
      var needle = e.alias.toLowerCase();
      var idx = lower.indexOf(needle);
      while (idx !== -1) {
        matches.push({ start: idx, end: idx + needle.length, obj: e.obj });
        idx = lower.indexOf(needle, idx + needle.length);
      }
    });
    // 长词优先，同一段文本只归属一个术语，避免 PowerBI / BI 重复计数
    matches.sort(function (a, b) { return (b.end - b.start) - (a.end - a.start) || a.start - b.start; });
    var used = [];
    var picked = [];
    matches.forEach(function (m) {
      var overlap = used.some(function (u) { return m.start < u.end && u.start < m.end; });
      if (!overlap) { used.push(m); picked.push(m); }
    });
    var map = {};
    picked.forEach(function (m) {
      var o = m.obj;
      if (!map[o.t]) map[o.t] = { term: o.t, category: o.c, count: 0 };
      map[o.t].count += 1;
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function findTerms(text) {
    return scanTerms(text).map(function (x) { return x.term; });
  }

  function termCategory(term) {
    for (var i = 0; i < TERMS.length; i++) if (TERMS[i].t === term) return TERMS[i].c;
    return '';
  }

  function hasMetric(text) { return METRIC_RE.test(String(text || '')); }

  /** 按句子的术语分类，给出建议补充的指标 */
  function metricHints(text) {
    var terms = scanTerms(text);
    var hints = [];
    terms.forEach(function (t) {
      (METRIC_HINTS[t.category] || []).forEach(function (h) { hints.push(h); });
    });
    if (!hints.length) hints = ['规模数据（用户 / 客户 / 数据量）', '前后对比（提升 % / 下降 %）', '耗时或成本变化'];
    return RX.utils.uniq(hints).slice(0, 4);
  }

  /** 根据内容选择合适的动作动词 */
  function pickVerb(text) {
    var s = String(text || '');
    if (/搭建|体系|看板|报表|指标/.test(s)) return '主导搭建';
    if (/优化|提升|改进|专项|准确率/.test(s)) return '主导优化';
    if (/设计|原型|方案|规则/.test(s)) return '设计';
    if (/调研|需求|反馈/.test(s)) return '梳理';
    if (/上线|交付|实施|培训/.test(s)) return '推进';
    if (/沟通|协调|协作/.test(s)) return '协同推进';
    if (/分析|复盘|统计/.test(s)) return '分析';
    return '负责';
  }

  RX.knowledge = {
    TERMS: TERMS,
    CAPABILITIES: CAPABILITIES,
    IMPLICIT_RULES: IMPLICIT_RULES,
    ALIGN_RULES: ALIGN_RULES,
    AI_FOCUS_RULES: AI_FOCUS_RULES,
    TOB_FOCUS_RULES: TOB_FOCUS_RULES,
    ACTION_VERBS: ACTION_VERBS,
    ACTION_START_RE: ACTION_START_RE,
    WEAK_START_RE: WEAK_START_RE,
    WEAK_WORDS_RE: WEAK_WORDS_RE,
    EXAGGERATION_WORDS: EXAGGERATION_WORDS,
    SOFTEN_MAP: SOFTEN_MAP,
    METRIC_RE: METRIC_RE,
    SECTION_HEADERS: SECTION_HEADERS,
    scanTerms: scanTerms,
    findTerms: findTerms,
    termCategory: termCategory,
    hasMetric: hasMetric,
    metricHints: metricHints,
    pickVerb: pickVerb
  };
})(typeof window !== 'undefined' ? window : globalThis);
