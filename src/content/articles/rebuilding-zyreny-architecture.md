---
title: 從零重構個人網站：為什麼選擇 Astro 與 Cloudflare 全端架構
slug: rebuilding-zyreny-architecture
category: tech
date: 2026-12-10
updated: 2026-12-15
cover: "/covers/architecture-note.svg"
coverAlt: 個人網站架構筆記封面
summary: 記錄重製 zyreny.com 時的需求盤點、內容模型設計、靜態優先策略與全 Cloudflare 免費額度落地實作。
tags:
  - 網頁開發
  - Astro
  - Cloudflare
  - 架構設計
featured: true
draft: false
showInWork: true
newsletter: true
series:
  name: zyreny.com 重製筆記
  order: 1
attachments: []
---

## 為什麼決定重頭來過

舊版個人網站結合了作品集、新聞 API、短網址前端與 API 文檔，隨著工具與個人網站耦合越來越深，任何一次 API 變動都可能讓個人站首頁受影響[^1]。

> [!IMPORTANT] 架構核心原則
> 把「內容展示」與「互動應用程式」拆開。個人網站應該以極快、穩定的靜態頁面為主，只在真正需要狀態的地方引入最小化的邊緣後端。

## 內容模型與單一來源

這次重製把作品集明確分為四個類別：**小工具、平面設計、攝影、文章**。其中學術報告與深度報導只寫在 `/articles`，透過 `showInWork: true` 標記自動出現在作品集裡並導向同一頁，避免維護兩份內容。

```typescript
// 正式站與預覽站的單一可見性守門函式
export function isVisible(entry: { data: { draft: boolean; publishAt?: Date } }) {
  if (import.meta.env.SITE_MODE === 'preview') return true;
  if (entry.data.draft) return false;
  if (entry.data.publishAt && entry.data.publishAt.getTime() > Date.now()) {
    return false;
  }
  return true;
}
```

## 提示框與嵌入排版示範

> [!TIP]
> 本站內文維持純 Markdown（`.md`），因此 Sveltia CMS 的所見即所得編輯器與自訂元件都可以完整運作。

::embed[https://developers.cloudflare.com/workers/]{title="Cloudflare Workers 官方技術文件"}

## 小結與下一步

透過 Astro 6 搭配 Sveltia CMS、Cloudflare R2、Image Transformations、D1 與 Smart Cron，我們在免費額度內同時擁有了**視覺化後台、自動圖片最佳化、瀏覽按讚統計與草稿排程預覽**[^2]。

[^1]: 舊版網站曾因外部 API 結構調整而導致作品與新聞區塊無法載入，是這次全面改為靜態內容集合的關鍵原因。
[^2]: 完整技術規格與架構決策可參考本系列的下一篇文章。
