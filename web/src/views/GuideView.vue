<template>
  <div class="page guide-page">
    <div class="page-header">
      <div>
        <h1>開拓攻略</h1>
        <p class="subtitle">開拓等級、建築材料與遠征探索的整理，材料數量取自繁中服遊戲資料。</p>
      </div>
    </div>

    <div ref="tabsAnchor" class="tabs-anchor" />
    <nav class="guide-tabs segmented" aria-label="攻略章節">
      <template v-for="st in stages" :key="st.n">
        <span class="tab-stage" :class="{ active: curTab.stage === st.n }"><b>{{ st.n }}</b>{{ st.name }}</span>
        <button v-for="t in tabsOf(st.n)" :key="t.id" type="button" :class="{ active: tab === t.id }" @click="selectTab(t.id, $event)">
          <component :is="t.icon" :size="16" />{{ t.name }}
        </button>
      </template>
    </nav>

    <div class="chapter-bar">
      <span class="cb-stage">第 {{ curTab.stage }} 階・{{ stages[curTab.stage - 1].name }}</span>
      <span class="cb-desc">{{ curTab.desc }}</span>
    </div>

    <!-- 開始之前 -->
    <template v-if="tab === 'start'">
      <header class="sec-head">
        <h2>怎麼前往無人島</h2>
        <p>三個步驟就能開始開拓，不需要任何生產或採集職業等級。</p>
      </header>
      <ol class="step-cards">
        <li class="card step-card">
          <img :src="guideIcon(61411)" alt="無人島開拓記任務" class="step-img">
          <div class="step-body">
            <h3><span class="step-no">1</span>接任務</h3>
            <p>完成 6.0 主線劇情後，在<strong>舊薩雷安</strong>接受任務<strong>「出發！前往無人島！」</strong>。</p>
          </div>
        </li>
        <li class="card step-card">
          <img :src="guideIcon(60456)" alt="渡船" class="step-img">
          <div class="step-body">
            <h3><span class="step-no">2</span>找擺渡員</h3>
            <p>到<strong>拉諾西亞低地・莫拉比造船廠</strong>找<strong>無人島擺渡員 巴爾丁</strong>，之後隨時可以找他上島。</p>
          </div>
        </li>
        <li class="card step-card">
          <img :src="guideIcon(60446)" alt="等級提升" class="step-img">
          <div class="step-body">
            <h3><span class="step-no">3</span>升開拓等級</h3>
            <p>所有進度都看<strong>開拓等級</strong>，和能工巧匠、大地使者的職業等級無關。</p>
          </div>
        </li>
      </ol>

      <header class="sec-head">
        <h2>島上可以做什麼</h2>
        <p>每一項的詳細資料可以在其他頁面查看。</p>
      </header>
      <div class="tips-grid">
        <div v-for="t in tips" :key="t.title" class="card tip">
          <div class="tip-head">
            <img v-if="t.img" :src="guideIcon(t.img)" alt="" class="tip-img">
            <span v-else class="tip-icon"><component :is="t.icon" :size="20" /></span>
            <h3>{{ t.title }}</h3>
          </div>
          <p v-html="hl(t.text)" />
        </div>
      </div>
    </template>

    <!-- 基礎內容 -->
    <template v-else-if="tab === 'basics'">
      <header class="sec-head">
        <h2>基礎內容</h2>
        <p>開拓管理視窗、模式、經驗值、貨幣，以及耕地、牧場、工坊的基本規則。</p>
      </header>
      <div class="basics-grid">
        <section v-for="blk in [panel, modes]" :key="blk.title" class="card info-card">
          <h3>{{ blk.title }}</h3>
          <p class="muted" v-html="hl(blk.desc)" />
          <figure class="shot">
            <img :src="blk === panel ? Shots.mianban : Shots.moshi" :alt="blk.title + '的遊戲畫面'" loading="lazy">
            <figcaption>遊戲畫面，編號對應下方列表</figcaption>
          </figure>
          <ol class="num-list">
            <li v-for="it in blk.items" :key="it.name">
              <strong class="mode-name"><img v-if="blk === modes && modeIcons[it.name]" :src="guideIcon(modeIcons[it.name])" alt="" class="mode-ic">{{ it.name }}</strong><span v-html="hl(it.text)" />
            </li>
          </ol>
        </section>
      </div>

      <header class="sec-head sub">
        <h2>開拓經驗值與貨幣</h2>
      </header>
      <div class="basics-grid">
        <section class="card info-card">
          <h3>怎麼拿到開拓經驗值</h3>
          <figure class="shot">
            <img :src="Shots.jingyan2" alt="開拓經驗值的遊戲畫面" loading="lazy">
            <figcaption>遊戲畫面：開拓等級下方的經驗值條</figcaption>
          </figure>
          <table class="kv-table">
            <tr v-for="(e, i) in expSources" :key="e.name"><td><span class="ic-cell"><img :src="guideIcon(expIcons[i])" alt="">{{ e.name }}</span></td><td class="num">{{ e.exp }}</td></tr>
          </table>
        </section>
        <section v-for="(c, ci) in currencies" :key="c.name" class="card info-card">
          <h3 class="ic-title"><img :src="guideIcon(ci === 0 ? 65096 : 65097)" alt="">{{ c.name }}</h3>
          <figure class="shot">
            <img :src="ci === 0 ? Shots.jingyan3 : Shots.jingyan4" :alt="c.name + '的遊戲畫面'" loading="lazy">
            <figcaption>遊戲畫面：框起來的是目前持有的{{ c.name }}</figcaption>
          </figure>
          <div class="cur-cols">
            <div><div class="mini-label">用途</div><ul><li v-for="u in c.use" :key="u">{{ u }}</li></ul></div>
            <div><div class="mini-label">取得方式</div><ul><li v-for="g in c.get" :key="g">{{ g }}</li></ul></div>
          </div>
          <p v-if="c.note" class="note"><Lightbulb :size="15" /><span v-html="hl(c.note)" /></p>
        </section>
      </div>

      <header class="sec-head sub">
        <h2>工坊售價怎麼算</h2>
        <p>產品售價 = 基礎價值 × 受歡迎度 × 市場需求 × 工坊等級 ×（1 + 工坊氣勢 %）。倍率取自遊戲資料。</p>
        <p class="price-example">下面表格右邊的 <b>×1.4、×0.6</b> 是<b>售價倍率</b>：×1.0 是原價，×1.4 是多賣 40%，×0.6 是只剩 60%。<br>例：基礎價值 100 的產品，人氣火爆（×1.4）、嚴重供少於求（×1.6）、開拓工坊 III（×1.2）、工坊氣勢 20，售價約 100 × 1.4 × 1.6 × 1.2 × 1.2 ≈ <b>322</b>。</p>
      </header>
      <figure class="shot shot-wide">
        <img :src="Shots.gongfang" alt="受歡迎度與市場需求圖示的遊戲畫面" loading="lazy">
        <figcaption>遊戲畫面：左邊是受歡迎度的表情，右邊箱子數是市場需求（供需）</figcaption>
      </figure>
      <div class="factor-grid">
        <section v-for="(f, fi) in priceFactors" :key="f.name" class="card info-card">
          <h3 class="ic-title">
            <icon v-if="fi === 0" class="mji mji-popular-1 factor-ic" />
            <icon v-else-if="fi === 1" class="mji mji-box factor-ic" />
            <img v-else :src="factorImg[fi]" alt="">{{ f.name }}
          </h3>
          <p class="muted" v-html="hl(f.desc)" />
          <table class="kv-table">
            <tr class="kv-head"><th>{{ f.head[0] }}</th><th class="num">{{ f.head[1] }}</th></tr>
            <tr v-for="(r, ri) in f.rows" :key="r[0]">
              <td>
                <span class="ic-cell">
                  <img v-if="fi === 2" :src="guideIcon(buildingIcon(r[0].replace('開拓工坊 ', '開拓工坊 ')))" alt="">
                  <icon v-else-if="fi === 0" :class="'mji mji-popular-' + (ri + 1)" class="factor-row-ic" />
                  <MjiBox v-else-if="fi === 1" :count="ri" class="factor-row-box" />
                  <span v-else-if="fi === 3" class="lm-dots"><img v-for="k in ri" :key="k" :src="guideIcon(lmOrder[k - 1])" alt=""></span>
                  {{ r[0] }}
                </span>
              </td>
              <td class="num"><b>{{ r[1] }}</b><small v-if="pctText(r[1])" class="pct" :class="pctClass(r[1])">{{ pctText(r[1]) }}</small></td>
            </tr>
          </table>
        </section>
      </div>

      <header class="sec-head sub">
        <h2>耕地與牧場</h2>
      </header>
      <div class="basics-grid">
        <section v-for="f in farmTips" :key="f.name" class="card info-card">
          <h3 class="ic-title big"><img :src="guideIcon(buildingIcon(f.name))" alt="">{{ f.name }}</h3>
          <figure class="shot">
            <img :src="f.name === '耕地' ? Shots.zuowu : Shots.dongwu" :alt="f.name + '狀態圖示的遊戲畫面'" loading="lazy">
            <figcaption>{{ f.name === '耕地' ? '遊戲畫面：作物的生長階段與土壤濕潤度' : '遊戲畫面：動物的心情與飽足度' }}</figcaption>
          </figure>
          <ul class="dot-list feed-list">
            <li v-for="pt in f.points" :key="pt" :class="{ 'with-ic': feedIcon(pt) }"><img v-if="feedIcon(pt)" :src="guideIcon(feedIcon(pt))" alt=""><span v-html="tipHtml(pt)" /></li>
          </ul>
        </section>
      </div>

      <header class="sec-head sub">
        <h2>島上裝修（庭具）</h2>
      </header>
      <section class="card tip-card">
        <ul class="dot-list">
          <li>開拓據點可以擺放一般的<b>庭具</b>（長椅、小屋、水池等），最多 <b>90 個</b>。</li>
          <li>先把背包裡的庭具<b>登記到無人島庭具列表</b>，之後就能直接擺放，<b>登記和擺放都不會消耗</b>原本的庭具。</li>
          <li>庭具列表最多登記 <b>120 件</b>。比較貴的庭具（例如櫻花樹）可以跟朋友借來登記，登記完再還回去。</li>
          <li>假人、菜園這類特殊庭具不能擺在島上。</li>
          <li>改建過的建築，可以在門口的門牌換回低階的外觀；道路、斜坡、地面的外觀隨小島木屋等級開放，在小島木屋的門牌更換。換外觀要用<b>海島幻象棱晶</b>，配方在生產職的<b>秘笈第九卷</b>。</li>
          <li>島上可以放養寵物，最多 <b>40 隻</b>（可以全部放在同一區），可選的區域隨擴建變多；放在島上的寵物離島後一樣能叫出來。</li>
        </ul>
      </section>
    </template>

    <!-- 新手指引 -->
    <template v-else-if="tab === 'tutorial'">
      <header class="sec-head">
        <h2>新手指引</h2>
        <p>剛上島的五個新手任務，做完大約是開拓等級 4。</p>
      </header>
      <ol class="tut-list">
        <li v-for="(s, i) in tutorial" :key="s.title" class="card tut-card">
          <div class="tut-head">
            <span class="step-no">{{ i + 1 }}</span>
            <h3>{{ s.title }}</h3>
            <span class="tut-imgs"><img v-for="im in tutImgs[i]" :key="im" :src="guideIcon(im)" alt=""></span>
          </div>
          <ol class="tut-steps">
            <li v-for="st in s.steps" :key="st" v-html="hl(st)" />
          </ol>
          <p v-if="s.tip" class="note"><Lightbulb :size="15" /><span v-html="hl(s.tip)" /></p>
        </li>
      </ol>
      <p class="warn-note"><Lightbulb :size="16" />青船幣在開拓等級 9 之前很吃緊，除了擴建和改建，先別拿去買外觀。</p>

      <header class="sec-head sub">
        <h2>遊戲內的便利設定</h2>
      </header>
      <section class="card tip-card">
        <ul class="dot-list">
          <li><b>小地圖篩選採集點</b>：在無人島設定裡，可以只顯示需要的採集點種類（植物、樹木、岩石與礦物、土壤、水生），找特定素材時清爽很多。</li>
          <li><b>需求表排序與篩選</b>：開拓工坊的供給需求表可以依任一欄位升冪或降冪排序，也能依多個屬性和製作時間篩選。</li>
          <li><b>查看已結束的排班</b>：本週已經過去的生產日，仍然可以回頭看當天的排班。</li>
          <li><b>材料不足提醒</b>：排班時材料不夠，排班畫面和主畫面都會出現驚嘆號；出售清單裡會用紅字標出排班還需要的材料，提醒你別賣掉。</li>
          <li><b>收入報告</b>：會顯示每樣產品因供需造成的價格變動，可以對照這個網站的需求預測。</li>
        </ul>
      </section>
    </template>

    <!-- 種植與畜牧 -->
    <template v-else-if="tab === 'farm'">
      <header class="sec-head">
        <h2>各等級的種植與畜牧建議</h2>
        <p>依這個開拓等級已經能做的海島產品，算出哪些作物和畜產素材最常用在高價產品，再依耕地、牧場的格數分配。</p>
      </header>
      <div class="rank-picker" role="tablist" aria-label="開拓等級">
        <span class="mini-label">開拓等級</span>
        <button
          v-for="r in milestones"
          :key="r"
          type="button"
          role="tab"
          :aria-selected="farmRank === r"
          :class="{ active: farmRank === r, locked: r > myRank }"
          :title="r > myRank ? '還沒開放（目前開拓等級 ' + myRank + '）' : '開拓等級 ' + r"
          @click="farmRank = r"
        ><Lock v-if="r > myRank" :size="11" />{{ r }}</button>
      </div>
      <p class="farm-unlock muted">
        <b>開拓等級 {{ farmRank }}</b>：耕地 {{ crops.plots }} 塊、牧場 {{ animals.slots }} 隻・可以抓{{ catchText }}
        <template v-if="crops.newSeeds.length">・新種子：{{ crops.newSeeds.join('、') }}（{{ seedSource(farmRank) }}）</template>
      </p>

      <p v-if="farmRank > myRank" class="future-note"><Lock :size="14" />這是升到開拓等級 {{ farmRank }} 之後的建議，你目前是 {{ myRank }} 級。</p>
      <div class="farm-grid2" :class="{ 'farm-future': farmRank > myRank }">
        <section class="card info-card">
          <h3>耕地：建議種 {{ crops.plots }} 塊</h3>
          <ul class="advice-list">
            <li v-for="c in crops.items" :key="c.crop.id">
              <icon class="item" :class="'item-' + c.crop.icon" />
              <div class="al-name">
                <strong>{{ c.crop.name }}</strong>
                <span class="muted">用在 {{ c.crop.products.length }} 樣產品：{{ c.crop.products.slice(0, 4).join('、') }}{{ c.crop.products.length > 4 ? '…' : '' }}</span>
              </div>
              <span class="al-count"><b>{{ c.plots }}</b><small>塊</small></span>
            </li>
          </ul>
          <p class="note"><Lightbulb :size="15" />每塊收成 5 個，約 48 小時一次。多出來的作物可以做蔬菜飼料、高級蔬菜飼料。</p>
        </section>

        <section class="card info-card">
          <h3>牧場：建議養 {{ animals.slots }} 隻</h3>
          <div class="preset-pick" role="radiogroup" aria-label="牧場方案">
            <button type="button" role="radio" :aria-checked="pastPreset === 'calc'" :class="{ active: pastPreset === 'calc' }" @click="pastPreset = 'calc'">本站計算</button>
            <button v-for="ps in presetsFor" :key="ps.key" type="button" role="radio" :aria-checked="pastPreset === ps.key" :class="{ active: pastPreset === ps.key }" @click="pastPreset = ps.key">{{ ps.name }}</button>
          </div>
          <template v-if="curPreset">
            <p class="preset-desc">{{ curPreset.desc }}<span class="preset-src">出處：<a :href="curPreset.source.url" target="_blank" rel="noopener">{{ curPreset.source.name }}</a></span></p>
            <ul class="advice-list">
              <li v-for="row in presetRows" :key="row.a.id" :class="{ locked: !canCatchAt(row.a) }">
                <img :src="islandIcon(row.a.icon)" alt="">
                <div class="al-name">
                  <strong>{{ row.a.name }}<span class="badge">{{ SizeNames[row.a.size] }}</span><span v-if="isRare(row.a)" class="badge warn">要等時間或天氣</span><span v-if="!canCatchAt(row.a)" class="badge"><Lock :size="11" />還抓不到</span></strong>
                  <span class="muted">一般：{{ row.a.rewards[0].name }}・稀有：{{ row.a.rewards[1].name }}<template v-if="row.alt">・也可以換成{{ row.alt.name }}</template></span>
                </div>
                <span class="al-count"><b>{{ row.n }}</b><small>隻</small></span>
              </li>
              <li v-if="curPreset.free" class="preset-free">
                <div class="al-name"><strong>自由選擇</strong><span class="muted">攻略留給你自己決定，可以養喜歡的動物</span></div>
                <span class="al-count"><b>{{ curPreset.free }}</b><small>隻</small></span>
              </li>
            </ul>
            <p v-if="curPreset.note" class="note"><Lightbulb :size="15" />{{ curPreset.note }}</p>
          </template>
          <ul v-else class="advice-list">
            <li v-for="a in animals.items" :key="a.animal.id">
              <img :src="islandIcon(a.animal.icon)" alt="">
              <div class="al-name">
                <strong>{{ a.animal.name }}<span class="badge">{{ SizeNames[a.animal.size] }}</span><span v-if="isRare(a.animal)" class="badge warn">要等時間或天氣</span></strong>
                <span class="muted">一般：{{ a.leaving.name }}<template v-if="a.bonus">・稀有：{{ a.bonus.name }}</template><template v-if="a.alts.length">・也可以換成 {{ a.alts.map(x => x.name).join('、') }}</template></span>
              </div>
              <span class="al-count"><b>{{ a.count }}</b><small>隻</small></span>
            </li>
          </ul>
          <p class="note"><Lightbulb :size="15" />動物時鐘可以看稀有動物的出現時間；在「我的牧場」登記後會自動算出每天的素材。</p>
        </section>
      </div>
      <section class="card tip-card">
        <h3 class="ic-title"><img :src="guideIcon(buildingIcon('耕地'))" alt="">託管小技巧</h3>
        <ul class="dot-list">
          <li>開拓等級 7 改建後可以花青船幣讓魔法人偶<b>託管種植</b>、<b>託管飼養</b>，每天自動照顧、收成。</li>
          <li>想停止託管時要提早安排：<b>託管種植要提前 2 天</b>、<b>託管飼養要提前 1 天</b>通知取消。</li>
          <li>託管中的動物可以直接放生，放生時會<b>自動收取託管期間留下的素材</b>，不會浪費；抓到稀有動物但牧場滿了時，就放生一隻一般動物騰出位置。</li>
          <li>託管累積的素材可以一次全部收取，不用一格一格點。</li>
        </ul>
      </section>
    </template>

    <!-- 升級指引 -->
    <template v-else-if="tab === 'levelup'">
      <header class="sec-head">
        <h2>升級指引</h2>
        <p>每個等級區間該優先做什麼。詳細的解鎖內容在「等級與解鎖」。</p>
      </header>
      <div class="lv-list">
        <section v-for="(g, gi) in levelGuide" :key="g.range" class="card lv-card">
          <div class="lv-range"><small>開拓等級</small><b>{{ g.range }}</b></div>
          <div class="lv-body">
            <h3>{{ g.title }}</h3>
            <div v-if="lvIcons[gi]" class="lv-icons">
              <span v-for="ic in lvIcons[gi]" :key="ic.name" class="lv-ic"><img :src="guideIcon(ic.id)" alt="">{{ ic.name }}</span>
            </div>
            <ul class="dot-list"><li v-for="pt in g.points" :key="pt" v-html="hl(pt)" /></ul>
            <div v-if="g.list" class="lv-extra">
              <div class="mini-label">遠征探索建議先帶回</div>
              <div class="lv-chips">
                <span v-for="x in g.list" :key="x" class="lv-ic">
                  <icon v-if="matIcon(x)" class="item" :class="'item-' + matIcon(x)" />{{ x }}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <header class="sec-head sub">
        <h2>耕地編號</h2>
        <p>委託耕種的清單依下面的編號排列，不是照畫面上的位置；照編號種，清單才不會亂。</p>
      </header>
      <section class="card farm-card">
        <div class="farm-grid">
          <template v-for="(row, ri) in farmLayout" :key="ri">
            <span v-for="n in row" :key="n" class="farm-cell">{{ n }}</span>
          </template>
        </div>
        <div class="farm-legend muted">
          <span>↑ 高處</span>
          <span>低處・耕種小員在右下角 ↘</span>
        </div>
      </section>
    </template>

    <!-- 開拓等級 -->
    <template v-else-if="tab === 'rank'">
      <header class="sec-head">
        <h2>開拓等級</h2>
        <p>從 1 級升到 {{ maxRank }} 級共需 <strong>{{ fmt(totalExp) }}</strong> 經驗值。每一級列出升上去後可以做的事；點建築名稱可以直接看它的材料。</p>
        <p class="legend"><span class="badge">建築</span><span class="badge tool">開拓工具</span><span class="badge accent">其他解鎖</span></p>
      </header>
      <section class="card table-card">
        <div class="table-wrap">
          <table class="guide-table rank-table">
            <thead>
              <tr><th>等級</th><th class="num">升到下一級</th><th class="num">累計</th><th>解鎖內容</th></tr>
            </thead>
            <tbody>
              <tr v-for="r in rankRows" :key="r.rank" :class="{ milestone: r.unlocks.length || r.notes.length, 'row-locked': r.rank > myRank, 'row-current': r.rank === myRank }">
                <td><span class="rank-num">{{ r.rank }}</span><span v-if="r.rank === myRank" class="cur-tag">目前</span><Lock v-else-if="r.rank > myRank" :size="12" class="row-lock" /></td>
                <td class="num">{{ r.exp ? fmt(r.exp) : '最高等級' }}</td>
                <td class="num muted">{{ fmt(r.total) }}</td>
                <td class="unlock-cell">
                  <ul v-if="rankDetails[r.rank]" class="unlock-list">
                    <li v-for="(d, i) in rankDetails[r.rank]" :key="i" v-html="hl(d)" />
                  </ul>
                  <div v-for="q in rewardsAt(r.rank)" :key="q.name" class="rank-reward" :class="q.type">
                    <div class="rr-head">
                      <span class="rr-kind">{{ q.type === 'quest' ? (q.note === '外傳任務' ? '外傳任務' : '等級任務') : '成就' }}</span>
                      <strong>{{ q.name }}</strong>
                    </div>
                    <p v-if="q.type === 'quest'" class="rr-cond">{{ q.cond }}，找{{ q.npc }}接取。<template v-if="q.note && q.note !== '外傳任務'">{{ q.note }}。</template></p>
                    <p v-else class="rr-cond">開拓等級升到 {{ r.rank }} 級時取得<template v-if="q.title">，獲得稱號「{{ q.title }}」</template>。<template v-if="shopAt(r.rank).length">收購小員的商店新增：</template></p>
                    <div class="rr-items">
                      <span v-for="it in (q.type === 'quest' ? q.items : shopAt(r.rank))" :key="it.name" class="rr-item" :title="it.name">
                        <img :src="shopIcon(it.icon)" alt="">
                        <span>{{ it.name }}<b v-if="it.count > 1"> ×{{ fmt(it.count) }}</b></span>
                      </span>
                    </div>
                  </div>
                  <div class="unlock-badges">
                  <button v-for="b in r.unlocks" :key="b" type="button" class="badge build-link ic-badge" :title="'查看' + b + '的材料'" @click="goBuilding(b)"><img :src="guideIcon(buildingIcon(b))" alt="">{{ b }}<ArrowRight :size="13" /></button>
                  <span v-for="n in r.tools" :key="n" class="badge tool ic-badge"><img v-if="toolIcon(n)" :src="guideIcon(toolIcon(n))" alt="">{{ n }}</span>
                  <span v-for="n in r.notes" :key="n" class="badge accent ic-badge"><img v-if="toolIcon(n)" :src="guideIcon(toolIcon(n))" alt="">{{ n }}</span>
                  <button v-if="milestones.indexOf(r.rank) >= 0" type="button" class="badge build-link farm-link" @click="farmRank = r.rank; tab = 'farm'"><Sprout :size="13" />種植與畜牧建議<ArrowRight :size="13" /></button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <!-- 建築 -->
    <template v-else-if="tab === 'build'">
      <header class="sec-head">
        <h2>建築材料</h2>
        <p>每棟建築由 I 改建到 V，每一階都要先達到需要的開拓等級。</p>
      </header>
      <section v-for="g in buildingGroups" :key="g.name" class="card mat-table-card">
        <h3 class="mat-table-title ic-title big"><img :src="guideIcon(buildingIcon(g.name + ' V'))" alt="">{{ g.name }}</h3>
        <div class="mat-table">
          <div class="mt-row mt-head">
            <span>階段</span><span>開拓等級</span><span class="mt-mats-head">需要的材料</span>
          </div>
          <div v-for="b in g.items" :id="'b-' + b.key" :key="b.key" class="mt-row" :class="{ flash: flashKey === b.key, locked: (b.rank ?? 0) > myRank }">
            <span class="mt-name bd-name"><img :src="guideIcon(buildingIcon(b.name))" alt="">{{ stage(b.name) }}</span>
            <span class="mt-rank"><span class="rank-num">{{ b.rank }}</span><Lock v-if="(b.rank ?? 0) > myRank" :size="12" class="row-lock" /></span>
            <div class="mt-mats">
              <span v-for="m in b.mats" :key="m.pouch" class="mat-cell" :title="m.name">
                <icon class="item" :class="'item-' + m.icon" />
                <span class="mc-name">{{ m.name }}</span>
                <b>{{ m.count }}</b>
              </span>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- 地標 -->
    <template v-else-if="tab === 'landmark'">
      <header class="sec-head">
        <h2 class="ic-title big"><img :src="guideIcon(53927)" alt="">地標</h2>
        <p>每蓋好一個地標，開拓工坊的工坊氣勢上限就會提高（0～5 個地標：10／15／20／25／35／45）。地標用地最多 5 塊，蓋好的地標之後可以交材料換成別的。</p>
      </header>
      <section class="card mat-table-card">
        <div class="mat-table lm-table">
          <div class="mt-row mt-head">
            <span>地標</span><span>開拓等級</span><span class="mt-mats-head">需要的材料</span>
          </div>
          <div v-for="b in landmarks" :key="b.key" class="mt-row" :class="{ locked: (b.rank ?? 0) > myRank }">
            <span class="mt-name lm-name">
              <img :src="lmIcon(Permit.images[b.name])" alt="" class="lm-img">
              <span class="lm-text">
                <span class="lm-title">{{ b.name }}</span>
                <button v-if="b.how === 'exchange'" type="button" class="badge warn lm-link" @click="goPermit(b.name)">需兌換建造許可證書 ›</button>
                <button v-else-if="b.how === 'quest'" type="button" class="badge accent lm-link" @click="goPermit(b.name)">任務取得建造許可證書 ›</button>
              </span>
            </span>
            <span class="mt-rank"><span class="rank-num">{{ b.rank }}</span><Lock v-if="(b.rank ?? 0) > myRank" :size="12" class="row-lock" /></span>
            <div class="mt-mats">
              <span v-for="m in b.mats" :key="m.pouch" class="mat-cell" :title="m.name">
                <icon class="item" :class="'item-' + m.icon" />
                <span class="mc-name">{{ m.name }}</span>
                <b>{{ m.count }}</b>
              </span>
            </div>
          </div>
        </div>
      </section>
      <p class="muted lm-note">每個地標建造約需 11–12 小時。</p>
      <p class="source-note compact">地標開放等級：wrd.ffsusu.com 的整理。</p>

      <header class="sec-head sub-head">
        <h3>如何取得建造許可證書</h3>
        <p>
          獺獺噴泉、船景跳跳樂、小島魔法樹要先有<strong>建造許可證書</strong>才能蓋。完成任務「{{ Permit.unlockQuest }}」後，
          找開拓據點的<strong>貿易小員</strong>選「交換建造許可證書」，交出下面三種零件各 2 個就能換到。
          零件要用 <b>Lv90 生產職</b>製作，需要學會對應的<b>秘笈第十卷</b>；配方裡的各種精油是用「精選」取得的素材。
        </p>
      </header>
      <section v-for="{ lmName, p } in permitList" :id="'permit-' + lmName" :key="lmName" class="card permit-card" :class="{ flash: flashKey === 'permit-' + lmName }">
        <div class="permit-head">
          <img :src="lmIcon(Permit.images[lmName])" alt="" class="permit-lm">
          <div>
            <div class="permit-title">
              <h3>{{ lmName }}</h3>
              <span class="permit-name"><img :src="lmIcon(p.icon)" alt="">{{ p.name }}</span>
            </div>
            <p class="permit-cond">
              <template v-if="lmName === '船景跳跳樂'">把開拓據點的空地建築全部蓋完後接任務「{{ p.quest }}」，任務獎勵就會給一張證書；之後也能在貿易小員用零件兌換。</template>
              <template v-else-if="p.quest">完成任務「{{ p.quest }}」後，貿易小員的兌換清單才會出現這張證書。</template>
              <template v-else>完成「{{ Permit.unlockQuest }}」後就能在貿易小員兌換。</template>
            </p>
          </div>
        </div>
        <div class="permit-parts">
          <div v-for="part in p.parts" :key="part.name" class="part">
            <div class="part-head">
              <img :src="lmIcon(part.icon)" alt="">
              <div>
                <strong>{{ part.name }} <span class="part-count">×{{ part.count }}</span></strong>
                <span class="part-crafters" :title="'Lv90・' + part.crafters.map((c: string) => c + '秘笈第十卷').join('／')">{{ part.crafters.join('／') }}</span>
              </div>
            </div>
            <div class="part-mats">
              <span v-for="m in part.mats" :key="m.name" class="pm">
                <img :src="lmIcon(m.icon)" alt="">{{ m.name }} <b>×{{ m.count }}</b>
              </span>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- 兌換獎勵 -->
    <template v-else-if="tab === 'shop'">
      <header class="sec-head">
        <h2 class="ic-title big"><img :src="guideIcon(65096)" alt="">兌換獎勵</h2>
        <p>在開拓據點找<strong>收購小員</strong>，用開拓工坊賺的<b>青船幣</b>（<img :src="cowrieIcon" alt="" class="inline-ic">）或囤貨倉庫出貨換來的<b>綠島幣</b>（<img :src="greenIcon" alt="" class="inline-ic">）兌換。標示等級的獎勵要先取得對應開拓等級的成就才會出現在商店裡。</p>
      </header>
      <div class="shop-filter segmented">
        <button v-for="c in shopCats" :key="c" type="button" :class="{ active: shopCat === c }" @click="shopCat = c">
          {{ c }}<small>{{ shopCount(c) }}</small>
        </button>
      </div>
      <section v-for="g in shopGroups" :key="g.cat" class="card shop-card">
        <h3>{{ g.cat }}</h3>
        <div class="shop-grid">
          <div v-for="s in g.items" :key="s.item" class="shop-item" :class="{ locked: (s.rank ?? 0) > myRank }">
            <img :src="shopIcon(s.icon)" alt="" loading="lazy">
            <div class="si-body">
              <span class="si-name">{{ s.name }}<template v-if="s.count > 1"> ×{{ s.count }}</template></span>
              <span class="si-cost">
                <span v-if="s.blue" class="cost blue" title="青船幣"><img :src="cowrieIcon" alt="">{{ fmt(s.blue) }}</span>
                <span v-if="s.green" class="cost green" title="綠島幣"><img :src="greenIcon" alt="">{{ fmt(s.green) }}</span>
                <span v-if="s.rank" class="badge" :class="s.rank > myRank ? '' : 'accent'"><Lock v-if="s.rank > myRank" :size="11" />開拓等級 {{ s.rank }}</span>
              </span>
            </div>
          </div>
        </div>
      </section>
      <p class="muted lm-note">另外，種子也是用青船幣在收購小員那邊買，每顆 2 青船幣，種類隨開拓等級增加。</p>

      <!-- 貓耳小員票據 -->
      <section class="card shop-card favor-shop" :class="{ locked: myRank < 19 }">
        <h3 class="ic-title"><img :src="guideIcon(Favor.token.icon)" alt="">貓耳小員票據</h3>
        <p class="favor-desc">
          開拓等級 19 把建築都改建到最高、完成接下來的任務後，就能接<b>貓耳小員的委託</b>：每週 3 個（4 小時、6 小時、8 小時產品各一），交出指定的海島產品換票據。每週最多拿 <b>70 張</b>，身上最多放 <b>150 張</b>。票據在貿易小員那邊兌換：
        </p>
        <div class="favor-ex">
          <div v-for="x in Favor.exchange" :key="x.id" class="shop-item">
            <img :src="guideIcon(x.icon)" alt="">
            <div class="si-body">
              <span class="si-name">{{ x.name }}</span>
              <span class="si-cost"><span class="cost token"><img :src="guideIcon(Favor.token.icon)" alt="">{{ x.cost }}</span></span>
              <span class="fx-note">
                <template v-if="x.mount">集滿 {{ x.mount.cost }} 張交給貿易小員，換坐騎 <img :src="guideIcon(x.mount.icon)" alt="" class="inline-ic"><b>{{ x.mount.name }}</b>（共 {{ x.mount.cost * x.cost }} 張票據）</template>
                <template v-else>{{ x.note }}</template>
              </span>
            </div>
          </div>
        </div>
        <h4 class="crate-title"><img :src="guideIcon(21002)" alt="">無人島特殊配給貨箱可能開出</h4>
        <div v-for="g in Favor.crate" :key="g.cat" class="crate-group">
          <span class="crate-cat">{{ g.cat }}<small>{{ g.items.length }}</small></span>
          <div class="crate-items">
            <span v-for="it in g.items" :key="it.id" class="crate-it" :title="it.name"><img :src="guideIcon(it.icon)" alt="" loading="lazy">{{ it.name }}</span>
          </div>
        </div>
        <p class="source-note compact">貨箱內容參考 <a href="https://ffxiv.consolegameswiki.com/wiki/Sanctuary_Materiel_Container" target="_blank" rel="noopener">FFXIV Console Games Wiki</a>，物品名稱對照繁中服遊戲資料；每週張數參考 Icy Veins。</p>
      </section>
    </template>

    <!-- 遠征探索 -->
    <template v-else-if="tab === 'expedition'">
      <header class="sec-head">
        <h2 class="ic-title big"><img :src="guideIcon(53924)" alt="">遠征探索</h2>
        <p>從<strong>囤貨倉庫</strong>派魔法人偶到各區域探索。每個區域的<strong>稀有素材</strong>固定會帶回，其他素材隨機。</p>
        <div class="granary-facts">
          <div class="gf-main" :class="{ locked: myRank < 5 }">
            <img :src="guideIcon(buildingIcon('囤貨倉庫 I'))" alt="">
            <div>
              <small>開放條件</small>
              <strong>開拓等級 <b>5</b>・蓋好囤貨倉庫 I</strong>
            </div>
          </div>
          <div class="gf-main" :class="{ locked: myRank < 12 }">
            <img v-if="expImg['洞窟']" :src="expImg['洞窟']" alt="" class="gf-cave">
            <div>
              <small>洞窟</small>
              <strong>開拓等級 <b>12</b> 才能去</strong>
            </div>
          </div>
          <div class="gf-ups">
            <small>囤貨倉庫改建</small>
            <span v-for="b in granaryUps" :key="b.name" class="gf-up" :class="{ locked: b.rank > myRank }">{{ b.name.replace('囤貨倉庫 ', '') }}<b>Lv {{ b.rank }}</b></span>
          </div>
        </div>
      </header>
      <div class="exp-grid">
        <section v-for="e in expeditions" :key="e.area" class="card exp-card" :class="{ locked: expRank(e.area) > myRank }">
          <!-- 仿遊戲的探索地選擇畫面：地名、開放等級、稀有素材都疊在風景圖上 -->
          <div class="exp-hero" :style="expImg[e.area] ? { backgroundImage: 'url(' + expImg[e.area] + ')' } : {}">
            <h3>{{ e.area }}</h3>
            <span v-if="expRank(e.area) > myRank" class="exp-lock"><Lock :size="13" />開拓等級 {{ expRank(e.area) }} 開放</span>
            <div class="exp-rare" :title="e.rare.name">
              <icon class="item" :class="'item-' + e.rare.icon" />
              <div>
                <small>稀有素材・固定帶回</small>
                <strong>{{ e.rare.name }}</strong>
              </div>
            </div>
          </div>
          <div class="exp-label">可能帶回</div>
          <div class="exp-mats">
            <span v-for="m in e.mats" :key="m.pouch" class="mat-cell" :title="m.name">
              <icon class="item" :class="'item-' + m.icon" />
              <span class="mc-name">{{ m.name }}</span>
            </span>
          </div>
        </section>
      </div>

      <header class="sec-head sub">
        <h2>不採集方案：靠遠征、耕地、牧場供應工坊材料</h2>
        <p>玩家把每週遠征可能帶回的素材、耕地和牧場產量，跟工坊排班需要的材料一起計算，找出<b>完全不用自己採集</b>也夠用的組合。每週派遣的兩個探索地：</p>
      </header>
      <div class="nogather-grid">
        <section v-for="ng in noGather" :key="ng.rank" class="card nogather-card">
          <div class="ng-head">
            <span class="ng-rank"><small>開拓等級</small><b>{{ ng.rank }}</b></span>
            <div class="ng-areas">
              <span v-for="a in ng.areas" :key="a" class="ng-area" :style="{ backgroundImage: 'url(' + expImg[a] + ')' }">{{ a }}</span>
            </div>
          </div>
          <ul class="dot-list">
            <li v-for="pt in ng.points" :key="pt" v-html="hl(pt)" />
          </ul>
        </section>
      </div>
      <p class="source-note compact">不採集方案參考國服玩家「6.4 無人島全自動 一點不挖」方案（以國際服 6.4 的遠征資料計算，作者也說明不確定是否為最佳解）。實際收益會因每週需求而不同，建議搭配排班表使用。</p>
    </template>

    <nav class="chapter-nav" aria-label="上一章、下一章">
      <button v-if="prevTab" type="button" class="cn-btn prev" @click="selectTab(prevTab.id)">
        <small>上一章</small><span><ArrowLeft :size="16" />{{ prevTab.name }}</span>
      </button>
      <span class="cn-gap" />
      <button v-if="nextTab" type="button" class="cn-btn next" @click="selectTab(nextTab.id)">
        <small>下一章<template v-if="nextTab.stage !== curTab.stage">・進入第 {{ nextTab.stage }} 階</template></small>
        <span>{{ nextTab.name }}<ArrowRight :size="16" /></span>
      </button>
    </nav>

    <p class="source-note">
      等級經驗值、建築與地標材料、遠征素材取自繁中服遊戲資料；章節整理與「基礎內容」的遊戲畫面截圖來自 <a href="https://wrd.ffsusu.com/#/guide" target="_blank" rel="noopener">wrd.ffsusu.com</a>（原為簡體中文版畫面，圖上文字已改為繁中服用語）；工具、捕獸道具、種子與山洞的開放等級參考 FFXIV Console Games Wiki 等玩家資料；種植與畜牧建議依遊戲資料的產品材料計算。
    </p>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, Watch } from "vue-facing-decorator";
