# AGENTS.md — zyreny.com 開發與協作指南

## 1. 專案定位與核心原則

- **網站定位**：Zyreny 的個人品牌、作品集、自我介紹／經歷時間軸與文章部落格。
- **分支策略**：本專案為於 `refactor` 分支從零重製的新版；舊站（`origin/main`，React 19 + `vite-react-ssg` + 外部 API）**完全捨棄**，舊網址（`/projects`、`/zyruls`、`/docs/*`、`/food`）**不設轉址**。
- **語系**：目前僅提供繁體中文（`zh-TW`），架構預留英文擴充（`astro.config.mjs` 的 `i18n` 與 schema 中的 `lang` 欄位）。
- **核心原則**：
  1. **靜態優先**：所有頁面皆為建置期預渲染靜態輸出，僅 `/api/views/*` 與 `/api/likes/*` 在 Worker 執行時處理。
  2. **視覺化後台驅動**：所有文章、作品、自介、興趣、關注議題、經歷、首頁跑馬燈、聯絡方式與設計權杖皆透過 Sveltia CMS（`/admin`）編輯，commit 至 GitHub 後自動建置部署。
  3. **簡單、低依賴**：不引入 React、Vue、Tailwind 等前端框架；優先使用 Astro 元件、原生 CSS 變數與原生 JS，僅在確有必要處使用單一用途套件。
  4. **全 Cloudflare 免費額度運作**：除 GitHub 存放程式碼與 Markdown/JSON 文字內容外，託管、媒體、圖片轉檔、D1、Access、OAuth、排程重建與 Web Analytics 全數部署於 Cloudflare。

---

## 2. 技術棧與環境限制

| 層級 | 技術 | 備註 |
|---|---|---|
| 框架 | Astro 6（`astro@^6.0.0`）+ `@astrojs/cloudflare@^13.0.0` | `output: 'static'`，`imageService: 'passthrough'` |
| 樣式 | 原生 CSS + Design Tokens（`theme.json` → CSS 變數） | 支援深淺色與自訂字型 `@font-face` |
| 動畫／互動 | Astro View Transitions + 原生 JS + 動態載入 GSAP ScrollTrigger + PhotoSwipe | 全站尊重 `prefers-reduced-motion` |
| 內容後台 | Sveltia CMS（`public/admin/`） | GitHub backend + Cloudflare R2 媒體庫 |
| 搜尋與分享圖 | Pagefind（`zh-tw`）、Satori + `@resvg/resvg-js` | 建置期腳本產生 |
| 圖片與 EXIF | Cloudflare R2（`assets.zyreny.com`）+ Image Transformations + `exifr` | Range Request 快取於 `src/data/exif-cache.json` |
| 後端資料庫 | Cloudflare D1 | 瀏覽數去重與按讚／取消按讚 |

### 關鍵框架限制（務必遵守）

1. **Astro 6 + `@astrojs/cloudflare` v13（`workerd` 執行環境）**：
   - 存取 D1 或環境變數請使用 `import { env } from 'cloudflare:workers'`，**不可使用已移除的 `Astro.locals.runtime.env`**。
   - `astro.config.mjs` 維持 `session: { driver: 'memory' }`，避免自動注入不需要的 `SESSION` KV 綁定。
   - 原生 Node / WASM 腳本（`@resvg/resvg-js`、`exifr` 檔案快取、排程掃描）**不可放入 Astro 路由**，必須留在 `scripts/` 作為獨立 Node 腳本。
2. **純 Markdown（不使用 MDX）**：
   - 為確保 Sveltia CMS 所見即所得編輯器完整運作，內容一律維持純 `.md`。
   - 進階排版（GitHub Alerts `> [!NOTE]`、`::youtube[...]`、`::embed[...]`、圖片 `<figure>` 與燈箱）統一由 `src/lib/markdown/` 外掛與 `public/admin/editor-components.js` 處理。
