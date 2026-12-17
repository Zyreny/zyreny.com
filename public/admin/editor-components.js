(() => {
  if (typeof window === 'undefined' || !window.CMS) return;

  // 1. 提示框（GitHub Alert 語法）
  window.CMS.registerEditorComponent({
    id: 'callout',
    label: '提示框（Callout）',
    fields: [
      {
        name: 'type',
        label: '類型',
        widget: 'select',
        default: 'NOTE',
        options: [
          { label: '筆記（NOTE）', value: 'NOTE' },
          { label: '小技巧（TIP）', value: 'TIP' },
          { label: '重點（IMPORTANT）', value: 'IMPORTANT' },
          { label: '注意（WARNING）', value: 'WARNING' },
          { label: '警告（CAUTION）', value: 'CAUTION' },
        ],
      },
      {
        name: 'title',
        label: '自訂標題（選填）',
        widget: 'string',
        required: false,
      },
      {
        name: 'body',
        label: '內容',
        widget: 'text',
      },
    ],
    pattern: /^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+([^\n]+))?\n((?:> ?.*\n?)+)/i,
    fromBlock(match) {
      return {
        type: (match[1] || 'NOTE').toUpperCase(),
        title: (match[2] || '').trim(),
        body: (match[3] || '')
          .split('\n')
          .map((line) => line.replace(/^> ?/, ''))
          .join('\n')
          .trim(),
      };
    },
    toBlock(data) {
      const header = data.title
        ? `> [!${data.type || 'NOTE'}] ${data.title.trim()}`
        : `> [!${data.type || 'NOTE'}]`;
      const lines = (data.body || '')
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
      return `${header}\n${lines}`;
    },
    toPreview(data) {
      const heading = data.title || data.type || 'NOTE';
      return `<aside style="border-left:3px solid #2885e2;padding:12px 16px;background:rgba(40,133,226,0.06);border-radius:6px;">
        <strong style="display:block;margin-bottom:4px;">${heading}</strong>
        <p style="margin:0;white-space:pre-wrap;">${data.body || ''}</p>
      </aside>`;
    },
  });

  // 2. YouTube 嵌入
  window.CMS.registerEditorComponent({
    id: 'youtube',
    label: 'YouTube 影片',
    fields: [
      {
        name: 'url',
        label: 'YouTube 網址或影片 ID',
        widget: 'string',
      },
      {
        name: 'title',
        label: '說明標題（選填）',
        widget: 'string',
        required: false,
      },
    ],
    pattern: /^::youtube\[([^\]]+)\](?:\{title="([^"]*)"\})?$/,
    fromBlock(match) {
      return {
        url: match[1] || '',
        title: match[2] || '',
      };
    },
    toBlock(data) {
      const url = (data.url || '').trim();
      const title = (data.title || '').trim().replace(/"/g, "'");
      return title ? `::youtube[${url}]{title="${title}"}` : `::youtube[${url}]`;
    },
    toPreview(data) {
      return `<div style="padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;">
        ▶ YouTube：${data.title || data.url || ''}
      </div>`;
    },
  });

  // 3. 外部／社群連結嵌入卡片
  window.CMS.registerEditorComponent({
    id: 'embed',
    label: '社群／外部連結卡片',
    fields: [
      {
        name: 'url',
        label: '網址',
        widget: 'string',
      },
      {
        name: 'title',
        label: '顯示標題（選填）',
        widget: 'string',
        required: false,
      },
    ],
    pattern: /^::embed\[([^\]]+)\](?:\{title="([^"]*)"\})?$/,
    fromBlock(match) {
      return {
        url: match[1] || '',
        title: match[2] || '',
      };
    },
    toBlock(data) {
      const url = (data.url || '').trim();
      const title = (data.title || '').trim().replace(/"/g, "'");
      return title ? `::embed[${url}]{title="${title}"}` : `::embed[${url}]`;
    },
    toPreview(data) {
      return `<div style="padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;">
        ↗ ${data.title || data.url || ''}
      </div>`;
    },
  });
})();