import { userRank } from "@/model/rankLock";
import { Compass, TrendingUp, Home, Landmark, Ship, Backpack, Sprout, PawPrint, Factory, Users, Package, ArrowRight, BookOpen, ListChecks, Rocket, Lightbulb, Gift, Lock, ArrowLeft } from "lucide-vue-next";
import ShopData from "@/data/islandShop.json";

interface ShopItem { item: number; name: string; icon: number; cat: string; count: number; blue: number | null; green: number | null; rank?: number | null }
const Shop = ShopData as ShopItem[];
const ShopCatOrder = ["坐騎", "寵物", "服裝", "時尚配飾與其他", "陸行鳥裝甲", "管弦樂琴樂譜", "九宮幻卡", "傢俱與庭具", "消耗品與素材"];
import PermitData from "@/data/landmarkPermit.json";
import RankRewards from "@/data/rankRewards.json";
import { guideIcon, buildingIcon, toolIcon, ModeIcons } from "@/model/guideIcons";
import { hl } from "@/model/highlight";
import MjiBox from "@/components/MjiBox.vue";
import ExpGrass from "@/assets/expedition/exp-grass.png";
import ExpStream from "@/assets/expedition/exp-stream.png";
import ExpForest from "@/assets/expedition/exp-forest.png";
import ExpBeach from "@/assets/expedition/exp-beach.png";
import ExpMountain from "@/assets/expedition/exp-mountain.png";
import ExpCave from "@/assets/expedition/exp-cave.png";
import ShotMianban from "@/assets/wrd/mianban.png";
import ShotMoshi from "@/assets/wrd/moshi.png";
import ShotJingyan2 from "@/assets/wrd/jingyan2.png";
import ShotJingyan3 from "@/assets/wrd/jingyan3.png";
import ShotJingyan4 from "@/assets/wrd/jingyan4.png";
import ShotGongfang from "@/assets/wrd/gongfang.png";
import ShotDongwu from "@/assets/wrd/dongwu.png";
import ShotZuowu from "@/assets/wrd/zuowu.png";
const lmIcons = import.meta.glob("@/assets/landmark/*.png", { eager: true, import: "default" }) as Record<string, string>;
const shopIcons = import.meta.glob("@/assets/shop/*.png", { eager: true, import: "default" }) as Record<string, string>;
import { cropAdvice, animalAdvice, Milestones, seedSource, canCatch } from "@/model/farmAdvice";
import { PasturePresets } from "@/model/pasturePresets";
import FavorShop from "@/data/favorShop.json";
import { islandIcon, isRare, SizeNames } from "@/model/island";
import { PanelFunctions, Modes, ExpSources, Currencies, PriceFactors, FarmTips, Tutorial, RankDetails, LevelGuide, FarmLayout } from "@/model/guideContent";
import "@/assets/items.css";
import { Island, ToolRanks, type Building, type Animal } from "@/model/island";

