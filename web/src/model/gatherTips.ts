/**
 * 採集小技巧。整理自巴哈姆特 FF14 板 Leeslet〈無人島材料採集攻略〉
 * https://forum.gamer.com.tw/C.php?bsn=17608&snA=22107
 * 文字為重新整理的摘要，「一圈收穫」是原作者實測的大約數量。
 */

export const GatherTips: { title: string; text: string }[] = [
  {
    title: "敲 11 下就會重生",
    text: "同一區的採集點敲到第 11 下時，第一個敲掉的點會重新長出來。挑 11 個點以上、能繞成一圈的路線，就能一直循環採下去（原作者稱為「封環」）。",
  },
  {
    title: "用巨集自動走向採集點",
    text: "做一個巨集依序執行 /targetnpc、/lockon、/automove，會自動選取畫面中最近的採集點並走過去，再按確定鍵採集。路線是直線，偶爾要用方向鍵修正面向。",
  },
  {
    title: "加速技能別每點都放",
    text: "島上的衝刺類任務指令冷卻 5 秒、持續 20 秒，但會吃 GCD，點跟點很近時反而拖慢速度，遠距離路線再加進巨集。用定型文寫指令名稱，切換語系也不會失效。",
  },
  {
    title: "進出副本刷新全圖",
    text: "不能繞圈的素材（樹液、岩鹽等）採完一輪後，進出一次副本（例如九宮幻卡室）就能把島上的採集點全部刷新。",
  },
  {
    title: "壞天氣先放場標",
    text: "在島中央最高的山上採石英時，先在山頂邊緣放場標。天氣差時從營地看不到山頂，有場標比較好找位置。",
  },
];

/** 依素材名稱列出路線提示 */
export const GatherRoutes: Record<string, { rating: string; text: string; loop: boolean; macro: string }> = {
  "無人島石英": { rating: "SS+", loop: true, macro: "可（不加加速）", text: "飛到島中央最高的山，在山頂採集點附近繞圈，點位很近不用調視角，約 40 秒一圈，三種礦一起收。原作者認為是最佳練等點。所有點都亮著時巨集會亂跑，先手動敲一圈。" },
  "無人島球藻": { rating: "S", loop: true, macro: "可（加加速）", text: "在海底區繞半圈，全程要調整約五次面向，約 1 分 30 秒一圈。" },
  "無人島岩鹽": { rating: "S+", loop: false, macro: "可", text: "有兩個岩鹽洞，左上 4 顆、右下 6 顆，建議去右下。敲完進出副本刷新；不急的話可以沿河挖錫砂順路進洞。" },
  "無人島甘蔗": { rating: "A+", loop: true, macro: "大部分可", text: "在河兩側來回採，偶爾要騎坐騎飛過河，沒有多餘副產物。" },
  "無人島藤蔓": { rating: "A+", loop: true, macro: "大部分可", text: "和甘蔗同一條路線，在河兩側來回採。" },
  "無人島大理石": { rating: "A+", loop: true, macro: "大部分可", text: "大理石只有 7 塊，要順路補採其他點才能繞圈：左上可補甘藍種子，右上可補錫砂，看缺什麼選一條。" },
  "無人島棉花": { rating: "A-", loop: true, macro: "約一半可", text: "建議去右下區域，同區要補採麻才能繞圈。" },
  "無人島銅礦": { rating: "B-", loop: true, macro: "不可", text: "在島的左側中段採，高低差大要騎坐騎；要多敲 4 個點補足才能繞圈，會順便收到靈銀礦。" },
  "無人島靈銀礦": { rating: "B-", loop: true, macro: "不可", text: "和銅礦同一條路線，在島的左側中段。" },
  "無人島麻": { rating: "B-", loop: true, macro: "不可", text: "在東邊海灘，從北側黏土採到南側黏土，再飛回北側重複。" },
  "無人島蜂巢": { rating: "B-", loop: true, macro: "不可", text: "沿路砍樹，一圈只有 10 棵，要多砍 1 棵才能繞圈，會順便收到蘋果。" },
  "無人島蘋果": { rating: "B-", loop: true, macro: "不可", text: "和蜂巢同一條路線。" },
  "無人島樹液": { rating: "D-", loop: false, macro: "不可", text: "沒辦法繞圈，沿路砍完後進出副本刷新再來一次。" },
};

export const GatherTipsSource = "https://forum.gamer.com.tw/C.php?bsn=17608&snA=22107";
