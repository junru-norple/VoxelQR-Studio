[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# VoxelQR Studio 1.2.1

VoxelQR Studio v1.2.1 turns a URL or text into a 3D scene you can explore, scan and save offline. Rotate a tree into view from above and the branches, blossoms and ground line up to form one QR code.

![Pixel Wanderer in close-up](docs/assets/v1.2.1/pixel-wanderer-scene.en.png)

## Download and run

**[Download the Windows and Web ZIP](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip)** · [SHA-256 checksum](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip.sha256) · [Release page](https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.1)

Under **Assets**, choose `VoxelQR-Studio-v1.2.1.zip` and `VoxelQR-Studio-v1.2.1.zip.sha256`. GitHub’s “Source code” archives include the source files and the web-dist folder. They omit the portable EXE and the standalone offline HTML file.

Open PowerShell in the download folder. Compare the digest in the .sha256 file with the output of `Get-FileHash .\VoxelQR-Studio-v1.2.1.zip -Algorithm SHA256`. If the digests match, extract the entire ZIP before opening either file.

- On Windows 11 x64, double-click VoxelQR-Studio.exe.
- In a current Chromium browser, open VoxelQR-Studio-Web.html.

Both work offline without an account, installation or development server. Select EN for English or 繁中 for Traditional Chinese in the upper right.

## What changed in 1.2.1

- The release ZIP uses forward slashes in folder paths so extraction tools can keep the offline instructions and screenshots together.
- The export tests now check both ends of the size range, from a 25 × 25 grid for short inputs to a 177 × 177 grid exported as a 1379 × 1379 pixel PNG.
- The download instructions identify the portable package and explain how to save a scene on a narrow screen.

## How the scenes work

- Five seasonal trees, Sunset and Ocean Waves carry parts of the QR pattern on the 3D models. The pattern follows the camera angle. The three corner markers stay visible from above.
- Pixel Wanderer greets you with a tilt of the head and a flick of the ears. Voxel Kitty shifts its weight with each step and follows through with its tail. Use **Close-up** to follow either character.
- Short text starts at 25 × 25 modules to include an alignment pattern for angled scans. Larger symbols retain their original size.
- The responsive editor includes theme thumbnails, animation controls and a full-screen view. It clears outdated results when input is invalid. The app checks the QR PNG locally with jsQR before downloading it.

## Nine animated themes

Sakura, Summer Grove, Maple, Ginkgo, Snow Pine, Sunset, Ocean Waves, Pixel Wanderer, and Voxel Kitty.

![Voxel Kitty in close-up](docs/assets/v1.2.1/voxel-kitty-scene.en.png)

## Controls and export

1. Choose **URL** or **Text**. Enter your content and check **Encoded as**. URL mode adds https:// when no scheme with :// is present.
2. Select a theme. In **Overview**, drag to rotate, right-drag to pan and scroll to zoom. Use **Fit view** after moving the camera.
3. Select **Top-down scan** and wait until the camera stops. Keep all four margins in view. Check the decoded content before opening any link.
4. **Download QR code** saves a verified PNG. The image starts at 1001 × 1001 pixels and grows to 1379 × 1379 for the densest codes. If verification fails, shorten the content and try again. **Save scene** captures the current angle for illustration. A side view may be unreadable.
5. At window widths of 800 pixels or less, select **Edit content** in **Top-down scan** to return to **Overview**, then select **Save scene**.

![Top-down scan of Sakura with a sample URL](docs/assets/v1.2.1/scan-view.en.png)

## Known limitations

Use WebGL 2 with hardware acceleration. Long inputs produce denser codes. Focus, reflections, viewing angle, screen size and the scanner app affect recognition. Enlarge the code and test with the intended phone before distributing it. The portable EXE is unsigned and Windows may show a reputation warning.

## Development

Use Node.js 24+, Git, npm, Google Chrome and Windows 11 x64 for the portable build. Use one PowerShell session from the source root so the temporary paths apply to both blocks. Stop the development server with Ctrl+C before running the second block.

```powershell
$work = Join-Path (Get-Location) '_workspace'
$env:TEMP = $env:TMP = node --input-type=module -e "import {r6TempRoot} from './scripts/root-containment.mjs'; console.log(r6TempRoot)"
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
$env:npm_config_cache = Join-Path $work 'npm-cache'
$env:ELECTRON_BUILDER_CACHE = Join-Path $work 'builder-cache'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $work 'browsers'
npm ci
.\node_modules\.bin\install-electron.cmd
npm run dev
```

```powershell
npm run lint
npm run typecheck
npm test
npm run build:web
npm run build:windows
npm run validate:docs
npm run audit:licenses
```

[Release notes](RELEASE_NOTES_v1.2.1.md) · [Testing](docs/TESTING.md) · [QR pipeline](docs/QR_PIPELINE.md) · [MIT](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Acknowledgements

VoxelQR Studio was independently implemented. Its living 3D QR presentation and interaction polish were informed at a design- and behavior-reference level by Enzo Manuel Mangano's public [Cherry Blossom post](https://x.com/reactiive_/status/2040511285998313827) and the [enzomanuelmangano/demos](https://github.com/enzomanuelmangano/demos) project. No source code, components, assets, shaders, constants, or interface from that upstream project are included in VoxelQR Studio. The upstream `demos` project uses its own custom Software License Agreement and retains `Copyright © 2024 Enzo Manuel Mangano. All rights reserved.`

<a id="traditional-chinese"></a>

# VoxelQR Studio 1.2.1

VoxelQR Studio v1.2.1 把網址或文字變成能離線探索、掃描和儲存的 3D 場景。從側面看見樹枝和花朵，轉到正上方，它們便和地面拼成同一個 QR Code。

![像素旅兔的主角特寫](docs/assets/v1.2.1/pixel-wanderer-scene.zh-TW.png)

## 下載與執行

**[下載 Windows 與網頁版 ZIP](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip)** · [SHA-256 校驗檔](https://github.com/junru-norple/VoxelQR-Studio/releases/download/v1.2.1/VoxelQR-Studio-v1.2.1.zip.sha256) · [發行頁面](https://github.com/junru-norple/VoxelQR-Studio/releases/tag/v1.2.1)

在 **Assets** 下載 `VoxelQR-Studio-v1.2.1.zip` 和 `VoxelQR-Studio-v1.2.1.zip.sha256`。GitHub 自動產生的「Source code」壓縮檔含專案原始碼和 web-dist 資料夾，不含可攜式 EXE 與離線單檔 HTML。

在下載資料夾開啟 PowerShell，執行 `Get-FileHash .\VoxelQR-Studio-v1.2.1.zip -Algorithm SHA256`，與 .sha256 檔中的雜湊值比對。確認相符後，完整解壓縮再擇一開啟。

- Windows 11 x64 可雙擊 VoxelQR-Studio.exe。
- 使用新版 Chromium 系列瀏覽器開啟 VoxelQR-Studio-Web.html。

兩種方式都能離線使用，無需帳號、安裝或開發伺服器。按右上角的「EN」切換至英文，或按「繁中」切換至繁體中文。

## 1.2.1 更新重點

- 發行 ZIP 改用正斜線分隔資料夾路徑，方便不同解壓縮工具還原離線說明與截圖的目錄結構。
- 匯出測試已將短內容的預期尺寸修正為 25 × 25 格，並新增最大尺寸測試，檢查 177 × 177 格的 QR Code 能否匯出為 1379 × 1379 像素的 PNG。
- 下載說明標明可攜版檔名，並補充窄螢幕上的場景圖儲存步驟。

## 場景特色

- 五種季節樹木、日落與海浪都在模型表面承載部分 QR 圖案。圖案隨鏡頭角度逐漸顯現，俯視時保留三個清楚的角落定位標記。
- 像素旅兔會歪頭打招呼、輕動耳朵，Voxel Kitty 走路時會轉移重心，尾巴跟著步伐擺動。選「主角特寫」就能跟著牠們看。
- 短文字使用至少 25 × 25 格的 QR Code，增加一個對位圖案協助斜角辨識。較大的碼維持原有尺寸。
- 介面會配合螢幕寬度調整，支援主題縮圖、暫停動畫和全螢幕。輸入無效時會清除舊結果。下載 QR 圖前，程式會先在本機用 jsQR 解碼核對。

## 九種動態主題

櫻花、盛夏綠蔭、楓葉、銀杏、雪松、日落、海浪、像素旅兔及 Voxel Kitty。

![Voxel Kitty 的主角特寫](docs/assets/v1.2.1/voxel-kitty-scene.zh-TW.png)

## 操作與匯出

1. 選「網址」或「文字」，輸入後核對「實際寫入」。網址模式會在沒有含 :// 的協定時補上 https://。
2. 選擇主題。在「庭園全景」用左鍵拖曳旋轉、右鍵拖曳平移、滾輪縮放。移動鏡頭後可按「重設視角」。
3. 選「俯視掃描」，等鏡頭停穩，讓手機畫面包含四周留白。開啟連結前請先核對讀到的內容。
4. 「下載 QR 圖」會儲存通過解碼核對的 PNG。圖片最小為 1001 × 1001 像素，最密集的碼會放大到 1379 × 1379 像素。若核對失敗，請縮短內容重試。「儲存場景圖」會擷取目前視角供展示，側面圖可能無法掃描。
5. 視窗寬度不超過 800 像素時，在「俯視掃描」按「編輯內容」回到「庭園全景」，再按「儲存場景圖」。

![使用示範網址的櫻花俯視掃描畫面](docs/assets/v1.2.1/scan-view.zh-TW.png)

## 已知限制

建議使用支援 WebGL 2 並啟用硬體加速的環境。內容愈長，碼點愈密。對焦、反光、觀看角度、螢幕尺寸與掃描軟體都可能影響辨識。分享前請放大並用預計使用的手機實測。可攜式 EXE 未簽章，Windows 可能顯示信譽提示。

## 開發

使用 Node.js 24 以上版本、Git、npm、Google Chrome，建置可攜版需 Windows 11 x64。在原始碼根目錄開啟 PowerShell，用同一個視窗執行兩組指令，讓暫存路徑設定持續生效。先按 Ctrl+C 停止開發伺服器，再執行第二組指令。

```powershell
$work = Join-Path (Get-Location) '_workspace'
$env:TEMP = $env:TMP = node --input-type=module -e "import {r6TempRoot} from './scripts/root-containment.mjs'; console.log(r6TempRoot)"
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
$env:npm_config_cache = Join-Path $work 'npm-cache'
$env:ELECTRON_BUILDER_CACHE = Join-Path $work 'builder-cache'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $work 'browsers'
npm ci
.\node_modules\.bin\install-electron.cmd
npm run dev
```

```powershell
npm run lint
npm run typecheck
npm test
npm run build:web
npm run build:windows
npm run validate:docs
npm run audit:licenses
```

[發行說明](RELEASE_NOTES_v1.2.1.md) · [測試](docs/TESTING.md) · [QR 流程](docs/QR_PIPELINE.md) · [MIT](LICENSE) · [第三方聲明](THIRD_PARTY_NOTICES.md)

## 致謝與來源關係

VoxelQR Studio 為獨立實作。產品的動態 3D QR 呈現與互動細節，曾以 Enzo Manuel Mangano 公開的 [Cherry Blossom 貼文](https://x.com/reactiive_/status/2040511285998313827) 與 [enzomanuelmangano/demos](https://github.com/enzomanuelmangano/demos) 專案作為設計及行為層級參考。本專案未包含該上游專案的原始碼、元件、素材、著色器、常數或介面。上游 `demos` 使用自訂 Software License Agreement，並保留 `Copyright © 2024 Enzo Manuel Mangano. All rights reserved.`