/**
 * 從「貓耳小員的請求」截圖辨識產品。
 *
 * 全部在瀏覽器內完成：Tesseract.js 做文字辨識（語言資料第一次使用時從 jsDelivr 下載並快取），
 * 再把辨識到的文字與產品名稱做模糊比對。請求固定是 4、6、8 小時的產品各一樣，
 * 用這個規則從候選中挑出最可信的組合。
 *
 * 參考潛水艇計時器的截圖辨識做法改良：
 * - 依圖片種類指定版面分析模式（只截視窗用「整塊文字」，整張螢幕用「自動版面／零散文字」），不再讓 Tesseract 漏讀整行
 * - 白底黑字的灰階圖（不硬切黑白），保留字的邊緣，筆畫細的字比較不會斷掉
 * - 名稱比對先找完全一致的，再做模糊比對；產品名稱共同的前綴（海島、開拓工坊）不算數，後半段的關鍵字也要對得上
 * - 前幾輪沒找齊時，再用「只認產品名稱裡出現過的字」重新辨識一次
 */
import { CraftworkData, type CraftworkObject as Recipe } from "@/data/data";


export interface FavorCandidate {
  id: number;
  /** 0–1，越高越可信 */
  score: number;
  /** 在圖片中的大約位置（0–1） */
  x: number;
  y: number;
  time: number;
}

export interface FavorScanResult {
  /** 依畫面位置分組：第一組通常是本週，第二組是下週 */
  groups: FavorCandidate[][];
  /** 有辨識到「本週期／下週期」標題，分組一定正確 */
  periods?: boolean;
  candidates: FavorCandidate[];
  text: string;
}

type Progress = (stage: string, ratio: number) => void;

let workerPromise: Promise<any> | null = null;
let workerLang = "";
let progressCb: Progress | undefined;

async function getWorker(lang: string): Promise<any> {
  if (workerPromise && workerLang === lang) return workerPromise;
  if (workerPromise) {
    const old = await workerPromise.catch(() => null);
    old?.terminate?.();
  }
  workerLang = lang;
  workerPromise = (async () => {
    const T: any = await import("tesseract.js");
    const createWorker = T.createWorker ?? T.default?.createWorker;
    return createWorker(lang, 1, {
      logger: (m: { status: string; progress: number }) => {
        const stage = m.status.includes("loading") || m.status.includes("download")
          ? "下載文字辨識資料（第一次使用約 10 MB）"
          : m.status.includes("recogniz")
            ? "辨識文字中"
            : "準備辨識";
        progressCb?.(stage, m.progress ?? 0);
      },
    });
  })();
  workerPromise.catch(() => { workerPromise = null; });
  return workerPromise;
}

/** 產品名稱與標題列會用到的所有字，給「只認這些字」的辨識使用 */
function charWhitelist(recipes: Recipe[]): string {
  const set = new Set<string>("本下週期0123456789/:：～~-x×");
  for (const r of recipes) if (r.Name) for (const ch of r.Name) set.add(ch);
  return [...set].join("");
}

/** 讀入圖片（檔案、剪貼簿或擷取的畫面） */
export async function imageToCanvas(src: Blob | HTMLVideoElement | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  if (src instanceof HTMLCanvasElement) return src;
  const c = document.createElement("canvas");
  if (src instanceof HTMLVideoElement) {
    c.width = src.videoWidth;
    c.height = src.videoHeight;
    c.getContext("2d")!.drawImage(src, 0, 0);
    return c;
  }
  const bmp = await createImageBitmap(src);
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext("2d")!.drawImage(bmp, 0, 0);
  bmp.close?.();
  return c;
}

/**
 * 找出畫面上的深色視窗區塊（遊戲介面視窗是不透明的深色面板）。
 * 先縮小圖片，標記深色像素，再找面積大、接近矩形的連通區域。
 * 回傳原圖座標的矩形，依面積由大到小。
 */
