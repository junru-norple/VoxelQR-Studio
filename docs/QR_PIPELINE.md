[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# QR pipeline

1. Trim the input. URL mode adds https:// when a scheme with :// is absent. Empty or oversized input disables scanning and export immediately.
2. Build one matrix at error correction level H. For short inputs the minimum size is 25 × 25 modules (QR version 2), which adds an alignment pattern. Keep the encoder's reserved cells and the quiet zone. A landscape shader projects the matrix onto the terrain and model surfaces in world coordinates. The camera angle controls the contrast. Character scenes retain their own dedicated board geometry.
3. Top-down scan aligns the orthographic camera. Scan the settled result with all four margins visible. The QR download uses at least 1001 × 1001 pixels. For a matrix of n modules per side, each edge is max(1001, 7 × (n + 20)) pixels, up to 1379 × 1379.
4. jsQR reads the PNG in memory. If it cannot locate the symbol, the app retries from the actual center pixel of each module, including the margins. The UTF-8 result must exactly match the normalized input. A failed check or an intervening edit cancels the download. An independent reader can still behave differently.
5. Save scene captures the current view without a scan guarantee.

<a id="traditional-chinese"></a>

# QR 流程

1. 去除輸入前後空白。網址模式會在沒有含 :// 的協定時補上 https://。空白或超量輸入會立即停用掃描及匯出。
2. 使用 H 級容錯建立單一矩陣。短內容最小為 25 × 25 格（QR 版本 2），多一個對位圖案。保留編碼器的保留格與靜區。風景主題的著色器用世界座標把矩陣投影到地形與模型表面，鏡頭角度控制對比。角色主題保留專用底板幾何。
3. 「俯視掃描」會對正正交鏡頭。等畫面停穩，保持四邊留白再掃描。「下載 QR 圖」擷取的圖片至少有 1001 × 1001 像素。若矩陣每邊有 n 格，圖片每邊的像素數為 max(1001, 7 × (n + 20))，最大為 1379 × 1379。
4. jsQR 在記憶體讀取 PNG。若無法定位，程式會用每格實際中心像素及留白重試。解出的 UTF-8 內容必須與正規化輸入完全一致。核對失敗或期間更改內容都會取消下載。其他讀取器仍可能有不同結果。
5. 「儲存場景圖」擷取當前視角，不保證能用於掃描。