@Component({
  components: { Compass, TrendingUp, Home, Landmark, Ship, Backpack, Sprout, PawPrint, Factory, Users, Package, ArrowRight, BookOpen, ListChecks, Rocket, Lightbulb, Lock, MjiBox, ArrowLeft },
})
export default class GuideView extends Vue {
  @Prop({ default: null })
  solver!: any;

  get myRank() {
    return userRank(this.solver);
  }

  tab = "start";
  panel = PanelFunctions;
  modes = Modes;
  expSources = ExpSources;
  currencies = Currencies;
  priceFactors = PriceFactors;
  farmTips = FarmTips;

  /** 把（！）（？）換成遊戲內動物頭上的驚嘆號、問號泡泡 */
  tipHtml(pt: string) {
    return hl(pt)
      .replace("（！）", '<span class="cap-mark bang" title="動物跑掉">!</span>')
      .replace("（？）", '<span class="cap-mark ques" title="動物留下">?</span>');
  }
  tutorial = Tutorial;
  rankDetails = RankDetails;
  levelGuide = LevelGuide;

  /** 升級指引每一段提到的主要建築、工具（依 LevelGuide 的順序） */
  lvIcons: ({ name: string; id: number | undefined }[] | null)[] = [
    [{ name: "新手任務", id: 61411 }],
    [{ name: "小島木屋 II", id: buildingIcon("小島木屋 II") }, { name: "耕地", id: buildingIcon("耕地") }, { name: "牧場", id: buildingIcon("牧場") }, { name: "地標：風車／樹屋", id: buildingIcon("風車") }],
    [{ name: "開拓用銅鏟", id: toolIcon("開拓用銅鏟") }, { name: "囤貨倉庫 I", id: buildingIcon("囤貨倉庫 I") }, { name: "空地", id: buildingIcon("空地") }],
    [{ name: "開拓工坊", id: buildingIcon("開拓工坊 III") }, { name: "牧場", id: buildingIcon("牧場") }, { name: "耕地", id: buildingIcon("耕地") }],
    [{ name: "開拓工坊 IV", id: buildingIcon("開拓工坊 IV") }, { name: "新地標：小島庭園", id: buildingIcon("小島庭園") }],
  ];

