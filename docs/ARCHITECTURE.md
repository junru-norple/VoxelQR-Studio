[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# Architecture

VoxelQR Studio 1.2.0 uses TypeScript, Three.js and Vite. The editor in `src/main.ts` coordinates input validity, theme selection, the camera and downloads. A single WebGL canvas renders the scene.

- `src/core/qr.ts` normalizes input and builds the matrix plus reserved cells with qrcode.
- `src/scene/VoxelGarden.ts` owns the orthographic camera, animation and capture. `src/scene/surfaceProjection.ts` assigns landscape cells to geometry and samples them in the material shaders.
- The standalone Web file and the packaged Windows renderer share the single-file HTML build. Electron loads it from the app archive. The separate web build supports local static hosting.

See [QR pipeline](QR_PIPELINE.md), [security](SECURITY.md) and [testing](TESTING.md).

<a id="traditional-chinese"></a>

# 架構

VoxelQR Studio 1.2.0 採用 TypeScript、Three.js 與 Vite。`src/main.ts` 的編輯器管理輸入有效性、主題、鏡頭與下載。所有場景由單一 WebGL 畫布繪製。

- `src/core/qr.ts` 正規化輸入，透過 qrcode 建立矩陣與保留格。
- `src/scene/VoxelGarden.ts` 負責正交鏡頭、動畫與擷取。`src/scene/surfaceProjection.ts` 把風景主題的碼格分配給幾何表面，在材質著色器裡取樣。
- 離線單檔網頁與 Windows 封裝版共用同一份單檔 HTML，Electron 從應用程式封存檔載入。另有供本機靜態伺服器使用的網頁建置。

參見 [QR 流程](QR_PIPELINE.md)、[安全](SECURITY.md)及[測試](TESTING.md)。