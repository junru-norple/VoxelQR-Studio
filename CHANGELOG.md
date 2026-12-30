[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# Changelog

## 1.2.1 — ZIP compatibility, export checks and download guidance

- The release ZIP uses forward slashes in folder paths so extraction tools can keep the offline instructions and screenshots together.
- The export tests now check both ends of the size range, from a 25 × 25 grid for short inputs to a 177 × 177 grid exported as a 1379 × 1379 pixel PNG.
- The download instructions identify the portable package and explain how to save a scene on a narrow screen.

## 1.2.0 — integrated landscapes and verified QR downloads

- Five seasonal trees, Sunset and Ocean Waves carry parts of the QR pattern on the 3D models. The pattern follows the camera angle. The three corner markers stay visible from above.
- Pixel Wanderer greets you with a tilt of the head and a flick of the ears. Voxel Kitty shifts its weight with each step and follows through with its tail. Use **Close-up** to follow either character.
- Short text now starts at 25 × 25 modules to include an alignment pattern for angled scans. Larger symbols retain their original size.
- The responsive editor includes theme thumbnails, animation controls and a full-screen view. It clears outdated results when input is invalid. The app checks the QR PNG locally with jsQR before downloading it.

## 1.1.1 — documentation, localization, and public presentation

- Refined the public character-scale descriptions for clear, accurate product guidance.
- Restored the canonical theme names: Sakura, Summer Grove, Maple, Ginkgo, Snow Pine, Sunset, Ocean Waves, Pixel Wanderer, and Voxel Kitty.
- Completed Traditional Chinese localization for both workflow steps, all nine theme names and descriptions, controls, hints, and status text while preserving a fully English interface in English mode.
- Added six locale-matched screenshots captured from VoxelQR Studio v1.1.1: English and Traditional Chinese Pixel Wanderer scenes, Voxel Kitty scenes, and top-down Scan views.
- Added documentation checks for locale pairing, image provenance and rendering, public-copy accuracy, bilingual equivalence, links, anchors, and PC-01 through PC-15.
- Product mechanics are unchanged from v1.1.0. Character models, motion, QR generation, Scan behavior, camera controls, export, and offline operation remain the same.
- Updated package metadata and build paths to version 1.1.1. No direct or transitive dependency was added or upgraded.

Pixel Wanderer is a compact chibi character that scales proportionally with the QR board. In the standard Explore reference view, Voxel Kitty occupies about 8% of the board and scales proportionally as the QR matrix grows.

## 1.1.0

- Added the ninth theme, Voxel Kitty: an original orange-gold 3D cat with a visible face, body depth, short legs, and a separate raised tail.
- Added non-periodic natural exploration driven by a per-launch cryptographic seed, high-level actions, smooth turning, board-safe movement, visitation history, and deterministic verification replay.
- Preserved the complete Kitty movement state across Explore → Scan → Explore while hiding Kitty and its shadow in Scan.
- Re-authored Pixel Wanderer as a compact rounded chibi rabbit with two ears, facial features, four limbs, body depth, a complete neck scarf, side knot, and two short scarf tails.
- Preserved same-scene QR rendering, top-down export, camera controls, offline Web and Windows operation, particles, and all original themes.

## 1.0.0 — initial public release

- Released eight animated 3D voxel QR themes with live input, same-scene top-down Scan, export, responsive layout, English and Traditional Chinese interface support, offline single-file Web, and portable Windows entry points.
- Established the MIT license, third-party notices, upstream design-reference acknowledgement, privacy boundary, QR decode checks, and public release layout.

<a id="traditional-chinese"></a>

# 變更紀錄

## 1.2.1 — ZIP 相容性、匯出測試與下載說明

- 發行 ZIP 改用正斜線分隔資料夾路徑，方便不同解壓縮工具還原離線說明與截圖的目錄結構。
- 匯出測試已將短內容的預期尺寸修正為 25 × 25 格，並新增最大尺寸測試，檢查 177 × 177 格的 QR Code 能否匯出為 1379 × 1379 像素的 PNG。
- 下載說明標明可攜版檔名，並補充窄螢幕上的場景圖儲存步驟。

## 1.2.0 — 場景融合與 QR 下載驗證

- 五種季節樹木、日落與海浪都在模型表面承載部分 QR 圖案。圖案隨鏡頭角度逐漸顯現，俯視時保留三個清楚的角落定位標記。
- 像素旅兔會歪頭打招呼、輕動耳朵，Voxel Kitty 走路時會轉移重心，尾巴跟著步伐擺動。選「主角特寫」就能跟著牠們看。
- 短文字改用至少 25 × 25 格的 QR Code，增加一個對位圖案協助斜角辨識。較大的碼維持原有尺寸。
- 介面會配合螢幕寬度調整，支援主題縮圖、暫停動畫和全螢幕。輸入無效時會清除舊結果。下載 QR 圖前，程式會先在本機用 jsQR 解碼核對。

## 1.1.1 — 文件、本地化與公開展示

- 調整公開文件中的角色尺寸說明，使產品介紹更清楚、準確。
- 恢復正式主題名稱：櫻花、盛夏綠蔭、楓葉、銀杏、雪松、日落、海浪、像素旅兔及 Voxel Kitty。
- 補齊繁中模式的兩個操作步驟、九個主題名稱與描述、控制項、提示及狀態文字；英文模式仍維持完整英文。
- 以 VoxelQR Studio v1.1.1 實際擷取的六張語系相符展示圖，分別提供英文與繁中的像素旅兔場景、Voxel Kitty 場景及俯視掃描畫面。
- 新增文件檢查，涵蓋語系配對、圖片來源與實際載入、公開敘述準確性、雙語語意對等、連結、錨點，以及 PC-01～PC-15。
- 產品機制與 v1.1.0 相同；角色模型、動態、QR 產生、掃描行為、相機控制、匯出及離線操作均維持不變。
- 封裝中繼資料與建置路徑更新為 1.1.1；沒有新增或升級任何直接或傳遞依賴。

像素旅兔採用小巧的可愛比例，並會隨 QR 底板同比例縮放。在標準探索參考視角下，體素小貓約佔底板的 8%，也會隨 QR 矩陣增大而同比例放大。

## 1.1.0

- 新增第九個主題 Voxel Kitty：原創橘金配色 3D 小貓，具有可辨識的臉部、身體深度、短腿及與身體分離的翹尾。
- 新增非週期性的自然探索：每次啟動建立加密工作階段種子，配合高階動作、平滑轉向、底板安全移動、造訪歷史及可重現的驗證流程。
- 在探索場景 → 俯視掃描 → 探索場景的流程中保留完整小貓動態狀態，並在掃描時隱藏小貓與陰影。
- 重新製作像素旅兔，使其成為小巧、圓潤的可愛比例兔子，具備雙耳、五官、四肢、身體厚度、完整環頸圍巾、側結及兩條短圍巾尾端。
- 保留同場景 QR 呈現、俯視匯出、相機控制、離線 Web 與 Windows 操作、粒子，以及所有原有主題。

## 1.0.0 — 首次公開發行

- 發行八種動態 3D 體素 QR 主題，包含即時輸入、同場景俯視掃描、匯出、響應式版面、英文與繁中介面、離線單檔 Web，以及可攜式 Windows 入口。
- 建立 MIT 授權、第三方聲明、上游設計參考致謝、隱私邊界、QR 解碼檢查及公開發行版面。