  /** 「無人島銀礦 ×3」→ 素材圖示 id */
  matIcon(text: string) {
    const name = text.replace(/\s*×.*$/, "");
    const g = Island.gathering.find(x => x.name === name);
    if (g) return g.icon;
    for (const e of Island.expeditions) {
      if (e.rare.name === name) return e.rare.icon;
      const m = e.mats.find(x => x.name === name);
      if (m) return m.icon;
    }
    return 0;
  }
  farmLayout = FarmLayout;
  milestones = Milestones;
  farmRank = 7;

  /** 玩家整理的「不採集」方案：每週遠征組合與搭配 */
  noGather = [
    {
      rank: 10, areas: ["山", "草原"],
      points: [
        "3 間工坊，以「開拓工坊火藥」「海島骨拳」「海島獸牙耳墜」「海島手杖」等不需作物的產品為主，耕地種什麼都可以。",
        "牧場餵二級飼料，主要產出甲殼、尖牙、獸毛。",
        "石英、原木的用量接近遠征產量，建議平常多存一些。",
      ],
    },
    {
      rank: 16, areas: ["森林", "草原"],
      points: [
        "4 間工坊，搭配辣椒粉、新薯沙拉、紅菜湯等作物產品，和獸牙耳墜、繩索等畜產品。",
        "耕地以新薯、紅菜、紅彩椒為主（新薯 3 塊、紅菜和紅彩椒各 2 塊），其餘南瓜、洋蔥、番茄、高山蘿蔔、茄子各 1 塊。",
        "牧場餵二級飼料，獸毛、絨毛、羽毛、甲殼、尖牙、乳汁都要有產出。",
        "草葉、小樹枝、樹液的用量接近遠征產量，建議平常多存一些。",
      ],
    },
  ];

