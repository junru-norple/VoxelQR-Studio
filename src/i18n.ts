export type Locale = 'zh-TW' | 'en';

const messages = {
  'zh-TW': {
    productName: '3D 動態體素 QR Code 生成器',
    tagline: '把內容種成一座漂亮、可探索、也能掃描的像素庭園。',
    controls: '3D 動態體素 QR Code 生成器', contentStep: '01 · 內容', styleStep: '02 · 風格', inputType: '內容類型', url: '網址', text: '文字', payload: '輸入網址或文字',
    payloadHintUrl: '例如 example.com', payloadHintText: '輸入任何中英文文字', encoded: '實際寫入',
    liveScene: '動態場景', scene: '庭園全景', scan: '俯視掃描', reset: '重設視角', exportQr: '下載 QR 圖', exportScene: '儲存場景圖',
    themes: '選擇庭園', language: '語言', offline: '離線運作', empty: '輸入內容後，庭園會立即生長。', needsInput: '等待內容',
    tooLong: '超出 QR 容量，請縮短網址或文字。', syncing: '正在生長', synchronized: '已即時更新', inputHelp: '輸入、貼上或刪除都會立即更新，不需要按下生成。',
    scanTip: '同一座彩色庭園，正平滑移向俯視', sceneTip: '左鍵自由旋轉 · 右鍵平移 · 滾輪縮放',
    sakura: '櫻花', summer: '盛夏綠蔭', maple: '楓葉', ginkgo: '銀杏', snow: '雪松', sunset: '日落', ocean: '海浪', wanderer: '像素旅兔', kitty: 'Voxel Kitty',
    sakuraDescription: '一棵圓潤像素櫻花樹', summerDescription: '一棵枝冠寬廣的夏日樹木', mapleDescription: '一棵不對稱樹冠的楓樹',
    ginkgoDescription: '一棵金黃扇葉樹冠的銀杏', snowDescription: '一棵層疊覆雪枝椏的雪松', sunsetDescription: '暖色地平線上的像素日落',
    oceanDescription: '有方向感的圓潤像素海浪', wandererDescription: '暮色場景中的原創 3D 旅兔', kittyDescription: '沿可安全解碼路徑探索的原創橘金體素小貓',
    downloadedQr: 'QR 圖已通過解碼，開始下載', downloadedScene: '開始下載場景圖', close: '關閉',
    previousTheme: '上一個主題', nextTheme: '下一個主題', drag: '拖曳旋轉', zoom: '滾輪縮放',
    content: 'QR 內容', closeup: '主角特寫', allThemes: '全部主題', clear: '清空內容',
    pause: '暫停動畫', resume: '播放動畫', fullscreen: '全螢幕', exitFullscreen: '離開全螢幕',
    view: '鏡頭', preview: '互動式 3D 體素場景', checking: '正在驗證 QR 圖…', edit: '編輯內容',
    failed: '無法產生 QR 圖，請檢查內容。', verifyFailed: '無法讀回正確內容，未下載。請縮短內容或換個主題。',
    noContent: '請先輸入網址或文字', sceneFailed: '無法儲存場景，請再試一次。',
  },
  en: {
    productName: 'Dynamic 3D Voxel QR Code Generator',
    tagline: 'Turn your content into a beautiful voxel scene you can explore and scan.',
    controls: '3D QR Code Converter', contentStep: '01 · CONTENT', styleStep: '02 · STYLE', inputType: 'Content type', url: 'URL', text: 'Text', payload: 'Enter a URL or text',
    payloadHintUrl: 'Try example.com', payloadHintText: 'Enter English, Chinese, or mixed text', encoded: 'Encoded as',
    liveScene: 'LIVE SCENE', scene: 'Overview', scan: 'Top-down scan', reset: 'Fit view', exportQr: 'Download QR code', exportScene: 'Save scene',
    themes: 'Choose a scene', language: 'Language', offline: 'Offline', empty: 'Enter content and the scene will appear immediately.', needsInput: 'Waiting for content',
    tooLong: 'Too much data for this QR code. Shorten the URL or text.', syncing: 'Growing', synchronized: 'Updated live', inputHelp: 'Typing, pasting, and deleting update immediately—there is no Generate step.',
    scanTip: 'The same colored scene is moving smoothly overhead', sceneTip: 'Left drag rotates · Right drag pans · Wheel zooms',
    sakura: 'Sakura', summer: 'Summer Grove', maple: 'Maple', ginkgo: 'Ginkgo', snow: 'Snow Pine', sunset: 'Sunset', ocean: 'Ocean Waves', wanderer: 'Pixel Wanderer', kitty: 'Voxel Kitty',
    sakuraDescription: 'one rounded-pixel cherry tree', summerDescription: 'one broad summer canopy', mapleDescription: 'one asymmetric maple crown',
    ginkgoDescription: 'one golden fan canopy', snowDescription: 'one tiered snow-bough tree', sunsetDescription: 'pixel sun over a warm horizon',
    oceanDescription: 'a directional rounded-pixel wave band', wandererDescription: 'one original 3D traveller in a twilight scene', kittyDescription: 'one original orange-gold voxel cat exploring a decoder-safe route',
    downloadedQr: 'QR code verified. Download started.', downloadedScene: 'Scene download started.', close: 'Close',
    previousTheme: 'Previous theme', nextTheme: 'Next theme', drag: 'Drag to rotate', zoom: 'Scroll to zoom',
    content: 'QR content', closeup: 'Close-up', allThemes: 'All themes', clear: 'Clear content',
    pause: 'Pause animation', resume: 'Play animation', fullscreen: 'Full screen', exitFullscreen: 'Exit full screen',
    view: 'Camera view', preview: 'Interactive 3D voxel QR scene', checking: 'Checking QR code…', edit: 'Edit content',
    failed: 'Could not create this QR code. Check the content.', verifyFailed: 'Could not verify this image. Try shorter content or a different theme.',
    noContent: 'Enter a URL or text', sceneFailed: 'Could not save this scene. Please try again.',
  },
} as const;

export type MessageKey = keyof (typeof messages)['en'];

export function t(locale: Locale, key: MessageKey): string {
  return messages[locale][key];
}

export function messageKeys(locale: Locale): string[] {
  return Object.keys(messages[locale]).sort();
}