export function findPanels(src: HTMLCanvasElement): { x: number; y: number; w: number; h: number }[] {
  const W = Math.min(480, src.width);
  const s = W / src.width;
  const H = Math.max(1, Math.round(src.height * s));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const dark = new Uint8Array(W * H);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    dark[p] = lum < 75 ? 1 : 0;
  }
  // 閉運算（填補文字造成的小洞）：先膨脹再侵蝕
  const dilate = (a: Uint8Array) => {
    const o = new Uint8Array(a.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = 0;
      for (let dy = -2; dy <= 2 && !v; dy++) for (let dx = -2; dx <= 2; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < H && xx >= 0 && xx < W && a[yy * W + xx]) { v = 1; break; }
      }
      o[y * W + x] = v;
    }
    return o;
  };
  const erode = (a: Uint8Array) => {
    const o = new Uint8Array(a.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = 1;
      for (let dy = -2; dy <= 2 && v; dy++) for (let dx = -2; dx <= 2; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || yy >= H || xx < 0 || xx >= W || !a[yy * W + xx]) { v = 0; break; }
      }
      o[y * W + x] = v;
    }
    return o;
  };
  const m = erode(dilate(dark));
  const seen = new Uint8Array(W * H);
  const rects: { x: number; y: number; w: number; h: number; area: number }[] = [];
  const stack: number[] = [];
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || seen[i]) continue;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % W, y = (p / W) | 0;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const nb = [p - 1, p + 1, p - W, p + W];
      for (const q of nb) {
        if (q < 0 || q >= m.length || seen[q] || !m[q]) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === W - 1)) continue;
        seen[q] = 1;
        stack.push(q);
      }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const fill = n / (bw * bh);
    const frac = (bw * bh) / (W * H);
    // 夠大、夠像矩形、又不是整個畫面
    if (frac > 0.01 && frac < 0.85 && fill > 0.6 && bw > 40 && bh > 20) {
      rects.push({ x: x0, y: y0, w: bw, h: bh, area: bw * bh });
    }
  }
  rects.sort((a, b) => b.area - a.area);
  return rects.slice(0, 3).map(r => {
    const pad = 4;
    const x = Math.max(0, (r.x - pad) / s), y = Math.max(0, (r.y - pad) / s);
    return {
      x, y,
      w: Math.min(src.width - x, (r.w + pad * 2) / s),
      h: Math.min(src.height - y, (r.h + pad * 2) / s),
    };
  });
}

function cropCanvas(src: HTMLCanvasElement, r: { x: number; y: number; w: number; h: number }): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.round(r.w);
  c.height = Math.round(r.h);
  c.getContext("2d")!.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
  return c;
}

/** 依圖片大小決定放大倍率：遊戲介面文字通常只有 12–16px，放大到 3 倍左右辨識率最好 */
function upscale(src: HTMLCanvasElement): HTMLCanvasElement {
  const longSide = Math.max(src.width, src.height);
  let scale = longSide <= 1400 ? 3 : longSide <= 2600 ? 2.6 : 1.4;
  if (longSide * scale > 5400) scale = 5400 / longSide;
  const w = Math.round(src.width * scale), h = Math.round(src.height * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

/**
 * 前處理變體 A：只保留「亮、接近無彩色」的像素當作文字。
 * 遊戲視窗是深底淺字，產品圖示與背景場景多半有顏色，這樣能把它們濾掉，留下乾淨的黑字白底。
 */
function textMask(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = mx - mn;
    // 越亮越像文字；飽和度高（圖示、場景）就扣分
    const v = lum - sat * 1.2;
    const on = v > 100;
    const o = on ? 0 : 255;
    d[i] = d[i + 1] = d[i + 2] = o;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * 前處理變體 C：淺色視窗（羊皮紙底、深褐色字）用。
 * 以整體亮度中位數當背景，比背景暗很多、且不太鮮豔的像素當作文字。
 */
function darkTextMask(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) hist[(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) | 0]++;
  let acc = 0, median = 128;
  const half = d.length / 8;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= half) { median = v; break; } }
  const th = median - 55;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const on = lum < th && sat < 110;
    const o = on ? 0 : 255;
    d[i] = d[i + 1] = d[i + 2] = o;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * 前處理變體 S（潛水艇計時器的做法）：轉灰階，深色底就反白成白底黑字，
 * 不硬切黑白，保留字邊緣的灰階，再把亮度拉滿 0–255。
 */
function softGray(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const n = d.length / 4;
  const gray = new Uint8ClampedArray(n);
  let sum = 0;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    gray[p] = g;
    sum += g;
  }
  const invert = sum / n < 128;
  const hist = new Uint32Array(256);
  for (let p = 0; p < n; p++) hist[invert ? 255 - gray[p] : gray[p]]++;
  // 背景（最多的亮度）當白色，最暗的 1% 當黑色
  let acc = 0, lo = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.01) { lo = v; break; } }
  let bgv = 255, bgN = 0;
  for (let v = 0; v < 256; v++) if (hist[v] > bgN) { bgN = hist[v]; bgv = v; }
  const hi = Math.max(lo + 40, bgv);
  const range = hi - lo;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const g = invert ? 255 - gray[p] : gray[p];
    const v = Math.max(0, Math.min(255, (g - lo) / range * 255));
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** 平均亮度（0–255），用來判斷是淺色還是深色視窗 */
function meanLum(src: HTMLCanvasElement) {
  const s = document.createElement("canvas");
  s.width = 64;
  s.height = Math.max(1, Math.round(64 * src.height / src.width));
  const ctx = s.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0, s.width, s.height);
  const d = ctx.getImageData(0, 0, s.width, s.height).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  return sum / (d.length / 4);
}

