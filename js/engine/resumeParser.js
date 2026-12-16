/**
 * 简历解析：把自由文本简历结构化为
 * 联系方式 / 分节 / 工作经历条目 / 项目条目 / bullet 列表 / 从业年限。
 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var K = RX.knowledge;
  var U = RX.utils;

  var PERIOD_RE = /(19|20)\d{2}\s*[.\-/年]\s*(\d{1,2})?\s*月?\s*[-–~至到]\s*(至今|现在|(19|20)\d{2}\s*[.\-/年]?\s*(\d{1,2})?\s*月?)/;  var ENTRY_PIPE_RE = /[|｜]/;
  var PROJECT_HEAD_RE = /^(项目\s*[一二三四五六七八九十\d]+|Project)\s*[：:]/i;
  var CONTACT_PHONE_RE = /(1[3-9]\d[\s-]?\d{4}[\s-]?\d{4})/;
  var CONTACT_EMAIL_RE = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/;
  var CITY_RE = /(北京|上海|广州|深圳|杭州|成都|武汉|南京|苏州|西安|重庆|天津|长沙|郑州|青岛|厦门|合肥|宁波|东莞|佛山)/;

  function rawLines(text) {
    return String(text || '').split(/\r?\n/);
  }

  function stripMarker(line) {
    return String(line || '').replace(/^[\s\-•·*、]+/, '').replace(/^\d+\s*[.、)]\s*/, '').trim();
  }

  function detectSection(line) {
    var s = stripMarker(line).replace(/[：:\s]/g, '');
    if (s.length > 10) return null;
    for (var i = 0; i < K.SECTION_HEADERS.length; i++) {
      if (K.SECTION_HEADERS[i].re.test(s)) return K.SECTION_HEADERS[i].key;
    }
    return null;
  }

  function isBulletMarker(line) { return /^[\s]*[-•·*]/.test(line); }

  function isEntryHeader(line) {
    var s = stripMarker(line);
    if (!s) return false;
    if (isBulletMarker(line)) return false;
    if (PERIOD_RE.test(s) && s.length < 90) return true;
    if (PROJECT_HEAD_RE.test(s)) return true;
    if (ENTRY_PIPE_RE.test(s) && s.split(ENTRY_PIPE_RE).length >= 2 && s.length < 80 && !/[。；]$/.test(s)) return true;
    // 短行、无句末标点、不以动词开头 → 视为条目标题（如「项目一：XXX」）
    if (s.length <= 26 && !/[。；，,;]$/.test(s) && !K.ACTION_START_RE.test(s) && !K.WEAK_START_RE.test(s)) return true;
    return false;
  }

  function makeEntry(headerLine, index, prefix) {
    var s = stripMarker(headerLine);
    var entry = { id: prefix + index, company: '', role: '', period: '', bullets: [] };
    if (!s) return entry;
    var periodMatch = s.match(PERIOD_RE);
    if (periodMatch) {
      entry.period = periodMatch[0].trim();
      s = s.replace(PERIOD_RE, '').trim();
    }
    var parts = s.split(ENTRY_PIPE_RE).map(function (p) { return p.trim(); }).filter(Boolean);
    if (parts.length >= 2) {
      entry.company = parts[0];
      entry.role = parts[1];
      if (parts[2] && !entry.period) entry.period = parts[2];
    } else {
      entry.company = s.replace(/[|｜]/g, '').trim();
    }
    if (prefix === 'p' && /^项目/.test(entry.company)) entry.company = entry.company.replace(/^项目\s*[一二三四五六七八九十\d]+\s*[：:]\s*/, '');
    return entry;
  }

  function parseEntries(lines, prefix) {
    var entries = [];
    var cur = null;
    lines.forEach(function (raw) {
      var s = stripMarker(raw);
      if (!s) return;
      if (isEntryHeader(raw)) {
        cur = makeEntry(raw, entries.length, prefix);
        entries.push(cur);
      } else {
        if (!cur) { cur = makeEntry('', entries.length, prefix); entries.push(cur); }
        cur.bullets.push({ text: s });
      }
    });
    return entries;
  }

  var RANGE_RE = /((?:19|20)\d{2})\s*[.\-/年]?\s*(\d{1,2})?\s*月?\s*(?:[-–~]|至|到)\s*(至今|现在|目前|((?:19|20)\d{2})\s*[.\-/年]?\s*(\d{1,2})?\s*月?)/;

  function parsePeriodMonths(period, now) {
    if (!period) return 0;
    var m = String(period).match(RANGE_RE);
    if (!m) return 0;
    var startY = parseInt(m[1], 10);
    var startM = m[2] ? parseInt(m[2], 10) : 1;
    var endY, endM;
    if (m[4]) {
      endY = parseInt(m[4], 10);
      endM = m[5] ? parseInt(m[5], 10) : 12;
    } else {
      endY = now.getFullYear();
      endM = now.getMonth() + 1;
    }
    return Math.max(0, (endY - startY) * 12 + (endM - startM));
  }

  function parseContact(text) {
    var contact = { name: '', phone: '', email: '', city: '' };
    var nameMatch = text.match(/姓名\s*[：:]\s*([\u4e00-\u9fa5A-Za-z·]{2,10})/);
    if (nameMatch) contact.name = nameMatch[1];
    var phone = text.match(CONTACT_PHONE_RE);
    if (phone) contact.phone = phone[1];
    var email = text.match(CONTACT_EMAIL_RE);
    if (email) contact.email = email[1];
    var city = text.match(CITY_RE);
    if (city) contact.city = city[1];
    return contact;
  }

  function parse(input) {
    var text = (input && input.resume) || '';
    var lines = rawLines(text);
    var sections = {};
    var current = null;
    var ordered = [];

    lines.forEach(function (raw) {
      var s = stripMarker(raw);
      if (!s) return;
      var sec = detectSection(raw);
      if (sec) {
        current = sec;
        if (!sections[sec]) { sections[sec] = []; ordered.push(sec); }
        return;
      }
      if (!current) current = 'work'; // 无分节时默认归入工作经历
      if (!sections[current]) { sections[current] = []; ordered.push(current); }
      sections[current].push(raw);
    });

    var work = parseEntries(sections.work || [], 'w');
    var projects = parseEntries(sections.project || [], 'p');

    // 没有任何 bullet 时的兜底：把全文按行当作经历条目
    if (!work.length && !projects.length) {
      work = parseEntries(lines.filter(function (l) { return stripMarker(l); }), 'w');
    }

    var bullets = [];
    work.forEach(function (entry, ei) {
      entry.bullets.forEach(function (b, bi) {
        bullets.push({
          id: 'w' + ei + '-' + bi,
          text: b.text,
          section: 'work',
          entryIndex: ei,
          entryLabel: entry.company || ('工作经历 ' + (ei + 1)),
          terms: K.findTerms(b.text)
        });
      });
    });
    projects.forEach(function (entry, ei) {
      entry.bullets.forEach(function (b, bi) {
        bullets.push({
          id: 'p' + ei + '-' + bi,
          text: b.text,
          section: 'project',
          entryIndex: ei,
          entryLabel: entry.company || ('项目经历 ' + (ei + 1)),
          terms: K.findTerms(b.text)
        });
      });
    });

    var now = new Date();
    var months = work.reduce(function (acc, e) { return acc + parsePeriodMonths(e.period, now); }, 0);
    var years = Math.round(months / 12 * 10) / 10;

    var summaryText = (sections.summary || []).map(stripMarker).join('');
    var skills = (sections.skills || []).map(stripMarker).filter(Boolean);
    var education = (sections.education || []).map(stripMarker).filter(Boolean);
    var intention = (sections.intention || []).map(stripMarker).join('');

    var sectionOrder = ['summary', 'work', 'project', 'skills', 'education'];
    var presentSections = sectionOrder.filter(function (k) { return sections[k] && sections[k].length; });

    /* 非 bullet 的文本（学历、技能、摘要等），匹配分析时作为补充证据来源 */
    var otherLines = [];
    [['personal', '个人信息'], ['summary', '职业摘要'], ['skills', '技能工具'], ['education', '教育背景']].forEach(function (pair) {
      (sections[pair[0]] || []).forEach(function (raw) {
        var s = stripMarker(raw);
        if (s) otherLines.push({ text: s, source: pair[1], terms: K.findTerms(s) });
      });
    });

    return {
      contact: parseContact(text + '\n' + ((input && input.extra) || '')),
      sections: sections,
      sectionOrder: ordered,
      presentSections: presentSections,
      work: work,
      projects: projects,
      bullets: bullets,
      otherLines: otherLines,
      summary: summaryText,
      intention: intention,
      skills: skills,
      education: education,
      years: years,
      charCount: U.countChars(text)
    };
  }

  RX.engine = RX.engine || {};
  RX.engine.parseResume = parse;
  RX.engine.resumeUtils = { stripMarker: stripMarker, isEntryHeader: isEntryHeader, PERIOD_RE: PERIOD_RE };
})(typeof window !== 'undefined' ? window : globalThis);
