---
title: Zyruls 短網址服務
slug: zyruls
date: 2025-11-12
cover: "/covers/zyruls.svg"
coverAlt: Zyruls 短網址服務介面預覽
summary: 支援自訂代碼、到期時間、密碼保護與自訂 Open Graph 預覽的輕量短網址與 API 服務。
tags:
  - Web
  - API
  - TypeScript
featured: true
draft: false
stack:
  - TypeScript
  - Cloudflare Workers
  - REST API
status: active
url: https://zyreny.com
repo: https://github.com/Zyreny
---

## 專案背景

日常分享連結時，常會遇到網址過長、想控制有效期限，或是需要針對特定社群平台調整預覽標題與縮圖的需求。**Zyruls** 因此而生。

## 核心特色

- **自訂短代碼**：可指定好記的英文短網址，或由系統自動產生。
- **有效期限與密碼保護**：適合臨時分享檔案或活動資訊。
- **自訂 Meta 標籤**：為社群預覽設定專屬標題、摘要與封面圖。
- **開放 API**：提供建立、查詢與刪除端點，方便整合進自動化流程。

> [!NOTE]
> Zyruls 應用本體已獨立部署與維護；個人網站僅保留作品介紹與連結，讓兩邊系統互不影響。
