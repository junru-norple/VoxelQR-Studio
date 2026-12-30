[English](#english) | [繁體中文](#traditional-chinese)

<a id="english"></a>

# Release validation for 1.2.1

- Compare the SHA-256 digest of the ZIP with its .sha256 companion and extract the archive. Check both entry points offline. Confirm that all ZIP paths use forward slashes and that the six images in the extracted README open from the docs folder.
- For every theme, enter a URL and Traditional Chinese text, wait for Top-down scan to settle, and decode both the displayed code and the downloaded PNG. Compare the result to Encoded as.
- Check the six English and Traditional Chinese screenshots in the README. Each pair shares content, viewport and camera. Decode both Sakura scan images directly.
- Test on the intended phone before printing or distributing a code. Software checks cannot account for reflections, camera focus or all reader implementations.

<a id="traditional-chinese"></a>

# 1.2.1 發行驗證

- 比對 ZIP 的 SHA-256 與配套 .sha256 檔後解壓縮，離線檢查兩個入口。確認 ZIP 內所有路徑均以正斜線分隔，解壓縮後 README 的六張圖片都能從 docs 資料夾開啟。
- 每個主題分別輸入網址及繁體中文，等「俯視掃描」停穩。解碼畫面與下載的 PNG，核對「實際寫入」。
- 檢查 README 的六張英繁截圖。每對圖使用相同內容、視窗與鏡頭。兩張櫻花掃描圖都須直接解碼。
- 印刷或分享前請用預計使用的手機試掃。軟體檢查無法涵蓋反光、對焦及所有掃描器的差異。