/** Step 8 · 导出结果 */
(function (global) {
  'use strict';
  var RX = global.RX;
  var UI = RX.ui;

  function exportItem(title, desc, actionsHtml) {
    return '<div class="export-item"><div><div class="export-title">' + title + '</div><div class="export-desc">' + desc + '</div></div>' +
      '<div class="row">' + actionsHtml + '</div></div>';
  }

  RX.views[8] = {
    render: function (root, state) {
      if (!state.analysis || !state.finalResume) { root.innerHTML = '<div class="workspace-inner">' + UI.pageHead(RX.steps[7]) + UI.locked() + '</div>'; return; }

      var list = '<div class="export-list">' +
        exportItem('最终简历（Markdown）', '适合粘贴到 Notion / 飞书 / 语雀等工具',
          '<button class="btn btn-sm btn-primary" data-action="copy-resume-md">复制 Markdown</button>') +
        exportItem('最终简历（纯文本）', '适合粘贴到招聘网站表单或邮件正文',
          '<button class="btn btn-sm" data-action="copy-resume-text">复制纯文本</button>') +
        exportItem('面试准备材料', '10 个追问、证据清单、风险表达与补充数据',
          '<button class="btn btn-sm" data-action="copy-interview">复制面试准备</button>') +
        exportItem('完整分析报告', 'JD 解析 + 诊断 + 匹配分析 + 最终简历 + 面试准备',
          '<button class="btn btn-sm" data-action="copy-report">复制完整报告</button>') +
        exportItem('导出为 PDF / Word', 'PDF 可直接打印另存；Word 导出为占位功能',
          '<button class="btn btn-sm" data-action="print-resume">打印 / 另存 PDF</button>' +
          '<button class="btn btn-sm" data-action="export-dialog">导出 Word</button>') +
        '</div>';

      root.innerHTML = '<div class="workspace-inner">' +
        UI.pageHead(RX.steps[7], UI.prevBtn(7)) +
        UI.card({ title: '导出', sub: '当前仅提供复制与打印，文件导出为占位', body: list, tight: true }) +
        UI.card({ title: '最终简历', sub: '复制前可在此做最后确认', right: '<button class="btn btn-sm" data-action="goto" data-step="6">返回继续修改</button>',
          body: UI.resumeDoc(state.finalResume) }) +
        '</div>';
    }
  };
})(window);