  /** 囤貨倉庫各階的改建等級 */
  granaryUps = Island.buildings.filter(b => b.name.startsWith("囤貨倉庫")).map(b => ({ name: b.name, rank: b.rank ?? 0 }));

  /** 遠征探索地的遊戲畫面（囤貨倉庫的探索地選擇畫面） */
  expImg: Record<string, string> = { 草原: ExpGrass, 溪流: ExpStream, 森林: ExpForest, 沙灘: ExpBeach, 山: ExpMountain, 洞窟: ExpCave };

  /** 囤貨倉庫 I（開拓等級 5）開放五個探索地，洞窟在 12 級 */
  expRank(area: string) {
    return area === "洞窟" ? 12 : 5;
  }

  /** 預設顯示目前等級適用的種植建議 */
  @Watch("myRank", { immediate: true })
  syncFarmRank(rank: number) {
    const ok = this.milestones.filter(m => m <= rank);
    this.farmRank = ok.length ? ok[ok.length - 1] : this.milestones[0];
  }
  seedSource = seedSource;
  islandIcon = islandIcon;
  isRare = isRare;
  SizeNames = SizeNames;

  get crops() {
    return cropAdvice(this.farmRank);
  }

  pastPreset = "calc";
  Favor = FavorShop;

  /** 目前等級的牧場格數適用的玩家方案 */
  get presetsFor() {
    return PasturePresets.filter(ps => ps.slots === this.animals.slots);
  }

  get curPreset() {
    return this.presetsFor.find(ps => ps.key === this.pastPreset) ?? null;
  }

  get presetRows() {
    const ps = this.curPreset;
    if (!ps) return [];
    return ps.animals
      .map(([id, n]) => ({
        a: Island.animals.find(x => x.id === id)!,
        n,
        alt: ps.alts?.[id] ? Island.animals.find(x => x.id === ps.alts![id]) : undefined,
      }))
      .filter(r => r.a)
      // 依體型（小→大），同體型再依名字排序
      .sort((x, y) => x.a.size - y.a.size || x.a.name.localeCompare(y.a.name, "zh-Hant"));
  }

  canCatchAt(a: Animal) {
    return canCatch(a, this.farmRank);
  }

  get animals() {
    return animalAdvice(this.farmRank);
  }

  get catchText() {
    const r = this.farmRank;
    if (r >= 8) return "小、中、大型動物";
    if (r >= 6) return "小、中型動物";
    return "小型動物";
  }
  flashKey = "";

