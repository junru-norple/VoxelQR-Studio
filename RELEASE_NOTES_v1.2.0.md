[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

## Release notes — English

VoxelQR Studio v1.2.0 turns a URL or text into a 3D scene you can explore, scan and save offline. Rotate a tree into view from above and the branches, blossoms and ground line up to form one QR code.

### Highlights

- Five seasonal trees, Sunset and Ocean Waves carry parts of the QR pattern on the 3D models. The pattern follows the camera angle. The three corner markers stay visible from above.
- Pixel Wanderer greets you with a tilt of the head and a flick of the ears. Voxel Kitty shifts its weight with each step and follows through with its tail. Use **Close-up** to follow either character.
- Short text now starts at 25 × 25 modules to include an alignment pattern for angled scans. Larger symbols retain their original size.
- The responsive editor includes theme thumbnails, animation controls and a full-screen view. It clears outdated results when input is invalid. The app checks the QR PNG locally with jsQR before downloading it.

Sakura, Summer Grove, Maple, Ginkgo, Snow Pine, Sunset, Ocean Waves, Pixel Wanderer, and Voxel Kitty.

### Download

**[Download the Windows and Web ZIP](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.0/VoxelQR-Studio-v1.2.0.zip)** · [SHA-256 checksum](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.0/VoxelQR-Studio-v1.2.0.zip.sha256) · [Release page](https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.0)

Under **Assets**, choose `VoxelQR-Studio-v1.2.0.zip` and `VoxelQR-Studio-v1.2.0.zip.sha256`. GitHub’s “Source code” archives contain the source files only.

Compare the SHA-256 digest with the output of `Get-FileHash .\VoxelQR-Studio-v1.2.0.zip -Algorithm SHA256` in PowerShell. Extract the ZIP before opening either file.

- On Windows 11 x64, double-click VoxelQR-Studio.exe.
- In a current Chromium browser, open VoxelQR-Studio-Web.html.

Both work offline without an account, installation or development server.

### Known limitations

Use WebGL 2 with hardware acceleration. Long inputs produce denser codes. Focus, reflections, viewing angle, screen size and the scanner app affect recognition. Enlarge the code and test with the intended phone before distributing it. The portable EXE is unsigned and Windows may show a reputation warning.

<a id="traditional-chinese"></a>

## 發行說明 — 繁體中文

VoxelQR Studio v1.2.0 把網址或文字變成能離線探索、掃描和儲存的 3D 場景。從側面看見樹枝和花朵，轉到正上方，它們便和地面拼成同一個 QR Code。

### 重點

- 五種季節樹木、日落與海浪都在模型表面承載部分 QR 圖案。圖案隨鏡頭角度逐漸顯現，俯視時保留三個清楚的角落定位標記。
- 像素旅兔會歪頭打招呼、輕動耳朵，Voxel Kitty 走路時會轉移重心，尾巴跟著步伐擺動。選「主角特寫」就能跟著牠們看。
- 短文字改用至少 25 × 25 格的 QR Code，增加一個對位圖案協助斜角辨識。較大的碼維持原有尺寸。
- 介面會配合螢幕寬度調整，支援主題縮圖、暫停動畫和全螢幕。輸入無效時會清除舊結果。下載 QR 圖前，程式會先在本機用 jsQR 解碼核對。

櫻花、盛夏綠蔭、楓葉、銀杏、雪松、日落、海浪、像素旅兔及 Voxel Kitty。

### 下載

**[下載 Windows 與網頁版 ZIP](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.0/VoxelQR-Studio-v1.2.0.zip)** · [SHA-256 校驗檔](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.0/VoxelQR-Studio-v1.2.0.zip.sha256) · [發行頁面](https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.0)

在 **Assets** 下載 `VoxelQR-Studio-v1.2.0.zip` 和 `VoxelQR-Studio-v1.2.0.zip.sha256`。GitHub 自動產生的「Source code」壓縮檔只含原始碼。

在下載資料夾開啟 PowerShell，執行 `Get-FileHash .\VoxelQR-Studio-v1.2.0.zip -Algorithm SHA256`，與 .sha256 內容比對。解壓縮後擇一開啟。

- Windows 11 x64 可雙擊 VoxelQR-Studio.exe。
- 使用新版 Chromium 系列瀏覽器開啟 VoxelQR-Studio-Web.html。

兩種方式都能離線使用，無需帳號、安裝或開發伺服器。

### 已知限制

建議使用支援 WebGL 2 並啟用硬體加速的環境。內容愈長，碼點愈密。對焦、反光、觀看角度、螢幕尺寸與掃描軟體都可能影響辨識。分享前請放大並用預計使用的手機實測。可攜式 EXE 未簽章，Windows 可能顯示信譽提示。