/**
 * 是不是「本週期／下週期：2026/12/8 16:00～2026/12/15 15:59」這種標題列。
 * 辨識常把「週」「期」讀錯、把年份讀掉一碼，所以只要符合其中一個特徵就算：
 * 「本／下＋週期」、日期（年/月/日）、或「時:分～」。
 */
function isHeader(text: string) {
  const t = text.replace(/\s+/g, "");
  return /[本下][週周迴迥過][期其朋]/.test(t)
    || /\d{2,4}[\/／]\d{1,3}[\/／]\d{1,2}/.test(t)
    || /\d{1,2}[:：.]\d{2}[~～〜\-—]/.test(t);
}

/** 「本週期／下週期：2026/12/8 16:00～…」這類標題列的位置（0–1） */
function headerYs(lines: Line[], height: number): number[] {
  return lines
    .filter(l => isHeader(l.text))
    .map(l => l.y / height)
    .sort((a, b) => a - b)
    .filter((y, i, arr) => i === 0 || y - arr[i - 1] > 0.05);
}

/**
 * 前處理變體 B：灰階、拉高對比，深色背景則反白。適合淺色背景或文字有顏色的情況。
 */
function contrast(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  let sum = 0;
  const gray = new Float32Array(c.width * c.height);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    gray[p] = g;
    sum += g;
  }
  const invert = sum / gray.length < 128;
  const hist = new Uint32Array(256);
  for (let p = 0; p < gray.length; p++) hist[Math.min(255, gray[p] | 0)]++;
  const lowN = gray.length * 0.02, highN = gray.length * 0.98;
  let acc = 0, lo = 0, hi = 255;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= lowN) { lo = v; break; } }
  acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= highN) { hi = v; break; } }
  const range = Math.max(1, hi - lo);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    let v = (gray[p] - lo) / range * 255;
    v = Math.max(0, Math.min(255, v));
    if (invert) v = 255 - v;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const STRIP = /[\s·・•．.,，。:：;；'"「」『』()（）[\]【】|｜丨_\-—–~〜＝=+＋*＊/\\<>《》〈〉!！?？#＃%％&＆@＠^`]/g;

function normalize(s: string) {
  return s.replace(STRIP, "").replace(/[0-9０-９]+/g, (m) => " ".repeat(m.length)).toLowerCase();
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1), cur = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}

