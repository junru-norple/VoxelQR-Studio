[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# Testing

Use Windows 11 x64, Node.js 24+, npm and Google Chrome. Run from the source root. The Windows build also builds the standalone HTML. Allow time for the first installation and build to fetch development dependencies.

```powershell
npm ci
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

After publication, run `npm run validate:phase0-a:live -- --config <path>` with an independently recorded release manifest containing the expected commit and attachment digests. The configuration for v1.1.1 is a historical example.

Browser checks need WebGL 2. Windows runtime validation needs a session that permits launching the portable executable. A successful build alone does not demonstrate an interactive window. See [release validation](RELEASE_VALIDATION.md).

<a id="traditional-chinese"></a>

# 測試

使用 Windows 11 x64、Node.js 24 以上、npm 和 Google Chrome。在原始碼根目錄執行。建置 Windows 版時會一併建置單檔 HTML。首次安裝和建置需預留時間下載開發相依套件。

```powershell
npm ci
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

發布後可執行 `npm run validate:phase0-a:live -- --config <path>`。指定獨立保存的該版發行清單，其中須有預期的提交與附件摘要。v1.1.1 的設定為歷史範例。

瀏覽器測試需要 WebGL 2。Windows 執行測試需要允許啟動可攜式執行檔的工作階段。建置成功無法單獨證明視窗可供操作。參見[發行驗證](RELEASE_VALIDATION.md)。