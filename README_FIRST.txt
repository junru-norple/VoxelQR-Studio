English | 繁體中文

VoxelQR Studio 1.2.1 — English

Open https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.1 and select VoxelQR-Studio-v1.2.1.zip and VoxelQR-Studio-v1.2.1.zip.sha256 under Assets. GitHub’s “Source code” archives include the source files and the web-dist folder. They omit the portable EXE and the standalone offline HTML file.

Open PowerShell in the download folder. Compare the digest in the .sha256 file with the output of Get-FileHash .\VoxelQR-Studio-v1.2.1.zip -Algorithm SHA256. If the digests match, extract the entire ZIP before opening either file.

- On Windows 11 x64, double-click VoxelQR-Studio.exe.
- In a current Chromium browser, open VoxelQR-Studio-Web.html.

Both work offline without an account, installation or development server. Select EN for English or 繁中 for Traditional Chinese in the upper right.

Sakura, Summer Grove, Maple, Ginkgo, Snow Pine, Sunset, Ocean Waves, Pixel Wanderer, and Voxel Kitty.

1. Choose URL or Text. Enter your content and check Encoded as. URL mode adds https:// when no scheme with :// is present.
2. Select a theme. In Overview, drag to rotate, right-drag to pan and scroll to zoom. Use Fit view after moving the camera.
3. Select Top-down scan and wait until the camera stops. Keep all four margins in view. Check the decoded content before opening any link.
4. Download QR code saves a verified PNG. The image starts at 1001 × 1001 pixels and grows to 1379 × 1379 for the densest codes. If verification fails, shorten the content and try again. Save scene captures the current angle for illustration. A side view may be unreadable.
5. At window widths of 800 pixels or less, select Edit content in Top-down scan to return to Overview, then select Save scene.

Use WebGL 2 with hardware acceleration. Long inputs produce denser codes. Focus, reflections, viewing angle, screen size and the scanner app affect recognition. Enlarge the code and test with the intended phone before distributing it. The portable EXE is unsigned and Windows may show a reputation warning.

VoxelQR Studio was independently implemented. Its living 3D QR presentation and interaction polish were informed at a design- and behavior-reference level by Enzo Manuel Mangano's public Cherry Blossom post (https://x.com/reactiive_/status/2040511285998313827) and the enzomanuelmangano/demos (https://github.com/enzomanuelmangano/demos) project. No source code, components, assets, shaders, constants, or interface from that upstream project are included in VoxelQR Studio. The upstream demos project uses its own custom Software License Agreement and retains Copyright © 2024 Enzo Manuel Mangano. All rights reserved.

VoxelQR Studio 1.2.1 — 繁體中文

開啟 https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.1，在 Assets 下載 VoxelQR-Studio-v1.2.1.zip 與 VoxelQR-Studio-v1.2.1.zip.sha256。GitHub 自動產生的「Source code」壓縮檔含專案原始碼和 web-dist 資料夾，不含可攜式 EXE 與離線單檔 HTML。

在下載資料夾開啟 PowerShell，執行 Get-FileHash .\VoxelQR-Studio-v1.2.1.zip -Algorithm SHA256，與 .sha256 檔中的雜湊值比對。確認相符後，完整解壓縮再擇一開啟。

- Windows 11 x64 可雙擊 VoxelQR-Studio.exe。
- 使用新版 Chromium 系列瀏覽器開啟 VoxelQR-Studio-Web.html。

兩種方式都能離線使用，無需帳號、安裝或開發伺服器。按右上角的「EN」切換至英文，或按「繁中」切換至繁體中文。

櫻花、盛夏綠蔭、楓葉、銀杏、雪松、日落、海浪、像素旅兔及 Voxel Kitty。

1. 選「網址」或「文字」，輸入後核對「實際寫入」。網址模式會在沒有含 :// 的協定時補上 https://。
2. 選擇主題。在「庭園全景」用左鍵拖曳旋轉、右鍵拖曳平移、滾輪縮放。移動鏡頭後可按「重設視角」。
3. 選「俯視掃描」，等鏡頭停穩，讓手機畫面包含四周留白。開啟連結前請先核對讀到的內容。
4. 「下載 QR 圖」會儲存通過解碼核對的 PNG。圖片最小為 1001 × 1001 像素，最密集的碼會放大到 1379 × 1379 像素。若核對失敗，請縮短內容重試。「儲存場景圖」會擷取目前視角供展示，側面圖可能無法掃描。
5. 視窗寬度不超過 800 像素時，在「俯視掃描」按「編輯內容」回到「庭園全景」，再按「儲存場景圖」。

建議使用支援 WebGL 2 並啟用硬體加速的環境。內容愈長，碼點愈密。對焦、反光、觀看角度、螢幕尺寸與掃描軟體都可能影響辨識。分享前請放大並用預計使用的手機實測。可攜式 EXE 未簽章，Windows 可能顯示信譽提示。

VoxelQR Studio 為獨立實作。產品的動態 3D QR 呈現與互動細節，曾以 Enzo Manuel Mangano 公開的 Cherry Blossom 貼文 (https://x.com/reactiive_/status/2040511285998313827) 與 enzomanuelmangano/demos (https://github.com/enzomanuelmangano/demos) 專案作為設計及行為層級參考。本專案未包含該上游專案的原始碼、元件、素材、著色器、常數或介面。上游 demos 使用自訂 Software License Agreement，並保留 Copyright © 2024 Enzo Manuel Mangano. All rights reserved.