/** 名稱在文字中最相似的片段：回傳相似度與起點 */
function bestWindow(name: string, text: string): [number, number, number] {
  const n = name.length;
  let best = 0, at = -1, len = n;
  for (let L = Math.max(1, n - 1); L <= n + 1; L++) {
    for (let i = 0; i + L <= text.length; i++) {
      const part = text.substr(i, L);
      if (part.trim().length < L) continue;
      const s = 1 - levenshtein(name, part) / n;
      if (s > best) { best = s; at = i; len = L; }
    }
  }
  return [best, at, len];
}

interface Line { text: string; x0: number; x1: number; y: number; y0?: number; y1?: number }

/** 畫面上一個「看起來是產品名稱」的位置，以及它可能是哪些產品 */
interface Detection {
  x: number;
  y: number;
  /** 分數相近的候選（由高到低） */
  alts: FavorCandidate[];
}

function minScore(len: number) {
  if (len >= 6) return 0.6;
  if (len >= 4) return 0.7;
  return 1; // 3 個字以下必須完全相符
}

/** 名稱後半段（去掉「海島」「開拓工坊」等共同前綴）至少要對到多少 */
function coreMin(len: number) {
  if (len >= 3) return 0.6;
  if (len === 2) return 0.5;
  return 1;
}

/**
 * 一個產品名稱在一行文字裡的最佳比對。
 * 完整名稱對得上時，還要檢查後半段的關鍵字：「開拓工坊焦糖」和「開拓工坊魚派」前四個字一樣，
 * 只看整串會以為很像，所以分數取整串和後半段的平均，後半段太不像就不算。
 * 前綴沒讀到時，只用後半段比對，分數打一點折扣。
 */
function matchName(full: string, core: string, text: string): { score: number; at: number; len: number; exact: boolean } | null {
  let best: { score: number; at: number; len: number; exact: boolean } | null = null;
  const take = (score: number, at: number, len: number, exact: boolean) => {
    if (!best || score > best.score + 1e-6 || (Math.abs(score - best.score) < 1e-6 && len > best.len)) best = { score: Math.min(1, score), at, len, exact };
  };
  const [s, at, len] = bestWindow(full, text);
  if (at >= 0 && s >= minScore(full.length)) {
    if (s >= 1) take(1, at, len, true);
    else if (core === full) take(s, at, len, false);
    else {
      const part = text.substr(Math.max(0, at - 1), len + 2);
      const [cs] = bestWindow(core, part);
      if (cs >= coreMin(core.length)) take((s + cs) / 2, at, len, false);
    }
  }
  if (core !== full) {
    const [s2, at2, len2] = bestWindow(core, text);
    if (at2 >= 0 && s2 >= minScore(core.length)) {
      // 前面清楚讀到另一種前綴（例如名稱是「開拓工坊甜新薯」，畫面上卻是「海島甜新薯…」），多半是別樣產品
      const prefix = full.slice(0, full.length - core.length);
      const before = text.slice(Math.max(0, at2 - 4), at2);
      const clash = (before.endsWith("海島") && !prefix.endsWith("海島"))
        || (/工[坊房]$/.test(before) && !/工[坊房]$/.test(prefix));
      take(s2 * (core.length >= 4 ? 0.97 : 0.9) * (clash ? 0.8 : 1), at2, len2, false);
    }
  }
  return best;
}

/** 在辨識結果中找出所有產品名稱的位置與候選 */
export function detectProducts(lines: Line[], recipes: Recipe[], width: number, height: number): Detection[] {
  const items = recipes
    .filter(r => r.Time > 0 && r.Name)
    .map(r => ({ r, full: normalize(r.Name), core: normalize(CraftworkData.TrimName(r.Name)) }));

  const out: Detection[] = [];
  for (const line of lines) {
    let text = normalize(line.text);
    if (!text.trim()) continue;
    // 同一行可能有多個名稱（兩欄並排）：反覆取最佳位置並遮掉
    for (let guard = 0; guard < 4; guard++) {
      const scored: { c: FavorCandidate; at: number; len: number; exact: boolean }[] = [];
      for (const it of items) {
        const m = matchName(it.full, it.core, text);
        if (m) scored.push({ c: { id: it.r.Id, score: m.score, x: 0, y: 0, time: it.r.Time }, at: m.at, len: m.len, exact: m.exact });
      }
      if (scored.length === 0) break;
      scored.sort((a, b) => b.c.score - a.c.score || b.len - a.len);
      const top = scored[0];
      // 完全一致的名稱優先：有完全一致的，就不再列模糊比對的候選
      const pool = top.exact ? scored.filter(s => s.exact) : scored;
      // 與最佳者重疊、分數接近的都留作候選
      const alts = pool.filter(s =>
        s.c.score >= top.c.score - 0.06 &&
        s.at < top.at + top.len && top.at < s.at + s.len
      ).slice(0, 8);
      const mid = (top.at + top.len / 2) / Math.max(1, text.length);
      const x = (line.x0 + (line.x1 - line.x0) * mid) / width;
      const y = line.y / height;
      out.push({ x, y, alts: alts.map(a => ({ ...a.c, x, y })) });
      text = text.slice(0, top.at) + " ".repeat(top.len) + text.slice(top.at + top.len);
    }
  }
  return out;
}

