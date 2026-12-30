[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

## Release notes — English

VoxelQR Studio v1.2.1 turns a URL or text into a 3D scene you can explore, scan and save offline. Rotate a tree into view from above and the branches, blossoms and ground line up to form one QR code.

### Changes in this patch

- The release ZIP uses forward slashes in folder paths so extraction tools can keep the offline instructions and screenshots together.
- The export tests now check both ends of the size range, from a 25 × 25 grid for short inputs to a 177 × 177 grid exported as a 1379 × 1379 pixel PNG.
- The download instructions identify the portable package and explain how to save a scene on a narrow screen.

The nine animated themes and QR generation are unchanged.

Sakura, Summer Grove, Maple, Ginkgo, Snow Pine, Sunset, Ocean Waves, Pixel Wanderer, and Voxel Kitty.

### Download

**[Download the Windows and Web ZIP](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip)** · [SHA-256 checksum](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip.sha256) · [Release page](https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.1)

Under **Assets**, choose `VoxelQR-Studio-v1.2.1.zip` and `VoxelQR-Studio-v1.2.1.zip.sha256`. GitHub’s “Source code” archives include the source files and the web-dist folder. They omit the portable EXE and the standalone offline HTML file.

Open PowerShell in the download folder. Compare the digest in the .sha256 file with the output of `Get-FileHash .\VoxelQR-Studio-v1.2.1.zip -Algorithm SHA256`. If the digests match, extract the entire ZIP before opening either file.

- On Windows 11 x64, double-click VoxelQR-Studio.exe.
- In a current Chromium browser, open VoxelQR-Studio-Web.html.

Both work offline without an account, installation or development server. Select EN for English or 繁中 for Traditional Chinese in the upper right.

At window widths of 800 pixels or less, select Edit content in Top-down scan to return to Overview, then select Save scene.

### Known limitations

Use WebGL 2 with hardware acceleration. Long inputs produce denser codes. Focus, reflections, viewing angle, screen size and the scanner app affect recognition. Enlarge the code and test with the intended phone before distributing it. The portable EXE is unsigned and Windows may show a reputation warning.

<a id="traditional-chinese"></a>

## 發行說明 — 繁體中文

VoxelQR Studio v1.2.1 把網址或文字變成能離線探索、掃描和儲存的 3D 場景。從側面看見樹枝和花朵，轉到正上方，它們便和地面拼成同一個 QR Code。

### 本次修正

- 發行 ZIP 改用正斜線分隔資料夾路徑，方便不同解壓縮工具還原離線說明與截圖的目錄結構。
- 匯出測試已將短內容的預期尺寸修正為 25 × 25 格，並新增最大尺寸測試，檢查 177 × 177 格的 QR Code 能否匯出為 1379 × 1379 像素的 PNG。
- 下載說明標明可攜版檔名，並補充窄螢幕上的場景圖儲存步驟。

九種動態主題與 QR Code 產生方式維持不變。

櫻花、盛夏綠蔭、楓葉、銀杏、雪松、日落、海浪、像素旅兔及 Voxel Kitty。

### 下載

**[下載 Windows 與網頁版 ZIP](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip)** · [SHA-256 校驗檔](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip.sha256) · [發行頁面](https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.1)

在 **Assets** 下載 `VoxelQR-Studio-v1.2.1.zip` 和 `VoxelQR-Studio-v1.2.1.zip.sha256`。GitHub 自動產生的「Source code」壓縮檔含專案原始碼和 web-dist 資料夾，不含可攜式 EXE 與離線單檔 HTML。

在下載資料夾開啟 PowerShell，執行 `Get-FileHash .\VoxelQR-Studio-v1.2.1.zip -Algorithm SHA256`，與 .sha256 檔中的雜湊值比對。確認相符後，完整解壓縮再擇一開啟。

- Windows 11 x64 可雙擊 VoxelQR-Studio.exe。
- 使用新版 Chromium 系列瀏覽器開啟 VoxelQR-Studio-Web.html。

兩種方式都能離線使用，無需帳號、安裝或開發伺服器。按右上角的「EN」切換至英文，或按「繁中」切換至繁體中文。

視窗寬度不超過 800 像素時，在「俯視掃描」按「編輯內容」回到「庭園全景」，再按「儲存場景圖」。

### 已知限制

建議使用支援 WebGL 2 並啟用硬體加速的環境。內容愈長，碼點愈密。對焦、反光、觀看角度、螢幕尺寸與掃描軟體都可能影響辨識。分享前請放大並用預計使用的手機實測。可攜式 EXE 未簽章，Windows 可能顯示信譽提示。