3. **建置腳本保護**：
   - `package.json` 的 `build` 指令僅清理 `public/og`、`public/schedule.json` 與 `dist`，**絕對不可對 `public/` 執行 `git checkout` 或整包刪除**，以免覆蓋 `public/admin/config.yml`。

---

## 3. 目錄結構導覽

```text
zyreny.com/
├── astro.config.mjs                 # Astro 6、Cloudflare adapter、Shiki、remark/rehype、SITE_MODE
├── wrangler.jsonc                   # 正式站 (zyreny-site) 與預覽站 (zyreny-preview) 設定
├── migrations/0001_init.sql         # D1 Schema (counters, views_seen, likes_seen)
├── scripts/
│   ├── sync-exif.mjs                # 64KB Range Request 抓取 R2 攝影 EXIF 並更新快取
│   ├── generate-schedule.mjs        # 輸出 public/schedule.json（僅含 nextPublishAt）
│   └── generate-og.mjs              # Satori + Resvg 產生 public/og/*.png
├── workers/cron-rebuild/            # 獨立 Smart Cron Worker（每小時檢查 schedule.json）
├── public/admin/                    # Sveltia CMS (index.html, config.yml, editor-components.js)
└── src/
    ├── content.config.ts            # Astro Content Layer Schema (glob + astro/zod)
    ├── content/                     # CMS 管理的 Markdown 集合與 settings/*.json
    ├── data/exif-cache.json         # 攝影 EXIF 快取
    ├── lib/
    │   ├── content.ts               # 唯一可見性守門 (isVisible / isPreviewMode)、分類與 taxonomy slug
    │   ├── settings.ts              # 6 個 Singleton JSON 的 Zod 驗證載入器
    │   ├── analytics-db.ts          # D1 瀏覽數、按讚／取消按讚與訪客雜湊
    │   ├── image.ts                 # Cloudflare Image Transformations srcset 產生器
    │   ├── theme.ts                 # theme.json → CSS 變數與 @font-face
    │   ├── reading-time.ts          # 中英文混合閱讀時間估算
    │   ├── substack.ts              # Substack 貼上版轉換器
    │   └── markdown/                # remark-alerts, remark-embeds, rehype-figure
    ├── styles/                      # reset, tokens, base, prose, animations
    ├── scripts/                     # scroll-reveal, parallax (GSAP), lightbox (PhotoSwipe), interactions
    ├── layouts/                     # BaseLayout.astro, ArticleLayout.astro
    ├── components/                  # layout, media, work, article, interactive, home
    └── pages/                       # 靜態路由 + api/views/[...id].ts + api/likes/[...id].ts
```

---

## 4. 內容模型、CMS 同步與環境隔離

### 4.1 內容集合與 Singletons

- **4 個 Markdown 集合**（`src/content.config.ts`）：
  - `tools`（程式／小工具）、`design`（平面設計）、`photography`（攝影系列）
  - `articles`（文章）：大分類固定為 5 類：`report`（報導）、`opinion`（觀點）、`art`（藝術）、`tech`（技術）、`essay`（隨筆）；勾選 `showInWork: true` 時自動納入作品集「文章」類並直接連往 `/articles/[slug]`。
- **6 個 Singleton JSON**（`src/content/settings/`，由 `src/lib/settings.ts` 驗證）：
  - `profile.json`：名稱、標語、地點、頭像、短／長自介、**興趣（`interests[]`）**、**關注議題（`focusAreas[]`）**。
  - `experience.json`：經歷時間軸條目（`education` / `award` / `competition` / `activity` / `other`）。
  - `social.json`：聯絡區塊文案與 6 個等大聯絡方式（`email`、`telegram`、`instagram`、`x`、`bluesky`、`github`）。
  - `home.json`：首頁標語、**跑馬燈兩列文字（`marqueeRow1[]`、`marqueeRow2[]`）**、四大創作領域說明、精選作品排序。
  - `theme.json`：深淺色色票、字型與自訂字型檔、圓角、最大寬度、動畫強度（`motion.level`）。
  - `site.json`：站名、描述、預設 OG 圖、瀏覽去重時數（預設 6）、Cloudflare Web Analytics Token、版權。