  goBuilding(name: string) {
    const b = Island.buildings.find(x => x.name === name);
    if (!b) return;
    this.tab = "build";
    this.flashKey = b.key;
    this.$nextTick(() => {
      document.getElementById("b-" + b.key)?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => { if (this.flashKey === b.key) this.flashKey = ""; }, 2200);
    });
  }
  stages = [
    { n: 1, name: "入門" },
    { n: 2, name: "升級" },
    { n: 3, name: "進階" },
  ];
  tabs = [
    { id: "start", stage: 1, name: "開始之前", icon: Compass, desc: "還沒去過無人島：先接任務、了解怎麼前往島上。" },
    { id: "tutorial", stage: 1, name: "新手指引", icon: ListChecks, desc: "剛到島上：照著完成新手任務，蓋出第一棟木屋、開拓耕地。" },
    { id: "basics", stage: 1, name: "基礎內容", icon: BookOpen, desc: "新手任務做完後：開拓管理視窗、經驗值、貨幣與工坊售價等基本規則。" },
    { id: "levelup", stage: 2, name: "升級指引", icon: Rocket, desc: "開始升級：每個階段該做什麼、優先蓋哪些建築。" },
    { id: "farm", stage: 2, name: "種植與畜牧", icon: Sprout, desc: "耕地與牧場開放後（開拓等級 2 起）：每個等級建議種什麼、養什麼。" },
    { id: "build", stage: 2, name: "建築材料", icon: Home, desc: "要擴建或改建時查：每棟建築需要的材料。" },
    { id: "rank", stage: 2, name: "等級與解鎖", icon: TrendingUp, desc: "查表用：每個開拓等級需要的經驗值、解鎖內容與獎勵。" },
    { id: "expedition", stage: 3, name: "遠征探索", icon: Ship, desc: "開拓等級 5 起：派遣探索帶回素材，以及完全不採集的方案。" },
    { id: "landmark", stage: 3, name: "地標", icon: Landmark, desc: "中後期：地標可以提高工坊氣勢上限，這裡有建造許可證的取得方法。" },
    { id: "shop", stage: 3, name: "兌換獎勵", icon: Gift, desc: "累積青船幣與票據後：可以兌換的坐騎、寵物、服裝等獎勵。" },
  ];

  tabsOf(n: number) {
    return this.tabs.filter(x => x.stage === n);
  }

  get tabIndex() {
    return Math.max(0, this.tabs.findIndex(x => x.id === this.tab));
  }
  get curTab() {
    return this.tabs[this.tabIndex];
  }
  get prevTab() {
    return this.tabs[this.tabIndex - 1];
  }
  get nextTab() {
    return this.tabs[this.tabIndex + 1];
  }

  shopCats = ["全部", ...ShopCatOrder.filter(c => Shop.some(s => s.cat === c))];
  shopCat = "全部";
  cowrieIcon = islandIcon(65096);
  greenIcon = islandIcon(65097);

  shopCount(c: string) {
    return c === "全部" ? Shop.length : Shop.filter(s => s.cat === c).length;
  }

  get shopGroups() {
    return ShopCatOrder
      .filter(c => this.shopCat === "全部" || this.shopCat === c)
      .map(cat => ({ cat, items: Shop.filter(s => s.cat === cat).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)) }))
      .filter(g => g.items.length);
  }

  Permit = PermitData as any;
  guideIcon = guideIcon;
  hl = hl;
  // 遊戲畫面截圖（來源 wrd.ffsusu.com，圖上文字已改為繁中服用語）
  Shots = {
    mianban: ShotMianban, moshi: ShotMoshi, jingyan2: ShotJingyan2, jingyan3: ShotJingyan3,
    jingyan4: ShotJingyan4, gongfang: ShotGongfang, dongwu: ShotDongwu, zuowu: ShotZuowu,
  };
  buildingIcon = buildingIcon;
  toolIcon = toolIcon;
  modeIcons = ModeIcons;
  // 採集、製作、捕獸、牧場、耕地、工坊、建築
  expIcons = [82042, 23713, 23717, 53925, 53926, 53916, 53915];
  tutImgs = [[23713], [53919], [23702, 53926], [23717, 53925], [23712, 53916]];
  lmOrder = [53914, 53911, 53910, 53913, 53927];
  /** 售價因素的小圖：受歡迎度、市場需求用遊戲的表情與箱子圖示；工坊等級用開拓工坊；工坊氣勢的上限看地標，用地標圖示 */
  factorImg = ["", "", guideIcon(buildingIcon("開拓工坊 V")), guideIcon(53927)];

  /** 倍率換成「原價 +40%」這種好懂的說法 */
  pctText(v: string) {
    if (!v.startsWith("×")) return "";
    const pct = Math.round((parseFloat(v.slice(1)) - 1) * 100);
    return pct === 0 ? "原價" : (pct > 0 ? "+" : "−") + Math.abs(pct) + "%";
  }

  pctClass(v: string) {
    const n = parseFloat(v.slice(1));
    return n > 1 ? "up" : n < 1 ? "down" : "";
  }

  feedIcon(text: string) {
    if (text.startsWith("無人島果實飼料")) return 23710;
    if (text.startsWith("無人島蔬菜飼料")) return 27555;
    if (text.startsWith("無人島高級蔬菜飼料")) return 23711;
    return 0;
  }

  rewardsAt(rank: number): any[] {
    return (RankRewards as any[]).filter(q => q.rank === rank);
  }

  shopAt(rank: number) {
    return Shop.filter(s => s.rank === rank).map(s => ({ name: s.name, icon: s.icon, count: 1 }));
  }

  get permitList(): { lmName: string; p: any }[] {
    return Object.keys(this.Permit.permits).map(k => ({ lmName: k, p: this.Permit.permits[k] }));
  }

  selectTab(id: string, evt?: Event) {
    this.tab = id;
    const btn = (evt?.currentTarget as HTMLElement | undefined)
      ?? (document.querySelector(".guide-tabs button.active") as HTMLElement | null) ?? undefined;
    if (!evt) {
      this.$nextTick(() => {
        const b = document.querySelector(".guide-tabs button.active") as HTMLElement | null;
        const bar = b?.parentElement;
        if (b && bar) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
      });
    }
    const bar = btn?.parentElement;
    // 只橫向捲動分頁列，避免整頁跟著跳
    if (btn && bar) bar.scrollTo({ left: btn.offsetLeft - (bar.clientWidth - btn.offsetWidth) / 2, behavior: "smooth" });
    // 分頁列已經黏在上方時（或從頁尾按下一章），切換章節後回到章節開頭
    const anchor = this.$refs.tabsAnchor as HTMLElement | undefined;
    if (anchor && (anchor.getBoundingClientRect().top < 0 || !evt)) {
      const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-h")) || 0;
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      window.scrollTo({ top: anchor.getBoundingClientRect().top + window.scrollY - (mobile ? offset : 0) });
    }
  }

  goPermit(name: string) {
    const id = "permit-" + name;
    this.flashKey = id;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => { if (this.flashKey === id) this.flashKey = ""; }, 2200);
  }

  lmIcon(id: number) {
    const name = ("000000" + id).slice(-6) + ".png";
    const key = Object.keys(lmIcons).find(k => k.endsWith("/" + name));
    return key ? lmIcons[key] : "";
  }

  shopIcon(id: number) {
    const name = ("000000" + id).slice(-6) + ".png";
    const key = Object.keys(shopIcons).find(k => k.endsWith("/" + name));
    return key ? shopIcons[key] : "";
  }

  tips = [
    { icon: Backpack, title: "開拓包", img: 82042, text: "島上採集的素材放在獨立的開拓包，每種最多 999 個。把模式切到「收穫」就能直接採集。" },
    { icon: Package, title: "工具與設備", img: 23713, text: "開拓工具要先升開拓等級才做得出來；新工具能採到新的素材，擴張開拓據點則需要對應的開拓設備。" },
    { icon: Factory, title: "開拓工坊", img: 53916, text: "魔法人偶會自動製作海島產品並出口換成青船幣。排班就交給「排班表」頁面。" },
    { icon: Sprout, title: "耕地", img: 53926, text: "切到「播種」種下種子並澆水，作物會經過發芽、幼苗、開花後可以收成。" },
    { icon: PawPrint, title: "牧場", img: 53925, text: "用捕獸網、捕獸繩、睡眠球抓小、中、大型動物，帶回牧場飼養，每天可以收集畜產素材。稀有動物看「動物時鐘」。" },
    { icon: Users, title: "邀請朋友", text: "在開拓管理視窗的設定裡開放入島許可，小隊、部隊成員或好友就能來你的島玩。" },
  ];

  fmt(n: number) {
    return (n ?? 0).toLocaleString("en-US");
  }

  stage(n: string) {
    const m = n.match(/([IVX]+)$/);
    return m ? "第 " + m[1] + " 階" : n;
  }

  shortName(n: string) {
    return n.replace(/^無人島/, "").replace(/^海島/, "");
  }

  get maxRank() {
    return Island.ranks[Island.ranks.length - 1].rank;
  }

  get totalExp() {
    return Island.ranks.reduce((s, r) => s + r.exp, 0);
  }

  get rankRows() {
    const notes: Record<number, string[]> = {
      2: ["捕獸網（小型動物）"],
      6: ["捕獸繩（中型動物）"],
      8: ["捕獸用睡眠球（大型動物）"],
      12: ["尖尖山洞"],
      15: ["山洞擴建"],
    };
    const tools: Record<number, string[]> = {};
    for (const name of Object.keys(ToolRanks)) {
      const rank = ToolRanks[name];
      if (name === "空手") continue;
      (tools[rank] = tools[rank] ?? []).push(name);
    }
    let total = 0;
    return Island.ranks.map(r => {
      const row = {
        rank: r.rank,
        exp: r.exp,
        total,
        unlocks: Island.buildings.filter(b => b.rank === r.rank).map(b => b.name),
        tools: tools[r.rank] ?? [],
        notes: notes[r.rank] ?? [],
      };
      total += r.exp;
      return row;
    });
  }

  get buildingGroups() {
    const groups: { name: string; items: Building[] }[] = [];
    for (const b of Island.buildings) {
      const base = b.name.replace(/\s+[IVX]+$/, "");
      let g = groups.find(x => x.name === base);
      if (!g) groups.push(g = { name: base, items: [] });
      g.items.push(b);
    }
    return groups;
  }

  get landmarks() {
    return Island.landmarks;
  }

  get expeditions() {
    return Island.expeditions;
  }
}
</script>

<style lang="scss">
.guide-page {
  h2, h3 {
    margin: 0;
  }
}

.tabs-anchor {
  height: 0;
}

.permit-card,
.mt-row {
  scroll-margin-top: 80px;
}

/* 分頁列往下捲時固定在最上方 */
.guide-tabs {
  position: sticky;
  top: 8px;
  z-index: 30;
  margin-bottom: 8px;
  background: color-mix(in srgb, var(--surface-2) 94%, transparent);
  backdrop-filter: blur(10px);
  box-shadow: 0 0 0 8px var(--bg), 0 6px 14px -8px rgba(0, 0, 0, 0.25);

  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;

  button {
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 5px;
    min-height: 40px;
    padding: 0 9px;
    font-size: var(--fs-md);
    white-space: nowrap;
  }
}


/* 捕捉失敗時動物頭上的符號 */
.info-card .cap-mark {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  margin: 0 3px;
  vertical-align: -4px;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .45);
  font: 900 13px/1 Arial, sans-serif;
  color: #fff;
  text-shadow: 0 1px 1px rgba(0, 0, 0, .4);

  &.bang { background: radial-gradient(circle at 35% 30%, #ffb35c, #e0521b); }
  &.ques { background: radial-gradient(circle at 35% 30%, #7fd0ff, #2577d4); }
}

/* 章節分階段 */
.guide-tabs .tab-stage {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  padding: 0 6px 0 12px;
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--text-3);
  white-space: nowrap;

  &:not(:first-child) {
    margin-left: 6px;
    border-left: 1px solid var(--border);
  }

  b {
    display: grid;
    place-items: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 1.5px solid currentColor;
    font-size: 11px;
  }

  &.active { color: var(--accent-text); }
}

.chapter-bar {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin: 10px 0 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--accent-soft, var(--surface-2));
  font-size: var(--fs-md);

  .cb-stage {
    font-weight: 700;
    color: var(--accent-text);
    white-space: nowrap;
  }
  .cb-desc { color: var(--text-2); }
}

.chapter-nav {
  display: flex;
  align-items: stretch;
  gap: 12px;
  margin: 28px 0 8px;

  .cn-gap { flex: 1; }
}

.cn-btn {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 200px;
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  color: var(--text);
  font: inherit;
  cursor: pointer;
  transition: border-color var(--dur) var(--ease);

  &:hover { border-color: var(--accent); }
  small { font-size: var(--fs-sm); color: var(--text-3); }
  span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 16px;
    font-weight: 700;
  }
  &.prev { text-align: left; align-items: flex-start; }
  &.next {
    text-align: right;
    align-items: flex-end;
    border-color: var(--accent);
    span { color: var(--accent-text); }
  }
}

/* 章節標題：大 */
.sec-head {
  margin: 28px 0 14px;

  h2 {
    font-size: 24px;
    font-weight: 800;
    line-height: 1.3;
  }

  p {
    margin: 4px 0 0;
    color: var(--text-2);
    font-size: var(--fs-md);
  }
}

/* 開始之前：步驟 */
.step-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px !important;

  .step-img {
    width: 40px;
    height: 40px;
    margin: 2px 0 0;
    flex: none;
  }

  .step-body {
    min-width: 0;
  }

  .step-no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    margin-right: 6px;
    border-radius: 50%;
    background: var(--accent);
    color: #fff;
    font-size: 13px;
    font-weight: 800;
    vertical-align: 2px;
  }

  h3 {
    margin: 0;
    font-size: 17px;
  }

  p {
    margin: 4px 0 0;
    color: var(--text-2);
    font-size: 14px;
    line-height: 1.6;
  }
}

/* 開始之前：小知識（中） */
.tips-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.tip {
  padding: 18px 20px !important;

  .tip-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .tip-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background: var(--accent-soft);
    color: var(--accent-soft-text);
    flex: none;
  }

  h3 {
    font-size: 17px;
  }

  p {
    margin: 10px 0 0;
    color: var(--text-2);
    line-height: 1.7;
    font-size: var(--fs-sm);
  }
}

/* 基礎內容 */
.sec-head.sub {
  margin-top: 34px;

  h2 {
    font-size: 20px;
  }
}

.basics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 14px;
}

.factor-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.info-card {
  padding: 18px 20px !important;

  h3 {
    font-size: 18px;
    font-weight: 800;
  }

  > .muted {
    margin: 4px 0 10px;
    font-size: var(--fs-sm);
    line-height: 1.6;
  }
}

.num-list {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  counter-reset: n;
  display: flex;
  flex-direction: column;

  li {
    counter-increment: n;
    display: grid;
    grid-template-columns: 26px 150px minmax(0, 1fr);
    align-items: baseline;
    gap: 8px;
    padding: 7px 0;
    border-top: 1px solid var(--border);

    &::before {
      content: counter(n);
      font-weight: 800;
      color: var(--accent-text);
      font-variant-numeric: tabular-nums;
    }

    span {
      color: var(--text-2);
      font-size: var(--fs-sm);
    }
  }
}

.kv-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;

  th {
    padding: 0 0 5px;
    font-size: 12px;
    font-weight: 700;
    color: var(--text-3);
    text-align: left;
  }

  th.num {
    text-align: right;
  }

  .pct {
    display: inline-block;
    min-width: 46px;
    margin-left: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-3);
    text-align: right;

    &.up { color: var(--accent-text); }
    &.down { color: var(--danger, #d0453a); }
  }

  td {
    padding: 7px 0;
    border-top: 1px solid var(--border);
    font-size: var(--fs-md);
  }

  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
}

