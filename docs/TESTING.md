[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# Testing

Use Windows 11 x64, Node.js 24+, Git, npm and Google Chrome. Run from the source root in a new PowerShell window. Keep this window open for the checks. The temporary paths apply only to this session. The Windows build also builds the standalone HTML. Allow time for the first installation and build to fetch development dependencies.

```powershell
$work = Join-Path (Get-Location) '_workspace'
$env:TEMP = $env:TMP = node --input-type=module -e "import {r6TempRoot} from './scripts/root-containment.mjs'; console.log(r6TempRoot)"
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
$env:npm_config_cache = Join-Path $work 'npm-cache'
$env:ELECTRON_BUILDER_CACHE = Join-Path $work 'builder-cache'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $work 'browsers'
npm ci
.\node_modules\.bin\install-electron.cmd
npm run lint
npm run typecheck
npm test
npm run build:web
npm run build:windows
npm run validate:web
npm run validate:motion
npm run validate:export
npm run validate:single
npm run validate:windows
npm run audit:licenses
npm run validate:phase0-a
npm run validate:phase0-b
```

The export check covers short inputs with a 25 × 25 grid and a 177 × 177 grid exported as a 1379 × 1379 pixel PNG. To sample the animated scenes at multiple points in time, run `npm run validate:export -- --extended` after the web build. This optional check takes longer than the standard run.

After publication, run `npm run validate:phase0-a:live -- --config <path>` with an independently recorded release manifest containing the expected commit and attachment digests. The configuration for v1.1.1 is a historical example.

Browser checks need WebGL 2. Windows runtime validation needs a session that permits launching the portable executable. A successful build alone does not demonstrate an interactive window. See [release validation](RELEASE_VALIDATION.md).

<a id="traditional-chinese"></a>

# 測試

使用 Windows 11 x64、Node.js 24 以上、Git、npm 和 Google Chrome。請在原始碼根目錄開啟新的 PowerShell 視窗，依序執行所有檢查。暫存路徑只套用於這個視窗。建置 Windows 版時會一併建置單檔 HTML。首次安裝和建置需預留時間下載開發相依套件。

```powershell
$work = Join-Path (Get-Location) '_workspace'
$env:TEMP = $env:TMP = node --input-type=module -e "import {r6TempRoot} from './scripts/root-containment.mjs'; console.log(r6TempRoot)"
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
$env:npm_config_cache = Join-Path $work 'npm-cache'
$env:ELECTRON_BUILDER_CACHE = Join-Path $work 'builder-cache'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $work 'browsers'
npm ci
.\node_modules\.bin\install-electron.cmd
npm run lint
npm run typecheck
npm test
npm run build:web
npm run build:windows
npm run validate:web
npm run validate:motion
npm run validate:export
npm run validate:single
npm run validate:windows
npm run audit:licenses
npm run validate:phase0-a
npm run validate:phase0-b
```

匯出測試涵蓋短內容使用的 25 × 25 格，也檢查 177 × 177 格的 QR Code 能否匯出為 1379 × 1379 像素的 PNG。若要在多個時間點擷取動態場景，請在建置網頁版後執行 `npm run validate:export -- --extended`。這項選用的進階檢查比一般測試更耗時。

發布後可執行 `npm run validate:phase0-a:live -- --config <path>`。指定獨立保存的該版發行清單，其中須有預期的提交與附件摘要。v1.1.1 的設定為歷史範例。

瀏覽器測試需要 WebGL 2。Windows 執行測試需要允許啟動可攜式執行檔的工作階段。建置成功無法單獨證明視窗可供操作。參見[發行驗證](RELEASE_VALIDATION.md)。