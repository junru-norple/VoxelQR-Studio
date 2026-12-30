[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# Third-party notices — v1.2.0

VoxelQR Studio's source is MIT licensed. Runtime licenses were checked on 2026-12-30. VoxelQR Studio bundles jsQR to verify exported images locally.

[Bundled license texts](#license-texts) · [jsQR license](jsQR-LICENSE.txt)

## Direct runtime components

| Component | Version | License | Upstream |
|---|---:|---|---|
| jsQR | 1.4.0 | Apache-2.0 | https://github.com/cozmo/jsQR · jsQR-LICENSE.txt |
| Three.js | 0.180.0 | MIT | https://github.com/mrdoob/three.js |
| node-qrcode | 1.5.4 | MIT | https://github.com/soldair/node-qrcode |
| Electron | 43.4.1 | MIT | https://github.com/electron/electron |

Electron redistributes Chromium, Node.js, FFmpeg, and related components. Their full notices are included in the Electron distribution as `LICENSE.electron.txt` and `LICENSES.chromium.html`.

## Design-reference acknowledgement (not a bundled dependency)

VoxelQR Studio was independently implemented. Enzo Manuel Mangano's public [Cherry Blossom post](https://x.com/reactiive_/status/2040511285998313827) and [enzomanuelmangano/demos](https://github.com/enzomanuelmangano/demos) project were consulted only as design- and behavior-level references for a polished, living 3D QR presentation. No upstream source code, components, assets, shaders, constants, or UI are included or redistributed here.

The upstream `demos` repository is governed by its own custom Software License Agreement, which restricts redistribution of its code, and states: `Copyright © 2024 Enzo Manuel Mangano. All rights reserved.` That upstream agreement does not replace VoxelQR Studio's MIT license because upstream code is not part of this project.

## node-qrcode production dependency closure

The bundled QR package resolves the following permissive dependencies: dijkstrajs 1.0.3 (MIT), pngjs 5.0.0 (MIT), yargs 15.4.1 (MIT), cliui 6.0.0 (ISC), string-width 4.2.3 (MIT), strip-ansi 6.0.1 (MIT), ansi-regex 5.0.1 (MIT), wrap-ansi 6.2.0 (MIT), ansi-styles 4.3.0 (MIT), color-convert 2.0.1 (MIT), color-name 1.1.4 (MIT), decamelize 1.2.0 (MIT), find-up 4.1.0 (MIT), locate-path 5.0.0 (MIT), p-locate 4.1.0 (MIT), p-limit 2.3.0 (MIT), p-try 2.2.0 (MIT), path-exists 4.0.0 (MIT), get-caller-file 2.0.5 (ISC), require-directory 2.1.1 (MIT), require-main-filename 2.0.0 (ISC), set-blocking 2.0.0 (ISC), emoji-regex 8.0.0 (MIT), is-fullwidth-code-point 3.0.0 (MIT), which-module 2.0.1 (ISC), y18n 4.0.3 (ISC), yargs-parser 18.1.3 (ISC), and camelcase 5.3.1 (MIT).

The scenes and characters are generated procedurally. Rendering uses Three.js and its built-in shaders. Three.js includes Mapbox Earcut 3.0.1 for polygon triangulation. No separate third-party illustrations, fonts, models or audio files are bundled.

<a id="traditional-chinese"></a>

# 第三方聲明 — v1.2.0

VoxelQR Studio 原始碼採 MIT 授權。執行階段授權已於 2026-12-30 核對。程式內含 jsQR，在本機驗證匯出圖片。

[隨附授權原文](#license-texts) · [jsQR 授權](jsQR-LICENSE.txt)

## 直接執行階段元件

| 元件 | 版本 | 授權 | 上游 |
|---|---:|---|---|
| jsQR | 1.4.0 | Apache-2.0 | https://github.com/cozmo/jsQR · jsQR-LICENSE.txt |
| Three.js | 0.180.0 | MIT | https://github.com/mrdoob/three.js |
| node-qrcode | 1.5.4 | MIT | https://github.com/soldair/node-qrcode |
| Electron | 43.4.1 | MIT | https://github.com/electron/electron |

Electron 會重新散布 Chromium、Node.js、FFmpeg 及相關元件；完整聲明包含於 Electron 發行內容中的 `LICENSE.electron.txt` 與 `LICENSES.chromium.html`。

## 設計參考致謝（不是隨附依賴）

VoxelQR Studio 為獨立實作。Enzo Manuel Mangano 公開的 [Cherry Blossom 貼文](https://x.com/reactiive_/status/2040511285998313827) 與 [enzomanuelmangano/demos](https://github.com/enzomanuelmangano/demos) 專案只作為打造細緻、具生命感 3D QR 呈現的設計與行為層級參考。本專案未包含或重新散布任何上游原始碼、元件、素材、著色器、常數或介面。

上游 `demos` 儲存庫受其自訂 Software License Agreement 規範，限制其程式碼重新散布，並載明：`Copyright © 2024 Enzo Manuel Mangano. All rights reserved.` 因本專案未包含任何上游程式碼，該上游協議不會取代 VoxelQR Studio 的 MIT 授權。

## node-qrcode 正式依賴閉包

隨附的 QR 套件解析到以下寬鬆授權依賴：dijkstrajs 1.0.3 (MIT)、pngjs 5.0.0 (MIT)、yargs 15.4.1 (MIT)、cliui 6.0.0 (ISC)、string-width 4.2.3 (MIT)、strip-ansi 6.0.1 (MIT)、ansi-regex 5.0.1 (MIT)、wrap-ansi 6.2.0 (MIT)、ansi-styles 4.3.0 (MIT)、color-convert 2.0.1 (MIT)、color-name 1.1.4 (MIT)、decamelize 1.2.0 (MIT)、find-up 4.1.0 (MIT)、locate-path 5.0.0 (MIT)、p-locate 4.1.0 (MIT)、p-limit 2.3.0 (MIT)、p-try 2.2.0 (MIT)、path-exists 4.0.0 (MIT)、get-caller-file 2.0.5 (ISC)、require-directory 2.1.1 (MIT)、require-main-filename 2.0.0 (ISC)、set-blocking 2.0.0 (ISC)、emoji-regex 8.0.0 (MIT)、is-fullwidth-code-point 3.0.0 (MIT)、which-module 2.0.1 (ISC)、y18n 4.0.3 (ISC)、yargs-parser 18.1.3 (ISC) 與 camelcase 5.3.1 (MIT)。

本專案以程式生成場景與角色，使用 Three.js 及其內建著色器進行渲染。Three.js 內含 Mapbox Earcut 3.0.1，用於多邊形三角剖分。本發行版未額外附帶第三方插圖、字型、模型或音檔。

<a id="license-texts"></a>

## Bundled license texts / 隨附授權原文

These notices reproduce the license files distributed with the listed packages. Keep them with the application when sharing it.

以下保留各套件隨附的授權原文。分享應用程式時請一併保留這些聲明。

### Three.js 0.180.0

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### [Mapbox Earcut 3.0.1](https://github.com/mapbox/earcut/blob/v3.0.1/LICENSE)

```text
ISC License

Copyright (c) 2024, Mapbox

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```

### node-qrcode 1.5.4

```text
The MIT License (MIT)

Copyright (c) 2012 Ryan Day

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

#### QRCode for JavaScript

```text
/**
 * QRCode for JavaScript
 *
 * modified by Ryan Day for nodejs support
 * Copyright (c) 2011 Ryan Day
 *
 * Licensed under the MIT license:
 *   http://www.opensource.org/licenses/mit-license.php
 *
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------
*/
```

### dijkstrajs 1.0.3

The MIT terms above also apply to dijkstrajs. The package includes this notice.

上述 MIT 授權條款也適用於 dijkstrajs。以下為套件隨附的聲明。

```
Dijkstra path-finding functions. Adapted from the Dijkstar Python project.

Copyright (C) 2008
  Wyatt Baldwin <self@wyattbaldwin.com>
  All rights reserved

Licensed under the MIT license.

  http://www.opensource.org/licenses/mit-license.php

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### Electron 43.4.1

```text
Copyright (c) Electron contributors
Copyright (c) 2013-2020 GitHub Inc.

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