/** 合併多次辨識在相同位置的結果 */
function mergeDetections(dets: Detection[]): Detection[] {
  const out: Detection[] = [];
  for (const d of dets) {
    // 同一行在不同輪辨識的文字框寬度不同（有沒有連「×8」一起讀），x 會偏移；
    // 同一高度、又是同一樣產品，就當作同一個位置
    const top = d.alts[0]?.id;
    const same = out.find(o => Math.abs(o.y - d.y) < 0.025 && (Math.abs(o.x - d.x) < 0.12 || o.alts[0]?.id === top));
    if (!same) { out.push({ x: d.x, y: d.y, alts: [...d.alts] }); continue; }
    for (const a of d.alts) {
      const prev = same.alts.find(p => p.id === a.id);
      if (!prev) same.alts.push(a);
      else if (prev.score < a.score) prev.score = a.score;
    }
    same.alts.sort((a, b) => b.score - a.score);
  }
  return out;
}

/** 依位置分成兩組（左右兩欄或上下兩段）；第一組通常是本週 */
function splitGroups(dets: Detection[], headers: number[] = []): Detection[][] {
  // 有「本週期／下週期」標題時，直接用第二個標題的位置切開
  if (headers.length >= 2) {
    const cut = headers[1];
    const a = dets.filter(d => d.y < cut && d.y > headers[0]);
    const b = dets.filter(d => d.y > cut);
    if (a.length && b.length) return [a, b];
    if (a.length) return [a];
  }
  if (dets.length <= 3) return [dets];
  const byX = [...dets].sort((a, b) => a.x - b.x);
  let gap = 0, cut = -1;
  for (let i = 1; i < byX.length; i++) {
    const g = byX[i].x - byX[i - 1].x;
    if (g > gap && i >= 2 && byX.length - i >= 2) { gap = g; cut = i; }
  }
  if (gap > 0.15) return [byX.slice(0, cut), byX.slice(cut)];
  const byY = [...dets].sort((a, b) => a.y - b.y);
  let gy = 0, cy = -1;
  for (let i = 1; i < byY.length; i++) {
    const g = byY[i].y - byY[i - 1].y;
    if (g > gy && i >= 2 && byY.length - i >= 2) { gy = g; cy = i; }
  }
  return cy > 0 ? [byY.slice(0, cy), byY.slice(cy)] : [byY];
}

/**
 * 在一組位置中挑出最可信的三樣產品：
 * 每週固定是 4、6、8 小時各一樣，且同一產品不會出現在兩週。
 */
function solveGroup(dets: Detection[], used: Set<number>): FavorCandidate[] {
  let best: FavorCandidate[] = [];
  let bestScore = -1;
  const n = dets.length;
  // 枚舉最多三個位置與它們的候選
  const choose = (start: number, chosen: FavorCandidate[], sum: number) => {
    // 評分：分數總和 + 時數不重複的獎勵
    const times = new Set(chosen.map(c => c.time));
    const distinct = times.size === chosen.length;
    const total = sum + (distinct ? 0 : -0.8 * (chosen.length - times.size)) + chosen.length * 0.5;
    if (total > bestScore) { bestScore = total; best = [...chosen]; }
    if (chosen.length === 3) return;
    for (let i = start; i < n; i++) {
      for (const a of dets[i].alts) {
        if (used.has(a.id) || chosen.some(c => c.id === a.id)) continue;
        chosen.push(a);
        choose(i + 1, chosen, sum + a.score);
        chosen.pop();
      }
    }
  };
  choose(0, [], 0);
  return best.sort((a, b) => a.time - b.time);
}