### 4.2 Schema 與 CMS 同步規則

- 修改 `src/content.config.ts` 或 `src/lib/settings.ts` 時，**必須同步更新 `public/admin/config.yml`**，保持欄位名稱、型別與選項一致。
- 所有選填欄位必須透過 `emptyToUndefined`（或對應 preprocess）處理 Sveltia 儲存空值時產生的 `""` / `null`，避免建置失敗。
- 標籤與系列路徑必須透過 `slugifyTaxonomy()` 處理（例如 `UI/UX` → `ui-ux`），避免動態路由參數包含 `/` 導致建置錯誤。

### 4.3 正式站與預覽站內容隔離

所有頁面、RSS、Sitemap、OG 產生器與 `/substack/[slug]` **必須透過 `src/lib/content.ts` 的 `isVisible()` / `isPreviewMode()` 過濾**：

| 行為 | `SITE_MODE=preview`（`preview.zyreny.com`） | `SITE_MODE=production`（`zyreny.com`） |
|---|---|---|
| `draft: true` | 顯示（附預覽橫幅） | **完全排除**（不產出 HTML、不進搜尋與 RSS） |
| `publishAt > now` | 顯示（附排程時間） | **完全排除**（僅最早時間戳寫入 `public/schedule.json`） |
| `/substack/[slug]` | 產生（供一鍵複製貼上） | **不產生（404）** |
| `robots.txt` / meta | `Disallow: /` + `noindex` | 允許索引（排除 `/admin`、`/api/`、`/substack`） |

---

## 5. 視覺設計與互動規範

修改前端版面或動畫時，請遵守以下已確認的 UX 決策，避免倒退：

- **視覺基調**：極簡編輯風、留白充足、主色 `#2885e2`（淺色）／`#4ca0f0`（深色），預設跟隨系統深淺色並可手動切換。
- **頁面入場動畫**：採用整個 `<main class="page-main">` 統一輕量滑入（**不使用**零碎的 Hero 逐塊錯開進場）；`animation-fill-mode` 必須為 `backwards`（不可用 `both` / `forwards`），以免保留 `transform` 破壞子元素的 `position: sticky`。
- **滾動與視差動畫**：由 `scroll-reveal.ts` 與按需動態載入的 `parallax.ts`（GSAP ScrollTrigger）驅動；**不要加入頂部滾動進度條**。
- **首頁 Hero**：底部三個按鈕以「關於我與經歷」作為主要按鈕（`btn-primary`）；跑馬燈文字與領域說明皆從 `home.json` 讀取。
- **關於頁（`/about`）**：「興趣」與「關注議題」為兩個獨立區塊，下方接經歷時間軸與聯絡區塊。
- **文章列表（`/articles`）**：提供 5 個大分類篩選，以及可同時即時搜尋**標題、摘要、標籤**的搜尋欄（`TagSearch.astro`）與全站 Pagefind 搜尋（`⌘K`）。
- **文章頁目錄（TOC）**：隨滾動固定於螢幕上，桌面版位置偏低（`top: 8.5rem`），`.article-grid` 維持 `align-items: stretch` 以確保 sticky 生效；行動版為置頂折疊條（`top: 5rem`）。
- **聯絡區塊（`ContactSection.astro`）**：所有聯絡方式（Email、Telegram、Instagram、X、Bluesky、GitHub）採**相同大小卡片**並列，不將 Email 特別放大為主按鈕。

---

## 6. 後端 API 與 D1 資料庫

