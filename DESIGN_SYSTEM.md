# 武道山集（WuDao Mountain Gathering）· 設計系統規範 (`DESIGN_SYSTEM.md`)

> 本文件於視覺定稿並通過 `1440×900` 與 `980×896` 實機驗收後沉澱，為後續全站擴展與子體驗頁面改造的唯一設計基準（Single Source of Truth）。  
> **Figma 設計源文件**：`WuDao Editorial · 宣紙朱砂`（Page 1 設計規範與主組件 / Page 3 四幕五層關鍵幀分鏡）。

---

## 1. 核心視覺方向

融合 **Chartogne-Taillet** 法式建築極簡編輯美學與東方 **「宣紙 · 松煙墨 · 朱砂印泥」** 氣質：
- 以暖宣紙白承托純 Three.js 實時水墨點雲，讓核心三維畫布 `100vw × 100vh` 全屏呼吸；
- 嚴守全站零圓角（`border-radius: 0`）與 `1px` 建築髮絲線語法，徹底消除「畫框套控制台」「厚重卡片」「原生捲軸」與「開發味文字」；
- 僅以一抹陶土朱砂紅 `#C23D2A` 作為唯一焦點色，用於主展示標題、激活刻線、懸停下劃線與左滑軸線。

---

## 2. 色彩變數體系（CSS Variables）

全部定義於 [`src/mountain.css`](src/mountain.css) `:root`，與 Figma Variable Collection `WuDao Editorial · 宣紙朱砂` 1:1 對應：

| Token | Hex / Value | 職責與使用規範 |
| :--- | :--- | :--- |
| `--wd-paper` | `#fdfcf5` | 全站主底色、WebGL 清屏色與四邊宣紙羽化霧色 |
| `--wd-paper-alt` | `#f5f2e8` | 次級溫潤米紙表面（保留提示卡、預備過渡層） |
| `--wd-paper-scrim` | `rgba(253, 252, 245, 0.88)` | 字幕與左側標題護眼宣紙柔霧罩 |
| `--wd-ink` | `#1f281f` | 松煙深墨主字色、2×2 索引標、主髮絲線與游標環 |
| `--wd-ink-secondary` | `#4a5448` | 次級正文、輔助引導與次控件文字 |
| `--wd-ink-muted` | `#737a6e` | 英文眉標、未激活序號與靜謐輔助標註 |
| `--wd-ink-stone` | `#a0a095` | 未激活進度軌與座標軸刻度文字 |
| `--wd-vermilion` | `#c23d2a` | **全站唯一點綴色**：錯落大標題、激活刻線、髮絲下劃線、關閉觸發器與四芒星芒 |
| `--wd-hairline-grid` | `rgba(31, 40, 31, 0.08)` | 座標網格、寬銀幕水平導線與條目微分割線 |
| `--wd-hairline-rule` | `rgba(31, 40, 31, 0.24)` | `32.29vw` 貫通豎軸、標準分割線與引線 |
| `--wd-hairline-strong` | `rgba(31, 40, 31, 0.45)` | 強調刻線與默認下劃線 |

### Three.js 山海總圖四分區松煙粒子色板（`src/mountain/geometry.ts`）
- 深松煙墨 `#161e16`（主峰頂松群、右側險嶺陡壁皴紋）
- 松影深綠 `#2a3a2b`（中段山脊與竹幹）
- 苔青墨灰 `#526550`（左側竹林緩坡與山腰坡地）
- 遠嵐青灰 `#8b9987`（中央 S 形梯紋溪谷與中景山巒）
- 淡墨飛白 `#c8cfc0` → 漸融 `#fdfcf5`（遠景連綿疊嶂與四邊羽化霧）

---

## 3. 字體與排版層級（全站統一正體繁體）

- **中文字體（展示與正文）**：`'Noto Serif TC', 'Songti TC', 'PMingLiU', Georgia, serif`（載入權重 `400 / 500 / 600`）
- **英文字體與序號**：`'Cormorant Garamond', Georgia, serif`（載入 `400 / 500 / 600 / Italic`）
- **全站語系**：`<html lang="zh-Hant">`，保留 `繁 / EN` 即時切換且全部規格與界面 100% 雙語覆蓋。