export function resolveFavors(dets: Detection[], headers: number[] = []): FavorCandidate[][] {
  const groups = splitGroups(mergeDetections(dets), headers);
  const used = new Set<number>();
  const out: FavorCandidate[][] = [];
  for (const g of groups) {
    const picked = solveGroup(g, used);
    picked.forEach(p => used.add(p.id));
    if (picked.length) out.push(picked);
  }
  return out;
}

/** 舊介面：直接回傳每個位置的最佳候選 */
export function groupFavors(cands: FavorCandidate[]): FavorCandidate[][] {
  return resolveFavors(cands.map(c => ({ x: c.x, y: c.y, alts: [c] })));
}

/** 完整流程：圖片 → 文字 → 產品 */
/** 前處理方式：mask＝只留文字顏色（黑白），soft＝白底黑字灰階（潛水艇做法），contrast＝灰階拉高對比 */
type Prep = "mask" | "soft" | "contrast";
/**
 * 一輪辨識：前處理＋版面分析模式（PSM）。
 * 6＝整塊文字（只截視窗時最準）、4＝一欄長短不一的文字、11＝零散文字（整張螢幕、中間夾著圖示時不會漏行）、3＝自動版面
 */
export interface ScanPass { prep: Prep; psm: "3" | "4" | "6" | "11"; whitelist?: boolean }

/** 只截了請求視窗（或自動找到的視窗區塊） */
export const CROP_PASSES: ScanPass[] = [
  { prep: "soft", psm: "6" },
  { prep: "mask", psm: "11" },
  { prep: "contrast", psm: "4" },
];
/** 整張遊戲畫面 */
export const FULL_PASSES: ScanPass[] = [
  { prep: "soft", psm: "11" },
  { prep: "mask", psm: "3" },
  { prep: "mask", psm: "11" },
];
/** 前幾輪沒找齊時的最後一輪：只認產品名稱裡出現過的字 */
export const RESCUE_PASS: ScanPass = { prep: "soft", psm: "11", whitelist: true };