- 端點皆設定 `export const prerender = false;`，並驗證 `isAllowedOrigin(request)` 與 `normalizeContentId()`（僅允許 `^(articles|tools|design|photography)/[a-z0-9]+(?:-[a-z0-9]+)*$`）。
- 訪客識別採 `SHA-256(IP + UA + env.HASH_SALT)`，**嚴禁儲存原始 IP**。
- `/api/views/[...id]`：`GET` 讀取統計；`POST` 依 `site.json` 的 `viewDedupeHours`（預設 6 小時）去重計數並順手清理過期紀錄。
- `/api/likes/[...id]`：`GET` 讀取讚數與狀態；`POST` 按讚、`DELETE` 取消按讚，兩者皆以 D1 `meta.changes` 判斷是否實際增減 `counters.likes`（避免並發重複加減，且以 `MAX(0, likes - 1)` 防止負數）。

---

## 7. Cloudflare 資源與安全邊界

### 7.1 已配置資源（`wrangler.jsonc` / Dashboard）

- **主站 Worker**：`zyreny-site` → D1 `zyreny-db-prod`（`d365a4ff-3c3b-4a16-a0e9-9bf6221eaacc`）
- **預覽站 Worker**：`zyreny-preview`（`--env preview`）→ D1 `zyreny-db-preview`（`35d78c0b-2b76-40a5-aa84-10dd48c8d08b`），受 Cloudflare Access 保護（`preview.zyreny.com`）
- **媒體與轉檔**：R2 Bucket `zyreny-assets`（自訂網域 `assets.zyreny.com`）+ Zone Image Transformations
- **後台登入 OAuth**：`sveltia-cms-auth` 綁定 `cms-auth.zyreny.com`（避免與既有 `auth` Worker 衝突）
- **排程重建**：`workers/cron-rebuild/`（Cron `0 * * * *`，檢查 `schedule.json` 後呼叫 Workers Builds Deploy Hook）

### 7.2 嚴格安全紅線

1. **禁止提交機密至 Git**：`public/admin/config.yml` 為公開檔案，**絕對不可填入 R2 `secret_access_key`**；`HASH_SALT`、`DEPLOY_HOOK_URL`、`GITHUB_CLIENT_SECRET` 一律使用 Cloudflare Worker Secrets。
2. **禁止誤動既有線上服務**：在明確進入 M5 正式上線前，**不可修改**目前指向 `zyreny-com.pages.dev` 的 `zyreny.com` 網域，亦**不可動到**帳號內既有的其他 Workers（`acct`、`auth`、`data`、`form`、`resend`、`zye`、`zyreny-pds`、`zyruls`）。
3. **Workers 設定規範**：維持 `wrangler.jsonc` 中的 `observability: { enabled: true, traces: { enabled: true } }`，且 `compatibility_date` 需與已安裝的 `workerd` 相容（目前為 `2026-12-15`）。
4. **未經使用者明確要求，不主動執行 `git push` 或生產環境部署**。

---

## 8. 常用指令與驗證流程

```bash
# 本地開發（預覽模式，含草稿與排程）
npm run dev

# 型別與 Astro 語法檢查（目標：0 errors, 0 warnings）
npm run check

# 正式站完整建置（EXIF + schedule.json + OG 圖 + Astro + Pagefind）
SITE_MODE=production npm run build

# 預覽站完整建置
CLOUDFLARE_ENV=preview SITE_MODE=preview npm run build

# 本地預覽建置結果（含 Miniflare Worker 與 API）
npm run preview
```

### 變更後基本檢查清單

- [ ] `npm run check` 通過且 0 errors。
- [ ] `SITE_MODE=production npm run build` 成功，且確認 `dist/client/` 不含草稿、未來排程內容與 `/substack/*`。
- [ ] 若修改內容 Schema 或 `settings/*.json`，已同步確認 `public/admin/config.yml` 與 Zod 驗證一致。
- [ ] 若修改 `/api/*` 或 `analytics-db.ts`，已在本地 `astro preview` 驗證 API 回應與 D1 狀態。