| 角色 | 字體與規格 |
| :--- | :--- |
| 展示主標題 / 錯落朱砂標題 | `Noto Serif TC` `400`，`clamp(36px, 3.8vw, 56px)`，`line-height: 1.22`，`letter-spacing: 0.20em–0.22em` |
| 全屏索引條目 | `Noto Serif TC` `400`，`clamp(26px, 2.9vw, 42px)`，`letter-spacing: 0.22em` |
| 無框電影字幕 | `Noto Serif TC` `400`，`clamp(17px, 1.55vw, 22px)`，`line-height: 1.55`，`letter-spacing: 0.14em` |
| 古典正文 | `Noto Serif TC` `400`，`14px–16px`，`line-height: 1.75–1.9`，`max-width: 56ch` |
| 角落控件 / 刻線標籤 | `Noto Serif TC` `500`，`12px–13px`，`letter-spacing: 0.18em–0.28em` |
| 英文眉標 / 序號 | `Cormorant Garamond` `600`，`11px–12px`，`letter-spacing: 0.28em–0.34em`，全大寫 |

---

## 4. 五條核心 UI 建築語法

1. **全站零圓角（`border-radius: 0`）**：僅全局游標圓環與 `4px–6px` 狀態圓點使用圓形，所有按鈕、菜單、工具條與圖版皆採銳利零圓角。
2. **角落極簡殼層**：
   - 左上 2×2 疊排 `山集 / 索引`（英文態 `ME / NU`），懸停時四字錯落右移、底線 `scaleX(0)` 收起並自左側滑出 `1px` 朱砂豎線；
   - 右上 `山圖 → | 繁 / EN`，激活語言帶 `1px` 朱砂下劃線；
   - 總圖底緣以極細 `1px` 六段進度軌取代舊版 6 欄厚重底欄。
3. **全屏座標網格索引菜單（`EditorialIndexOverlay.tsx`）**：`A–H` 髮絲網格 + 左 `32.29vw` 貫通軸 + `-90°` 朱砂 `關閉 · CLOSE` + 懸停左滑朱砂橫線，並將「粒子疏密（疏/適中/密）」「靜息模式」「操作說明」收納至底部靜謐條。
4. **招式分鏡 · 無框電影模式（`TrainingPreparation.tsx` / `KendoPreparation.tsx`）**：`100vw × 100vh` 既有 Three.js 畫布直出，僅留頂底 `1px` 寬銀幕水平導線、居中無框字幕、左下輕刻度切換與右下單一朱砂髮絲 CTA，嚴禁內框、原生捲軸與開發味備註。
5. **非對稱雜誌詳頁（`32.2917vw` 貫通軸）**：固定左軸 `壹·貳·參` 章節刻度 + `SPECIFICATIONS · 境地錄` + 軸線交點四芒星芒符 + 右側左右錯落朱砂大標題 + 水平 `1px` 層狀結構表。

---

## 5. 鼠標游標與動效曲線

- **入口開場合頁游標（`MountainEntrance.tsx`）**：保留原版 `96×96px` 反色大正方形游標（`rgba(223, 207, 164, 0.88)` + `1px` 柔邊 + `mix-blend-mode: exclusion`，懸停 `撥雲入山` 時 `scale: 1.055`）。
- **山內全界面游標（`ExplorerCursor.tsx`）**：`30×30px` `1.5px` 松煙墨細圓環 + 下方居中 `EXPLORER`（`Cormorant Garamond 600 11px / 0.34em`），採 `requestAnimationFrame` 指數阻尼跟隨（`42ms`），懸停互動元素時圓環平滑放大至 `1.22×` 並轉朱砂紅；進入遊戲 iframe 與觸控裝置自動隱藏。
- **標準緩動曲線**：`--wd-ease: cubic-bezier(0.22, 1, 0.36, 1)`，下劃線展開統一 `transform-origin: left center; scaleX(0 -> 1)`。

---

## 6. Three.js 粒子紅線（給後續開發者與 AI 代理）

- **《山海總圖》**：必須維持 100% 純 Three.js 粒子點雲（`THREE.Points` + `materials.ts` 著色器），透過屏幕四邊 `smoothstep` 羽化 + 徑向世界距離淡出 + CSS 四邊宣紙霧維持無界漸隱效果，嚴禁使用靜態圖片貼皮。
- **《01–06 招式分鏡》**：嚴禁因 UI 改版觸碰 `MartialFilm`、`SumoFilm`、`BoxingFilm`、`KendoFilm`、`cinemaRig`、`biomechanics` 等既有三維建模與動作邏輯。