/** 完整流程：圖片 → 文字 → 產品 */
export async function scanFavors(
  source: Blob | HTMLVideoElement | HTMLCanvasElement,
  recipes: Recipe[],
  english: boolean,
  onProgress?: Progress,
  plan?: { crop: ScanPass[]; full: ScanPass[]; rescue: ScanPass | null },
): Promise<FavorScanResult> {
  progressCb = onProgress;
  onProgress?.("讀取圖片", 0);
  const raw = await imageToCanvas(source);
  const worker = await getWorker(english ? "eng" : "chi_tra");
  const cropPasses = plan?.crop ?? CROP_PASSES;
  const fullPasses = plan?.full ?? FULL_PASSES;
  const rescue = plan ? plan.rescue : RESCUE_PASS;
  const whitelist = english ? "" : charWhitelist(recipes);

  // 先試自動找到的深色視窗區塊，找不到或辨識不到再用整張圖。
  // 使用者自己只截了視窗（圖不大）時，整張圖也當成視窗處理。
  const rects = findPanels(raw);
  const rawIsCrop = Math.max(raw.width, raw.height) <= 1400;
  const tries: { canvas: HTMLCanvasElement; crop: boolean }[] = [
    ...rects.map(r => ({ canvas: cropCanvas(raw, r), crop: true })),
    { canvas: raw, crop: rawIsCrop },
  ];
  const totalSteps = tries.reduce((n, t) => n + (t.crop ? cropPasses.length : fullPasses.length) + (rescue ? 1 : 0), 0);
  let stepNo = 0;
  const texts: string[] = [];
  const allLines: Line[] = [];
  let best: { groups: FavorCandidate[][]; dets: Detection[]; quality: number; text: string; periods: boolean; complete: boolean } | null = null;

  for (const t of tries) {
    const big = upscale(t.canvas);
    // 淺色視窗（台服預設的羊皮紙風格）用深色字遮罩，深色視窗用淺色字遮罩
    const light = meanLum(big) > 140;
    const preps = new Map<Prep, HTMLCanvasElement>();
    const prep = (p: Prep) => {
      let c = preps.get(p);
      if (!c) {
        c = p === "soft" ? softGray(big) : p === "contrast" ? contrast(big) : light ? darkTextMask(big) : textMask(big);
        preps.set(p, c);
      }
      return c;
    };
    const passes = [...(t.crop ? cropPasses : fullPasses)];
    const dets: Detection[] = [];
    let heads: number[] = [];
    let text = "";
    let state = { groups: [] as FavorCandidate[][], quality: 0, complete: false };
    const evaluate = () => {
      const groups = resolveFavors(dets, heads);
      const quality = groups.reduce((s, g) => s + g.reduce((a, c) => a + c.score, 0), 0);
      const count = groups.reduce((s, g) => s + g.length, 0);
      const spots = mergeDetections(dets).length;
      // 找齊：兩週各三樣；或畫面上只有一週，三樣都很可信
      const complete = count >= 6 || (count === 3 && heads.length < 2 && spots <= 3 && quality >= 2.7);
      return { groups, quality, complete };
    };
    for (let i = 0; i < passes.length + (rescue ? 1 : 0); i++) {
      const pass = i < passes.length ? passes[i] : rescue!;
      // 最後的「只認名稱用字」那一輪，只在前面沒找齊時才跑
      if (i >= passes.length && state.complete) break;
      const canvas = prep(pass.prep);
      const base = stepNo++;
      progressCb = (stage, ratio) => onProgress?.(stage, Math.min(0.99, (base + ratio) / totalSteps));
      onProgress?.("辨識文字中", Math.min(0.99, base / totalSteps));
      await worker.setParameters({
        tessedit_pageseg_mode: pass.psm,
        tessedit_char_whitelist: pass.whitelist ? whitelist : "",
      });
      const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true });
      const lines: Line[] = [];
      for (const b of data.blocks ?? []) {
        for (const p of b.paragraphs ?? []) {
          for (const l of p.lines ?? []) {
            lines.push({ text: l.text, x0: l.bbox.x0, x1: l.bbox.x1, y: (l.bbox.y0 + l.bbox.y1) / 2, y0: l.bbox.y0, y1: l.bbox.y1 });
          }
        }
      }
      allLines.push(...lines);
      const h = headerYs(lines, canvas.height);
      if (h.length > heads.length) heads = h;
      if (!text) text = data.text ?? "";
      dets.push(...detectProducts(lines, recipes, canvas.width, canvas.height));
      state = evaluate();
      // 這個區塊已經找齊，就不用再跑其他輪
      if (state.complete) break;
    }
    texts.push(text);
    if (!best || (state.complete && !best.complete) || (state.complete === best.complete && state.quality > best.quality))
      best = { ...state, dets: [...dets], text, periods: heads.length >= 2 };
    // 這個區塊已經找齊，就不用再試其他區塊或整張圖
    if (state.complete) break;
    stepNo = Math.max(stepNo, 0);
  }
  progressCb = undefined;
  await worker.setParameters({ tessedit_char_whitelist: "" }).catch(() => undefined);

  const groups = best?.groups ?? [];
  const candidates = groups.reduce((a: FavorCandidate[], g) => a.concat(g), []);
  if ((window as any).__favorDebug)
    (window as any).__favorOcr = { lines: allLines, dets: best?.dets, candidates, regions: rects.length };
  return { groups, candidates, text: best?.text ?? texts[0] ?? "", periods: best?.periods ?? false };
}

/** 請求的數量：4、8 小時需要 8 個，6 小時需要 6 個 */
export function favorNum(time: number) {
  return time === 6 ? 6 : 8;
}
