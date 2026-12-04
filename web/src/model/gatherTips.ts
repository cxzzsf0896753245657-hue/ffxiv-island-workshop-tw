/**
 * 採集小技巧。整理自巴哈姆特 FF14 板 Leeslet〈無人島材料採集攻略〉
 * https://forum.gamer.com.tw/C.php?bsn=17608&snA=22107
 * 文字為重新整理的摘要，「一圈收穫」是原作者實測的大約數量。
 */

export const GatherTips: { title: string; text: string; macro?: string }[] = [
  {
    title: "敲 11 下就會重生",
    text: "同一區的採集點敲到第 11 下時，第一個敲掉的點會重新長出來。挑 11 個點以上、能繞成一圈的路線，就能一直循環採下去（原作者稱為「封環」）。",
  },
  {
    title: "用巨集自動走向採集點",
    text: "做一個巨集依序執行 /targetnpc、/lockon、/automove，會自動選取畫面中最近的採集點並走過去，再按確定鍵採集。路線是直線，偶爾要用方向鍵修正面向。",
    macro: "/targetnpc\n/lockon\n/automove\n/ac 衝刺",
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

/**
 * 依素材名稱列出路線。原文的路線圖無法取得，這裡只整理文字步驟；
 * focus 是位置資料中和原文描述區域吻合的圓圈索引，地圖上會改用橘色標示。
 */
export interface GatherRoute {
  rating: string;
  loop: boolean;
  macro: boolean;
  macroNote?: string;
  steps: string[];
  focus?: number[];
  focusLabel?: string;
}

const CopperRoute: GatherRoute = {
  rating: "B-", loop: true, macro: false,
  steps: [
    "從島的左側中段開始，高低差大，移動時騎坐騎。",
    "敲銅礦，順路收靈銀礦。",
    "一圈還差 4 個點，補敲附近其他採集點湊滿 11 個就能循環。",
  ],
};

const TreeRoute: GatherRoute = {
  rating: "B-", loop: true, macro: false,
  steps: [
    "沿路砍樹，蜂巢和蘋果會一起收。",
    "一圈只有 10 棵，再多砍 1 棵湊滿 11 個點就能循環。",
  ],
};

const RiverRoute: GatherRoute = {
  rating: "A+", loop: true, macro: true, macroNote: "大部分路段可用",
  steps: [
    "沿著河的兩側來回採，甘蔗和藤蔓交替敲。",
    "大約兩成路段要騎坐騎飛過河。",
    "敲滿 11 個點後就會循環，沒有多餘副產物。",
  ],
};

export const GatherRoutes: Record<string, GatherRoute> = {
  "無人島石英": {
    rating: "SS+", loop: true, macro: true, macroNote: "不用加速",
    steps: [
      "飛到島中央最高的山頂。",
      "在第一個採集點左側邊緣放場標，天氣差時從營地也找得到山頂。",
      "用巨集走過去，按確定鍵採集，重複。點很近，不用調視角。",
      "一開始所有點都亮著時巨集會亂跑，先手動敲一圈，之後就會循環。",
      "一圈約 40 秒，石英和另外兩種礦一起收。原作者認為是最佳練等點。",
    ],
  },
  "無人島球藻": {
    rating: "S", loop: true, macro: true, macroNote: "加入加速",
    focus: [2, 3], focusLabel: "島東側的海",
    steps: [
      "到島東側的海裡，只繞海底的半圈。",
      "前 6 個點直接用巨集。",
      "之後每到一段，把視角往右或往下轉，讓下一個點成為畫面中唯一能選到的點，一圈約調 5 次。",
      "一圈約 1 分 30 秒。",
    ],
  },
  "無人島岩鹽": {
    rating: "S+", loop: false, macro: true,
    focus: [1], focusLabel: "右下的岩鹽洞",
    steps: [
      "去右下的岩鹽洞（6 顆，左上的洞只有 4 顆）。",
      "不急的話，可以先沿左側河流挖錫砂，順路進洞。",
      "敲完後進出一次副本（例如九宮幻卡室）刷新，再敲一輪。",
    ],
  },
  "無人島甘蔗": RiverRoute,
  "無人島藤蔓": RiverRoute,
  "無人島大理石": {
    rating: "A+", loop: true, macro: true, macroNote: "大部分路段可用",
    steps: [
      "大理石只有 7 塊，不夠 11 個點，要順路補採其他點。",
      "缺甘藍種子：往左上補 5 個種子點。",
      "缺錫砂：往右上補最近的 4 個錫砂點。",
    ],
  },
  "無人島棉花": {
    rating: "A-", loop: true, macro: false, macroNote: "只有約一半路段能用",
    focus: [1], focusLabel: "右下的棉花區",
    steps: [
      "去右下的棉花區。",
      "同區補敲 4 個麻，湊滿 11 個點就能循環。",
    ],
  },
  "無人島銅礦": { ...CopperRoute, focus: [1], focusLabel: "島的左側中段" },
  "無人島靈銀礦": CopperRoute,
  "無人島麻": {
    rating: "B-", loop: true, macro: false,
    focus: [0, 2, 3], focusLabel: "東邊海灘",
    steps: [
      "在東邊海灘，從北側的黏土一路採到南側的黏土。",
      "飛回北側，重複同一條路。",
    ],
  },
  "無人島蜂巢": TreeRoute,
  "無人島蘋果": TreeRoute,
  "無人島樹液": {
    rating: "D-", loop: false, macro: false,
    steps: [
      "沿路砍完一輪（約 11 個點），沒辦法繞成一圈。",
      "進出一次副本刷新全圖，再砍一輪。",
    ],
  },
};

export const GatherTipsSource = "https://forum.gamer.com.tw/C.php?bsn=17608&snA=22107";