.price-example {
  margin-top: 8px !important;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--surface-2);
  font-size: 14px !important;
  line-height: 1.7;
}

.cur-cols {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 10px;

  ul {
    margin: 4px 0 0;
    padding-left: 18px;
    line-height: 1.7;
    font-size: var(--fs-sm);
  }
}

.mini-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
}

.note,
.warn-note {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--warn-bg);
  color: var(--warn-text);
  font-size: var(--fs-sm);
  line-height: 1.6;

  svg {
    flex: none;
    margin-top: 3px;
  }
}

.warn-note {
  margin-top: 16px;
  font-size: var(--fs-md);
}

.dot-list {
  margin: 8px 0 0;
  padding-left: 20px;
  line-height: 1.75;
  color: var(--text-2);

  li + li {
    margin-top: 2px;
  }
}

/* 種植與畜牧 */
.rank-picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  .mini-label {
    margin-right: 6px;
  }

  button {
    min-width: 42px;
    height: 38px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font: 800 var(--fs-md) / 1 var(--font);
    font-variant-numeric: tabular-nums;
    cursor: pointer;

    &:hover {
      border-color: var(--accent);
    }

    &.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
  }
}

.farm-unlock {
  margin: 12px 0 14px;
  font-size: var(--fs-md);
  line-height: 1.7;

  b {
    color: var(--text);
  }
}

.farm-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: start;
}

.preset-pick {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;

  button {
    padding: 5px 12px;
    border-radius: 99px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-2);
    font: 600 13px / 1.3 var(--font);
    cursor: pointer;

    &.active {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--accent-text);
    }
  }
}

.preset-desc {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-2);

  .preset-src {
    margin-left: 8px;
    font-size: 12px;
    color: var(--text-3);
  }
}

.advice-list li.preset-free {
  padding-left: 52px;
}

.advice-list {
  margin: 10px 0 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 0;
    border-top: 1px solid var(--border);
  }

  img {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    flex: none;
  }

  icon.item {
    flex: none;
    border-radius: 8px;
  }
}

.al-name {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }

  .muted {
    font-size: var(--fs-sm);
    line-height: 1.5;
  }
}

.al-count {
  flex: none;
  display: flex;
  align-items: baseline;
  gap: 2px;

  b {
    font-size: 22px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  small {
    color: var(--text-3);
  }
}

/* 新手指引 */
.tut-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tut-card {
  padding: 18px 20px !important;

  .step-no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--accent);
    color: #fff;
    font-weight: 800;
    flex: none;
  }
}

.tut-head {
  display: flex;
  align-items: center;
  gap: 10px;

  h3 {
    font-size: 18px;
  }
}

.tut-steps {
  margin: 12px 0 0;
  padding-left: 22px;
  line-height: 1.75;
  color: var(--text-2);
}

/* 升級指引 */
.lv-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.lv-card {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: 18px;
  padding: 18px 20px !important;
}

.lv-range {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent-soft-text);
  padding: 10px 6px;
  align-self: start;

  small {
    font-size: var(--fs-xs);
    font-weight: 700;
  }

  b {
    font-size: 24px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
}

.lv-body h3 {
  font-size: 18px;
  font-weight: 800;
}

.lv-extra {
  margin-top: 10px;
}

.lv-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.lv-icons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 6px 0 2px;
}

.lv-ic {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px 3px 3px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  font-size: 14px;
  font-weight: 600;

  img,
  icon.item {
    width: 28px;
    height: 28px;
    background-size: cover;
    border-radius: 6px;
    flex: none;
  }
}

.farm-card {
  padding: 20px !important;
  max-width: 460px;
}

.farm-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.farm-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 46px;
  border-radius: 8px;
  background: color-mix(in srgb, #8a6a3a 18%, var(--surface-2));
  border: 1px solid var(--border);
  font-weight: 800;
  font-size: 17px;
  font-variant-numeric: tabular-nums;
}

.farm-legend {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: var(--fs-sm);
}

/* 開拓等級 */
.unlock-cell {
  padding-top: 10px !important;
  padding-bottom: 10px !important;
}

.unlock-list {
  margin: 0 0 6px;
  padding-left: 18px;
  line-height: 1.7;
  font-size: 15px;
  color: var(--text);
}

.unlock-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
}

.guide-table td {
  vertical-align: top !important;
}

.guide-table td .rank-num {
  margin-top: 2px;
}
.table-card {
  padding: 6px 18px 10px !important;
}

.guide-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-md);

  th {
    text-align: left;
    font-size: var(--fs-xs);
    color: var(--text-3);
    font-weight: 700;
    padding: 12px 10px 8px;
    border-bottom: 2px solid var(--border);
    white-space: nowrap;
  }

  td {
    padding: 7px 10px;
    border-bottom: 1px solid var(--border);
    vertical-align: middle;
  }

  tr:last-child td {
    border-bottom: 0;
  }

  tr.milestone td {
    background: color-mix(in srgb, var(--accent-soft) 35%, transparent);
  }

  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  td .badge {
    margin: 2px 4px 2px 0;
  }
}

.rank-picker button.locked {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  filter: none;
  opacity: 0.55;
  color: var(--text-3);
  background: var(--surface-2);

  &.active {
    opacity: 1;
    background: var(--text-3);
    border-color: var(--text-3);
    color: #fff;
  }
}

.future-note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 12px 0 0;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--surface-2);
  font-size: 14px;
  color: var(--text-2);
}

.farm-future {
  opacity: 0.7;
}

.exp-card .exp-head:has(.lock-tag) {
  display: flex;
  align-items: center;
  gap: 8px;
}

.exp-card .lock-tag {
  margin-left: auto;
}

.lock-note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-2);
}

.rank-table .badge {
  font-size: 14px !important;
  padding: 3px 9px !important;
}

.rank-table .badge img {
  width: 20px;
  height: 20px;
}

.rank-table tr.row-locked td {
  opacity: 0.5;
  filter: grayscale(1);
}

.rank-table tr.row-current td {
  background: var(--accent-soft);
}

.cur-tag {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  font-weight: 700;
  color: var(--accent-text);
}

.row-lock {
  display: block;
  margin: 3px auto 0;
  color: var(--text-3);
}

.mt-rank .row-lock {
  display: inline-block;
  margin: 0 0 0 4px;
  vertical-align: middle;
}

.rank-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 6px;
  border-radius: 8px;
  background: var(--surface-3);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.sec-head .legend {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.badge.tool {
  background: var(--warn-bg);
  color: var(--warn-text);
  border-color: transparent;
}

.badge.farm-link {
  color: var(--positive);
}

.badge.build-link {
  cursor: pointer;
  font-family: inherit;
  transition: border-color var(--dur) var(--ease), color var(--dur) var(--ease);

  svg {
    opacity: 0.55;
  }

  &:hover {
    border-color: var(--accent);
    color: var(--accent-text);

    svg {
      opacity: 1;
    }
  }
}

.mt-row.flash {
  border-radius: 10px;
  animation: row-flash 2.2s var(--ease);
}

@keyframes row-flash {
  0%, 60% { background: var(--accent-soft); box-shadow: 0 0 0 6px var(--accent-soft); }
  100% { background: transparent; box-shadow: 0 0 0 6px transparent; }
}

/* 建築／地標：材料表 */
.rank-reward {
  margin: 8px 0;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--accent-soft, rgba(40, 160, 120, .08));
  border-left: 3px solid var(--accent, #2a8);

  &.achievement {
    background: rgba(200, 150, 40, .09);
    border-left-color: #c9962a;
  }
}

.rr-head {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.rr-kind {
  font-size: 13px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--accent, #2a8);
  color: #fff;

  .achievement & {
    background: #c9962a;
  }
}

.rr-cond {
  margin: 4px 0 6px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-2);
}

.rr-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rr-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px 3px 3px;
  border-radius: 8px;
  background: var(--surface, rgba(255, 255, 255, .7));
  font-size: 14px;

  img {
    width: 28px;
    height: 28px;
  }
}

.lm-table .mt-row {
  grid-template-columns: 230px 70px minmax(0, 1fr);
}

.sub-head {
  margin-top: 28px;

  h3 {
    margin: 0 0 6px;
    font-size: 19px;
  }

  p {
    line-height: 1.7;
  }
}

.permit-card {
  margin-bottom: 10px;
  padding: 14px 16px !important;
}

.permit-head {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 10px;

  .permit-lm {
    width: 48px;
    height: 48px;
    flex: none;
  }

  h3 {
    margin: 0;
    font-size: 17px;
  }
}

.permit-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}

.permit-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px 1px 2px;
  border-radius: 99px;
  background: var(--surface-2);
  font-size: 13px;
  font-weight: 600;

  img {
    width: 22px;
    height: 22px;
  }
}

.permit-cond {
  margin: 3px 0 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--text-2, inherit);
}

.permit-parts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 8px;
}

.part {
  border: 1px solid var(--border, rgba(127, 127, 127, .2));
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.part-head {
  display: flex;
  gap: 8px;
  align-items: center;

  img {
    width: 32px;
    height: 32px;
    flex: none;
  }

  > div {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  strong {
    line-height: 1.3;
    font-size: 14px;
  }
}

.part-count {
  font-weight: 700;
  color: var(--accent-text, #2a8);
}

.part-crafters {
  font-size: 12px;
  color: var(--text-3);
}

/* 素材改成換行的小標籤，不再一行一個 */
.part-mats {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 13px;

  .pm {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 7px 1px 1px;
    border-radius: 6px;
    background: var(--surface-2);

    img {
      width: 22px;
      height: 22px;
    }
  }
}

.lm-name {
  display: flex;
  gap: 10px;
  align-items: center;

  .lm-img {
    width: 48px;
    height: 48px;
    flex: none;
  }
}

.lm-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.lm-link {
  border: 0;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  white-space: normal;
  text-align: left;
}

.permit-card.flash {
  animation: row-flash 2.2s var(--ease);
}

.inline-ic {
  width: 18px;
  height: 18px;
  vertical-align: -4px;
}

.shop-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;

  button small {
    margin-left: 4px;
    opacity: .6;
    font-size: 12px;
  }
}

.shop-card {
  margin-bottom: 12px;

  h3 {
    margin: 0 0 10px;
    font-size: var(--fs-md, 15px);
  }
}

.favor-desc {
  margin: 6px 0 10px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-2);
}

.favor-ex {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 8px;
}

.fx-note {
  font-size: 13px;
  color: var(--text-2);
  line-height: 1.5;
}

.cost.token {
  color: var(--accent-text);
}

.crate-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 16px 0 8px;
  font-size: 16px;

  img {
    width: 32px;
    height: 32px;
  }
}

.crate-group {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  gap: 8px;
  padding: 8px 0;
  border-top: 1px solid var(--border);
}

