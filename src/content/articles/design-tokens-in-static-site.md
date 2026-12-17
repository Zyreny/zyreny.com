---
title: 極簡設計系統與動態權杖：如何在靜態網站實現後台換膚
slug: design-tokens-in-static-site
category: art
date: 2026-12-14
cover: ""
coverAlt: 設計權杖系統示意
summary: 分享如何透過單一 theme.json 與 CSS 自訂屬性，在零執行時期負擔下讓個人網站的主色、字型與動畫強度皆可由後台調整。
tags:
  - UI/UX
  - 設計系統
  - CSS
featured: false
draft: false
showInWork: false
newsletter: false
series:
  name: zyreny.com 重製筆記
  order: 2
attachments: []
---

## 設計權杖的邊界

全自由度的頁面編輯器往往會破壞視覺一致性；反之，把**顏色、字型、字級、圓角與動畫強度**抽成結構化的設計權杖（Design Tokens），既保有後台調整的彈性，又能維持一致的極簡編輯風格。

```css
:root {
  --color-accent: #2885e2;
  --radius-md: 12px;
  --motion-scale: 1;
}
```

> [!NOTE]
> 所有動畫皆會自動乘上 `--motion-scale`，並在系統啟用 `prefers-reduced-motion: reduce` 時歸零。