.crate-cat {
  display: flex;
  flex-direction: column;
  font-size: 14px;
  font-weight: 700;

  small {
    font-size: 12px;
    font-weight: 500;
    color: var(--text-3);
  }
}

.crate-items {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.crate-it {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px 2px 2px;
  border-radius: 8px;
  background: var(--surface-2);
  font-size: 13px;

  img {
    width: 26px;
    height: 26px;
    border-radius: 5px;
  }
}

.shop-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 8px;
}

.shop-item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 8px;
  border: 1px solid var(--border, rgba(127, 127, 127, .2));
  border-radius: 8px;

  > img {
    width: 48px;
    height: 48px;
    flex: none;
  }
}

.si-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.si-name {
  font-weight: 600;
  line-height: 1.35;
  word-break: break-word;
}

.si-cost {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  font-size: 12px;

  .cost {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;

    img {
      width: 16px;
      height: 16px;
    }
  }

  .green {
    color: #3a9a5b;
  }
}

.lm-note {
  margin: 4px 0 0;
  font-size: var(--fs-sm);
  line-height: 1.6;
}

.mat-table-card {
  padding: 18px 20px !important;
  margin-bottom: 14px;
}

.mat-table-title {
  font-size: 19px;
  font-weight: 800;
  padding-bottom: 12px;
  margin-bottom: 4px !important;
  border-bottom: 2px solid var(--border);
}

.mat-table {
  display: flex;
  flex-direction: column;
}

.mt-row {
  display: grid;
  grid-template-columns: 110px 90px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--border);

  &:last-child {
    border-bottom: 0;
  }
}

.mat-table.no-rank .mt-row {
  grid-template-columns: 150px minmax(0, 1fr);
}

.mt-head {
  padding: 8px 0 6px;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
}

.mt-name {
  font-weight: 700;
  font-size: var(--fs-md);
}

.mt-mats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.mat-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 44px;
  padding: 3px 12px 3px 4px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  font-size: var(--fs-sm);

  icon.item {
    --scale: 0.85;
    flex: none;
    border-radius: 6px;
  }

  .mc-name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    line-height: 1.25;
  }

  b {
    font-size: var(--fs-md);
    font-variant-numeric: tabular-nums;
  }
}

/* 遠征探索 */
.tip-card {
  margin-top: 12px;

  .dot-list li {
    font-size: 15px;
    line-height: 1.7;
  }
}

.nogather-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 12px;
}

.ng-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.ng-rank {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent-text);
  flex: none;

  small {
    font-size: 10px;
    font-weight: 600;
  }

  b {
    font-size: 22px;
    line-height: 1.1;
  }
}

.ng-areas {
  display: flex;
  gap: 6px;
  flex: 1;
}

.ng-area {
  flex: 1;
  height: 56px;
  display: flex;
  align-items: flex-end;
  padding: 4px 8px;
  border-radius: 10px;
  background: center / cover no-repeat;
  color: #fff;
  font-weight: 800;
  font-size: 16px;
  text-shadow: 0 0 3px rgba(0, 0, 0, 0.9), 0 1px 2px rgba(0, 0, 0, 0.8);
}

.granary-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;

  small {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-3);
  }
}

.gf-main {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px 8px 8px;
  border-radius: 12px;
  background: var(--accent-soft);
  border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);

  img {
    width: 40px;
    height: 40px;
    flex: none;
  }

  .gf-cave {
    width: 64px;
    border-radius: 8px;
    object-fit: cover;
  }

  strong {
    font-size: 15px;
  }

  b {
    font-size: 20px;
    color: var(--accent-text);
  }
}

.gf-ups {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  padding: 8px 12px;
  border-radius: 12px;
  background: var(--surface-2);

  small {
    margin-right: 4px;
  }
}

.gf-up {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 99px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 13px;
  font-weight: 700;

  b {
    font-size: 12px;
    color: var(--accent-text);
  }
}

.exp-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.exp-card {
  padding: 18px 20px !important;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;

  .exp-hero {
    position: relative;
    margin: -18px -20px 0;
    min-height: 128px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    background: var(--surface-2) center / cover no-repeat;
    border-bottom: 1px solid var(--border);
  }

  /* 下半部加一層漸層，讓疊在圖上的字看得清楚 */
  .exp-hero::before {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0.35) 0%, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0) 55%, rgba(0, 0, 0, 0.45) 100%);
    pointer-events: none;
  }

  .exp-hero > * {
    position: relative;
  }

  .exp-hero h3 {
    margin: 0;
    color: #fff;
    font-size: 22px;
    letter-spacing: 2px;
    text-shadow: 0 0 3px rgba(0, 0, 0, 0.9), 0 1px 2px rgba(0, 0, 0, 0.8);
  }

  .exp-lock {
    position: absolute;
    top: 12px;
    right: 12px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 9px;
    border-radius: 99px;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
  }

  h3 {
    font-size: 19px;
    font-weight: 800;
  }
}

.exp-rare {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 4px;
  border-radius: 10px;
  background: rgba(255, 248, 230, 0.92);
  color: #8a5a00;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);

  icon.item {
    border-radius: 8px;
    flex: none;
  }

  > div {
    display: flex;
    flex-direction: column;
  }

  small {
    font-size: var(--fs-xs);
    font-weight: 600;
    opacity: 0.85;
  }

  strong {
    font-size: var(--fs-md);
  }
}

.exp-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--text-3);
  margin-bottom: -4px;
}

.exp-mats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;

  .mat-cell {
    min-height: 40px;
  }

  icon.item {
    --scale: 0.75;
  }
}

.guide-page .source-note:not(.compact) {
  margin-top: 28px;
}

@media (max-width: 1200px) {
  .factor-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tips-grid,
  .exp-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .mt-mats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .farm-grid2,
  .factor-grid,
  .basics-grid,
  .tut-list,
  .cur-cols {
    grid-template-columns: minmax(0, 1fr);
  }
  .num-list li {
    grid-template-columns: 22px minmax(0, 1fr);

    span {
      grid-column: 2;
    }
  }
  .lv-card {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .lv-range {
    flex-direction: row;
    gap: 8px;
    justify-self: start;
    padding: 6px 12px;
  }
  .step-cards,
  .tips-grid,
  .exp-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .sec-head h2 {
    font-size: 21px;
  }
  .mt-row,
  .mat-table.no-rank .mt-row,
  .lm-table .mt-row {
    grid-template-columns: 1fr auto;
    gap: 8px;
  }
  .mt-head {
    display: none;
  }
  .mt-rank::before {
    content: "開拓等級";
    margin-right: 6px;
    font-size: var(--fs-xs);
    color: var(--text-3);
  }
  .mt-mats {
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .chapter-nav { gap: 8px; }
  .cn-btn { min-width: 0; flex: 1; padding: 10px 12px; }
  .cn-btn span { font-size: 15px; }
  /* 手機：章節分頁改成一排左右滑動，固定在頂部列下方 */
  .guide-tabs {
    top: var(--topbar-h);
    box-shadow: 0 6px 14px -8px rgba(0, 0, 0, 0.25);
    display: flex;
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    margin-left: -14px;
    margin-right: -14px;
    padding-left: 14px;
    padding-right: 14px;
    border-radius: 0;
    border-left: 0;
    border-right: 0;
    scroll-padding: 0 14px;
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 24px), transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 24px), transparent 100%);

    &::-webkit-scrollbar {
      display: none;
    }

    button {
      flex: none;
      white-space: nowrap;
      font-size: var(--fs-sm);
      padding: 0 12px;
    }
  }
  /* 手機：步驟卡把編號、圖、標題排成一行 */
  .step-card {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr);
    column-gap: 12px;
    align-items: center;
    padding: 16px !important;

    .step-img {
      width: 44px;
      height: 44px;
      margin: 0;
    }

    h3 {
      margin: 0;
    }

    p {
      grid-column: 1 / -1;
      margin-top: 10px;
    }
  }
}

/* ---- 圖示輔助 ---- */
.step-img {
  width: 56px;
  height: 56px;
  display: block;
  margin: 2px 0 8px;
}

.tip-img {
  width: 40px;
  height: 40px;
  flex: none;
}

.mode-ic {
  width: 26px;
  height: 26px;
  vertical-align: middle;
  margin-right: 6px;
  border-radius: 6px;
}

.mode-name {
  display: inline-flex;
  align-items: center;
}

.num-list li:has(.mode-ic) {
  align-items: center;
}

.ic-cell {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  > img {
    width: 28px;
    height: 28px;
    flex: none;
  }
}

.lm-dots {
  display: inline-flex;
  min-width: 0;

  img {
    width: 22px;
    height: 22px;
    margin-right: -6px;
    border-radius: 4px;
    box-shadow: 0 0 0 1px var(--surface, #fff);
  }

  &:not(:empty) {
    margin-right: 6px;
  }
}

.ic-cell icon.factor-row-ic {
  --scale: 0.55;
  flex: none;
}

.ic-cell .factor-row-box icon.mji {
  --scale: 0.55;
}

.ic-title icon.factor-ic {
  --scale: 0.7;
  flex: none;
}

.ic-title {
  display: flex;
  align-items: center;
  gap: 8px;

  > img {
    width: 28px;
    height: 28px;
    flex: none;
    border-radius: 6px;
  }

  &.big > img {
    width: 40px;
    height: 40px;
  }
}

.feed-list li.with-ic {
  list-style: none;
  margin-left: -1.1em;
  display: flex;
  align-items: center;
  gap: 8px;

  img {
    width: 28px;
    height: 28px;
    flex: none;
  }
}

.tut-imgs {
  margin-left: auto;
  display: inline-flex;
  gap: 6px;

  img {
    width: 44px;
    height: 44px;
    border-radius: 8px;
  }
}

.ic-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding-left: 3px;

  img {
    width: 20px;
    height: 20px;
    border-radius: 4px;
  }
}

.bd-name {
  display: flex;
  align-items: center;
  gap: 8px;

  img {
    width: 40px;
    height: 40px;
    flex: none;
    border-radius: 6px;
  }
}

/* 關鍵字粗體：道具、建築、NPC、任務名稱等 */
.guide-page strong.kw,
strong.kw {
  font-weight: 700;
  color: var(--text);
}

/* 遊戲畫面截圖 */
.shot {
  margin: 10px 0 12px;

  img {
    display: block;
    max-width: min(100%, 380px);
    height: auto;
    border-radius: 8px;
    border: 1px solid var(--border);
    box-shadow: 0 2px 8px rgba(0, 0, 0, .08);
  }

  figcaption {
    margin-top: 4px;
    font-size: 12px;
    color: var(--text-3);
  }
}

.shot-wide {
  margin: 0 0 14px;

  img {
    max-width: min(100%, 420px);
  }
}

.note strong.kw,
.warn-note strong.kw {
  color: inherit;
}
</style>
