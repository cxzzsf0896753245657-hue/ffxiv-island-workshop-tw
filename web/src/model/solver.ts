import { CraftworkData, Region } from "@/data/data";
import { Config } from "./config";
import { SolverBG, WorkerInfo } from "./solver_bg";
import { ToShareCode } from "./share";
import { weekOf, nextResetTime, shareCodeOfWeek, parseShareCode } from "./weekly";

export class EventBus {
    hoverRecipeID: number = 0;
    hoverPositionX: number = 0;
    hoverPositionY: number = 0;

    public get HoverRecipeID() {
        return this.hoverRecipeID;
    }

    public get HoverPosX() {
        return this.hoverPositionX;
    }

    public get HoverPosY() {
        return this.hoverPositionY;
    }

    public onHoverEnter(id: number, x: number, y: number) {
        this.hoverRecipeID = id;
        this.hoverPositionX = x;
        this.hoverPositionY = y;
    }
    public onHoverExit(id: number) {
        if (id === this.hoverRecipeID) {
            this.hoverRecipeID = 0;
        }
    }
}

export class SolverProxy {
    solver: SolverBG = new SolverBG();

    /**
     * 資料Repo
     */
    public data: CraftworkData;

    /**
     * 配置
     */
    public config!: Config;

    /**
     * 事件Bus
     */
    public event!: EventBus;

    inited = false;

    /**
     * 平行求解用的 Worker 池（整週多佇列求解時使用）
     */
    pool: SolverBG[] = [];
    repoData?: [Uint16Array, Uint8Array, number];

    /**
     * 快取的預測需求列表
     */
    public predictDemands: number[][] = [];

    /**
     * 配方表
     */
    get Recipes() {
        return this.data.Recipes;
    }

    /**
     * 歡迎度表
     */
    get Popularity() {
        return this.data.Popularity;
    }

    /**
     * 是否為指定週次的獨立計算環境（例如下週）
     */
    isWeekView = false;

    /**
     * 獨立計算環境對應的週次
     */
    viewWeek = -1;

    /**
     * 已建立的各週計算環境
     */
    weekViews: Map<number, Promise<SolverProxy>> = new Map();

    /**
     * 取得指定週次的計算環境：使用該週內建的受歡迎度與需求趨勢，其餘設定與目前相同。
     * 本週（含以前）直接使用目前設定。
     */
    forWeek(week: number): Promise<SolverProxy> {
        if (week <= this.week)
            return Promise.resolve(this);
        let p = this.weekViews.get(week);
        if (!p) {
            p = SolverProxy.createWeekView(this, week);
            this.weekViews.set(week, p);
        }
        return p;
    }

    static async createWeekView(base: SolverProxy, week: number): Promise<SolverProxy> {
        const [pop, patterns] = parseShareCode(shareCodeOfWeek(week));
        const len = base.config.demandPatterns.length;
        const local: Record<string | symbol, any> = {
            _popPattern: pop,
            demandPatterns: Array.from({ length: len }, (_, i) => patterns[i] ?? 0),
            _autoWeeklyPattern: false,
            _appliedWeek: week,
        };
        const view = new SolverProxy();
        view.isWeekView = true;
        view.viewWeek = week;
        view.week = week;
        view.pool = base.pool;
        // 設定：受歡迎度與需求趨勢用該週的；其餘（等級、工坊數…）與目前共用，且不寫入儲存
        view.config = new Proxy(base.config, {
            get(target, key) {
                if (key === "popPattern") return local._popPattern;
                if (key === "autoWeeklyPattern") return false;
                if (key === "appliedWeek") return local._appliedWeek;
                if (key === "save") return () => { /* 不儲存 */ };
                if (key in local) return local[key];
                return Reflect.get(target, key);
            },
            set(target, key, value) {
                if (key === "popPattern") { local._popPattern = value; return true; }
                if (key in local || key === "autoWeeklyPattern" || key === "appliedWeek") { local[key] = value; return true; }
                return Reflect.set(target, key, value);
            },
        }) as Config;
        view.data.SetRegion(base.config.region);
        await view.init();
        view.pool = base.pool;
        view.week = week;
        return view;
    }

    constructor() {
        this.data = new CraftworkData(Region.Global);
        this.config = Config.load(this.Recipes.length);
        this.data.SetRegion(this.config.region);
        this.event = new EventBus();
    }

    async init() {
        if (this.inited)
            return;

        await this.solver.init();
        await this.loadData();
    }

    /**
     * 載入資料
     */
    async loadData() {
        const recipe = new Uint16Array(7 * this.Recipes.length);
        for (let i = 0; i < this.Recipes.length; i++) {
            const r = this.Recipes[i];
            recipe[i * 7 + 0] = r.Id;
            recipe[i * 7 + 1] = r.Theme0;
            recipe[i * 7 + 2] = r.Theme1;
            recipe[i * 7 + 3] = r.Level;
            recipe[i * 7 + 4] = r.Time;
            recipe[i * 7 + 5] = r.Price;
            recipe[i * 7 + 6] = r.Cost;
        }

        const cols = this.data.Popularity[0].length;
        const pops = new Uint8Array(this.data.Popularity.length * cols);
        for (let i = 0; i < this.data.Popularity.length; i++) {
            const r = this.data.Popularity[i];
            for (let j = 0; j < r.length; j++) {
                pops[i * cols + j] = r[j];
            }
        }

        await this.solver.init_repo(recipe, pops, cols);
        this.repoData = [recipe, pops, cols];
        // 資料變動時，舊的 Worker 池作廢
        if (!this.isWeekView) {
            this.pool.forEach(w => w.worker?.terminate());
            this.pool = [];
        }
        this.inited = true;

        // 更新快取
        await this.updatePredictDemands();
        await this.solver.set_pattern(this.popPattern);

        // 每週自動套用內建需求趨勢
        await this.applyWeeklyPattern();
        this.scheduleWeeklyUpdate();
    }

    /**
     * 最近一次自動套用的訊息（給畫面顯示用）
     */
    public weeklyNotice = "";
    weeklyTimer?: ReturnType<typeof setTimeout>;

    /**
     * 目前的無人島週次（由排程更新，畫面可直接綁定）
     */
    public week: number = weekOf();

    get currentWeek() {
        return this.week;
    }

    /**
     * 目前的需求趨勢是否就是本週內建的趨勢
     */
    get isCurrentWeekPattern() {
        const [pop, patterns] = parseShareCode(shareCodeOfWeek(this.week));
        if (pop !== this.popPattern)
            return false;
        const n = Math.min(patterns.length, this.config.demandPatterns.length);
        for (let i = 0; i < n; i++) {
            if (patterns[i] !== this.config.demandPatterns[i])
                return false;
        }
        return true;
    }

    /**
     * 套用本週的內建需求趨勢。
     * 自動模式下，每週只會自動套用一次；當週使用者手動改過的趨勢會保留到下週。
     * @param force 不論設定與週次，直接套用
     * @returns 是否有套用
     */
    async applyWeeklyPattern(force = false): Promise<boolean> {
        const week = weekOf();
        this.week = week;
        if (!force && (!this.config.autoWeeklyPattern || this.config.appliedWeek === week))
            return false;

        const [pop, patterns] = parseShareCode(shareCodeOfWeek(week));
        for (let i = 0; i < patterns.length && i < this.config.demandPatterns.length; i++) {
            this.config.demandPatterns[i] = patterns[i];
        }
        this.popPattern = pop;
        this.config.appliedWeek = week;
        this.config.save();
        await this.updatePredictDemands();
        this.weeklyNotice = `已自動套用第 ${week + 1} 週的需求趨勢`;
        return true;
    }

    /**
     * 在下一次每週重置（週二 16:00 台北時間）時自動更新；
     * 電腦睡眠喚醒或切回分頁時也會檢查一次。
     */
    scheduleWeeklyUpdate() {
        if (this.isWeekView)
            return;
        if (this.weeklyTimer)
            clearTimeout(this.weeklyTimer);
        const delay = Math.min(nextResetTime() - Date.now() + 5000, 6 * 3600 * 1000);
        this.weeklyTimer = setTimeout(async () => {
            await this.applyWeeklyPattern();
            this.scheduleWeeklyUpdate();
        }, Math.max(delay, 1000));

        if (!this.visibilityHooked && typeof document !== "undefined") {
            this.visibilityHooked = true;
            document.addEventListener("visibilitychange", () => {
                if (document.visibilityState === "visible")
                    this.applyWeeklyPattern();
            });
        }
    }
    visibilityHooked = false;

    /**
     * 當前歡迎度模式
     */
    get popPattern() {
        return this.config.popPattern;
    }

    set popPattern(val: number) {
        this.config.popPattern = val;
        this.solver.set_pattern(val);
    }

    /**
     * 當前區域
     */
    get region() {
        return this.config.region;
    }

    set region(val: Region) {
        this.config.region = val;
        this.data.SetRegion(val);
        this.loadData();
    }

    get shareLink() {
        const binary = new Uint8Array(Math.ceil(this.config.demandPatterns.length / 2) + 1);
        binary[0] = this.popPattern;
        for (let i = 0; i < this.config.demandPatterns.length; i++) {
            const p = this.config.demandPatterns[i];
            binary[Math.floor(i / 2) + 1] |= (p << (i % 2 === 0 ? 0 : 4));
        }
        return ToShareCode(binary);
    }

    /**
     * 從配置中的demandPatterns更新快取的需求
     */
    async updatePredictDemands() {
        for (let i = 0; i < 7; i++) {
            const result = await this.demandsFromPredict(this.config.demandPatterns, i);
            if (this.predictDemands.length <= i) {
                this.predictDemands.push(result);
            } else {
                this.predictDemands[i] = result;
            }
        }
    }
    /**
     * 根據預測值獲取指定日期的需求
     * @param day 
     * @returns 
     */
    getPredictDemands(day: number): number[] {
        return this.predictDemands[day];
    }

    /**
     * 生成指定幹勁的值
     * @param tension 幹勁
     * @returns Info
     */
    infoWithTension(tension: number): WorkerInfo {
        return new WorkerInfo(tension, this.config.maxTension, this.config.craftLevel, this.config.workers);
    }

    /**
     * 模擬求解。注意只考慮連擊
     * @param steps 配方
     * @param demands 當前需求值
     * @param tension 當前幹勁
     * @returns 
     */
    async simulateDetail(steps: number[], demands: number[], tension: number) {
        const arr = await this.solver.simulate(this.infoWithTension(tension), new Uint8Array(steps), new Int8Array(demands));
        return BatchValues.fromSteps(steps, arr);
    }

    /**
     * 模擬多個工坊同時工作的求解。注意只考慮連擊
     * @param workers 各個工坊的配方
     * @param demands 當前需求值
     * @param tension 當前幹勁
     * @returns 各個工坊的收益值
     */
    async simulateMulti(workers: WorkerSteps[], demands: number[], tension: number): Promise<BatchValues[]> {
        const seq = WorkerSteps.toU8Array(workers);
        const arr = await this.solver.simulate_multi(this.infoWithTension(tension), seq, new Int8Array(demands));

        const ret = [];
        for (let i = 0; i < workers.length; i++) {
            const worker = workers[i];
            const offset = i * 7;
            const batch = BatchValues.fromSteps(worker.steps, arr.slice(offset, offset + 1 + worker.steps.length));
            ret.push(batch);
        }
        return ret;
    }

    /**
     * 模擬一整週的求解。注意只考慮連擊
     * @param weekSteps 每一天的配方
     * @returns 
     */
    async simulateWeek(weekSteps: number[][]) {
        const batchValues = [];

        const demandChanges = []; // 各個配方的需求變動值
        for (let i = 0; i < this.Recipes.length; i++) {
            demandChanges.push(0);
        }
        let tensionAdd = 0;

        for (let i = 0; i < weekSteps.length; i++) {
            const daySteps = weekSteps[i];
            const demands = new Int8Array(this.predictDemands[i]);
            for (let j = 0; j < demandChanges.length; j++) {
                demands[j] -= demandChanges[j];
            }

            const stepArray = new Uint8Array(daySteps.length);
            for (let i = 0; i < daySteps.length; i++) {
                stepArray[i] = daySteps[i];
            }
            const arr = await this.solver.simulate(this.infoWithTension(tensionAdd), stepArray, demands);
            const values = BatchValues.fromSteps(daySteps, arr);
            batchValues.push(values);

            for (let j = 0; j < values.steps.length; j++) {
                const step = values.steps[j];
                if (j == 0) {
                    demandChanges[step] += (1 * this.config.workers);
                } else {
                    demandChanges[step] += (2 * this.config.workers);
                    tensionAdd += this.config.workers;
                }
            }
            if (tensionAdd >= this.config.maxTension)
                tensionAdd = this.config.maxTension;
        }

        return batchValues;
    }

    /**
     * 模擬一整週的求解。注意只考慮連擊
     * @param weekSteps 每一天每一個工坊的配方
     * @returns 
     */
    async simulateMultiWeek(weekSteps: WorkerSteps[][]) {
        const batchValues = [];

        const demandChanges = []; // 各個配方的需求變動值
        for (let i = 0; i < this.Recipes.length; i++) {
            demandChanges.push(0);
        }
        let tensionAdd = 0;

        for (let i = 0; i < weekSteps.length; i++) {
            const daySteps = weekSteps[i];
            const demands = [...this.predictDemands[i]];
            for (let j = 0; j < demandChanges.length; j++) {
                demands[j] -= demandChanges[j];
            }

            const values = await this.simulateMulti(daySteps, demands, tensionAdd);
            batchValues.push(values);

            for (let j = 0; j < daySteps.length; j++) {
                const steps = daySteps[j].steps;
                const worker = daySteps[j].worker;
                for (let k = 0; k < steps.length; k++) {
                    const step = steps[k];
                    if (k == 0) {
                        demandChanges[step] += (1 * worker);
                    } else {
                        demandChanges[step] += (2 * worker);
                        tensionAdd += worker;
                    }
                }
            }
            if (tensionAdd >= this.config.maxTension)
                tensionAdd = this.config.maxTension;
        }

        return batchValues;
    }

    /**
     * 依材料限制算出不能做的產品（不含手動停用的產品）
     */
    materialBannedRecipes(mode = this.config.materialMode, materials = this.config.materials): number[] {
        const mats = new Set(materials ?? []);
        if (!mode || mats.size === 0) return [];
        const out: number[] = [];
        for (const r of this.data.Recipes) {
            if (!r || !r.Id || !r.Ingredients) continue;
            const used = r.Ingredients.filter(x => x.Count > 0).map(x => x.Id);
            const hit = mode === 1 ? used.some(id => mats.has(id)) : used.some(id => !mats.has(id));
            if (hit) out.push(r.Id);
        }
        return out;
    }

    /**
     * 排班時實際停用的產品：設定裡停用的產品 + 材料限制排除的產品
     */
    get effectiveBanList(): number[] {
        const set = new Set<number>(this.config.defaultBanList ?? []);
        this.materialBannedRecipes().forEach(id => set.add(id));
        return Array.from(set);
    }

    /**
     * 使用指定的需求值求解當天的最優值
     * @param demands 
     * @param banList 
     * @param tension 
     * @returns 
     */
    async solveDayDetail(demands: number[], banList: number[], tension: number, maxTime: number = 24) {
        const banArr = new Uint8Array(banList);
        const demandArr = new Int8Array(demands);

        const info = this.infoWithTension(tension);
        const arr = await this.solver.solve_day(info, this.config.level, banArr, demandArr, maxTime, this.config.withCost);

        return BatchValues.fromSimulateArray(arr);
    }

    /**
     * 在已經設定了指定工坊的情況下求解當天最優值
     * @param demands 需求值
     * @param setWorkers 已設定的工坊情況
     * @param banList 停用列表
     * @param tension 幹勁
     * @param worker 當前求解的工坊數量
     * @param maxTime 最大工序時間
     * @returns 解，和對應已設定工坊的值
     */
    async solveMultiDay(demands: number[], setWorkers: WorkerSteps[], banList: number[], tension: number, worker: number, maxTime: number = 24) {
        const banArr = new Uint8Array(banList);
        const demandArr = new Int8Array(demands);
        const info = this.infoWithTension(tension);

        const set = WorkerSteps.toU8Array(setWorkers);
        const arr = await this.solver.solve_multi_day(info, this.config.level, banArr, set, demandArr, worker, maxTime, this.config.withCost);

        return BatchesValues.fromSingleWorkerArray(BatchValuesWithWorker.fromWorkerArrays(arr, worker));
    }

    /**
     * 解當天的多工坊最優值
     * @param demands 需求值
     * @param setWorkers 已設定的工坊情況
     * @param banList 停用列表
     * @param tension 幹勁
     * @param worker 當前求解的工坊數量
     * @param maxTime 最大工序時間
     * @returns 解，和對應已設定工坊的值
     */
    async solveDayDual(demands: number[], banList: number[], tension: number, worker: number, maxTime: number = 24) {
        const banArr = new Uint8Array(banList);
        const demandArr = new Int8Array(demands);
        const info = this.infoWithTension(tension);

        const arr = await this.solver.solve_day_dual(info, this.config.level, banArr, demandArr, worker, maxTime, this.config.withCost);
        return BatchesValues.fromArray(arr);
    }

    /**
     * 在已經設定了指定工坊的情況下求解當天的貓耳小員的請求
     * @param demands 需求值
     * @param setWorkers 已設定的工坊情況
     * @param banList 停用列表
     * @param tension 幹勁
     * @param favors 當前剩下的貓耳小員的請求
     * @param maxTime 最大工序時間
     * @returns 解，和對應已設定工坊的值
     */
    async solveDayFavor(demands: number[], setWorkers: WorkerSteps[], banList: number[], tension: number, favors: FavorItem[], worker: number, maxTime: number = 24) {
        const banArr = new Uint8Array(banList);
        const demandArr = new Int8Array(demands);
        const info = this.infoWithTension(tension);

        let modFavors: FavorItem[] = [];
        favors.forEach(item => {
            modFavors.push(item.clone());
        });

        setWorkers.forEach(worker => {
            modFavors.forEach(favor => favor.apply(worker));
        });

        const set = WorkerSteps.toU8Array(setWorkers);
        const arr = await this.solver.solve_day_favor(info, this.config.level, banArr, set, demandArr, FavorItem.toU8Array(modFavors), worker, maxTime, this.config.withCost);

        return BatchesValues.fromSingleWorkerArray(BatchValuesWithWorker.fromWorkerArrays(arr, worker));
    }

    /**
     * 使用指定的需求模式嘗試求解本週最優
     * @param banList 停用列表
     * @returns 
     */
    async solveWeek(banList: number[]): Promise<WorkerSteps[][]> {
        const info = this.infoWithTension(0);
        const banArr = new Uint8Array(banList);
        const patternArr = new Uint8Array(this.config.demandPatterns);

        const arr = await this.solver.solve_week(info, this.config.level, banArr, 24, this.config.withCost, patternArr);
        const batches = BatchValues.fromSimulateArray(arr);
        const result = [];
        for (let i = 0; i < batches.length; i++) {
            if (batches[i].steps.length > 0) {
                result.push([new WorkerSteps(info.workers, batches[i].steps)]);
            } else {
                result.push([]);
            }
        }
        return result;
    }

    /**
     * 使用指定的需求模式嘗試求解本週最優
     * @param banList 停用列表
     * @returns 
     */
    async solveWeekPartly(banList: number[], partID: number): Promise<[number, WorkerSteps[][]]> {
        const info = this.infoWithTension(0);
        const banArr = new Uint8Array(banList);
        const patternArr = new Uint8Array(this.config.demandPatterns);

        const arr = await this.solver.solve_week_part(info, this.config.level, banArr, 24, this.config.withCost, patternArr, partID);

        return [arr[0], WorkerSteps.fromSolverArray(arr.slice(1))];
    }

    /**
     * 平行求解所需的 Worker 數量：保留一個核心給畫面
     */
    get parallelism() {
        const cores = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 2;
        return Math.max(1, Math.min(8, cores - 1));
    }

    async ensurePool(n: number) {
        while (this.pool.length < n) {
            const bg = new SolverBG();
            await bg.init();
            if (this.repoData)
                await bg.init_repo(...this.repoData);
            this.pool.push(bg);
        }
    }

    /**
     * 以多個 Worker 平行求解整週（多佇列）。
     * 30 個子問題依序切成連續區塊，每個 Worker 處理一塊並共用自己的快取。
     * @returns [最高收益, 排班]
     */
    async solveWeekParallel(banList: number[], onProgress?: (done: number) => void): Promise<[number, WorkerSteps[][]]> {
        const total = 30;
        const n = this.parallelism;
        await this.ensurePool(n);
        const info = this.infoWithTension(0);
        const banArr = new Uint8Array(banList);
        const patternArr = new Uint8Array(this.config.demandPatterns);

        let done = 0;
        const results: Array<[number, number, WorkerSteps[][]]> = [];
        await Promise.all(this.pool.slice(0, n).map(async (bg, w) => {
            await bg.set_pattern(this.popPattern);
            await bg.solve_cache_clear();
            const begin = Math.floor(w * total / n), end = Math.floor((w + 1) * total / n);
            for (let id = begin; id < end; id++) {
                const arr = await bg.solve_week_part(info, this.config.level, banArr, 24, this.config.withCost, patternArr, id);
                results.push([arr[0], id, WorkerSteps.fromSolverArray(arr.slice(1))]);
                done++;
                onProgress?.(done);
            }
        }));

        // 與循序版本相同的選擇規則：收益最高者，同分取編號最小者
        results.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
        return results.length > 0 ? [results[0][0], results[0][2]] : [0, []];
    }

    /**
     * 解靜態貓票
     * @param banList 停用列表
     * @returns 
     */
    async solveWeekFavor(banList: number[], favors: FavorItem[], uniform = this.config.favorUniform): Promise<WorkerSteps[][]> {
        const info = this.infoWithTension(0);
        const banArr = new Uint8Array(banList);
        const patternArr = new Uint8Array(this.config.demandPatterns);

        const arr = await this.solver.solve_week_favor(info, this.config.level, banArr, 24, this.config.withCost, patternArr, FavorItem.toU8Array(favors), uniform);
        return WorkerSteps.fromSolverArray(arr);
    }

    /**
     * 清理求解快取
     * @returns 
     */
    solveCacheClear(): Promise<void> {
        return this.solver.solve_cache_clear();
    }

    /**
     * 從已有的歷史資料包推測變化模式
     * @param packets 資料包
     * @returns 變化模式
     * @deprecated 請使用 predictFromPacketsAdv
     */
    async predictFromPackets(packets: Uint8Array[]) {
        const days = packets.length;
        const objs = packets[0].length - 2;
        const array = new Uint8Array(days * objs);
        for (let i = 0; i < packets.length; i++) {
            const np = packets[i].slice(2);
            for (let j = 0; j < objs; j++) {
                array[j * days + i] = np[j];
            }
        }

        const result = await this.solver.pattern_predict(array, packets.length);
        const arr = [];
        for (let i = 0; i < result.length; i++) {
            arr.push(result[i]);
        }
        return arr;
    }

    /**
     * 從已有的歷史資料包推測變化模式
     * @param packets 資料包
     * @param lastDemand 上週最後一天的需求真實值
     * @returns 可能的變化模式
     */
    async predictFromPacketsAdv(packets: Uint8Array[], lastDemand: Uint8Array) {
        const days = packets.length;
        const objs = packets[0].length - 2;
        const array = new Uint8Array((days + 1) * objs);
        for (let i = 0; i < objs; i++) {
            array[i * (days + 1)] = lastDemand[i];
            for (let j = 0; j < days; j++) {
                const np = packets[j].slice(2);
                array[i * (days + 1) + j + 1] = np[i];
            }
        }

        const result = await this.solver.pattern_predict_adv(array, days);
        const arr = [];
        for (let i = 0; i < result.length; i++) {
            arr.push(result[i]);
        }
        return arr;
    }

    /**
     * 根據變化模式推測指定日期的需求
     * @param pattern 變化模式
     * @param day 日期
     * @returns 需求
     */
    async demandsFromPredict(pattern: number[], day: number) {
        const array = new Uint8Array(pattern);
        const result = await this.solver.pattern_demand(array, day);
        const arr = [];
        for (let i = 0; i < result.length; i++) {
            arr.push(result[i]);
        }
        return arr;
    }
}

export class Batch {
    /**
     * 當前批次執行完畢後的預計收益
     */
    public value: number;
    /**
     * 當前批次的步驟數量
     */
    public count: number;
    /**
     * 當前批次的步驟
     */
    public steps: number[];

    constructor(value: number, count: number, steps: number[]) {
        this.value = value;
        this.count = count;
        this.steps = steps;
    }

    static fromArray(array: Uint16Array): Batch {
        const value = array[0];
        const count = array[1];
        const steps = [];
        for (let i = 2; i < 8; i++) {
            if (array[i] != 0)
                steps.push(array[i]);
        }
        return new Batch(value, count, steps);
    }

    static fromSimulateArray(array: Uint16Array): Batch[] {
        const result = [];
        for (let i = 0; i < array.length; i += 8) {
            result.push(Batch.fromArray(array.slice(i, i + 8)));
        }
        return result;
    }
}

export class BatchValues extends Batch {
    /**
     * 每一步驟的收益。注意連擊後收益會自動乘2
     */
    public stepValues: number[];

    public cost: number;

    constructor(value: number, cost: number, steps: number[], values: number[]) {
        super(value, steps.length, steps);

        this.cost = cost;
        this.stepValues = values;
    }

    static fromSteps(steps: number[], values: Uint16Array) {
        let value = 0;
        const valueArr = [];
        for (let i = 1; i < values.length; i++) {
            value += values[i];
            valueArr.push(values[i]);
        }
        return new BatchValues(value, values[0], steps, valueArr);
    }

    static fromArray(array: Uint16Array): BatchValues {
        const value = array[0];
        const cost = array[1];
        // const count = array[2];
        const steps = [];
        for (let i = 3; i < 9; i++) {
            if (array[i] != 0)
                steps.push(array[i]);
        }
        const values = [];
        for (let i = 9; i < 15; i++) {
            values.push(array[i]);
        }
        return new BatchValues(value, cost, steps, values);
    }

    static fromSimulateArray(array: Uint16Array): BatchValues[] {
        const result = [];
        for (let i = 0; i < array.length; i += 15) {
            result.push(BatchValues.fromArray(array.slice(i, i + 15)));
        }
        return result;
    }
}

export class BatchValuesWithWorker extends BatchValues {
    /**
     * 已有步驟的收益
     */
    public workerVal: number;
    /**
     * 已有步驟的成本
     */
    public workerCost: number;
    /**
     * 當前步驟的工坊數量
     */
    public workers: number;

    constructor(workers: number, workerValue: number, workerCost: number, value: number, cost: number, steps: number[], values: number[]) {
        super(value, cost, steps, values);

        this.workers = workers;
        this.workerVal = workerValue;
        this.workerCost = workerCost;
    }

    static fromWorkerArray(array: Uint16Array, workers: number): BatchValuesWithWorker {
        const value = array[0];
        const cost = array[1];
        const batch = BatchValues.fromArray(array.slice(2));
        return new BatchValuesWithWorker(workers, value, cost, batch.value, batch.cost, batch.steps, batch.stepValues);
    }

    static fromWorkerArrays(array: Uint16Array, workers: number): BatchValuesWithWorker[] {
        const result = [];
        for (let i = 0, j = 0; i < array.length; i += 17, j++) {
            result.push(BatchValuesWithWorker.fromWorkerArray(array.slice(i, i + 17), workers));
        }
        return result;
    }
}

// 多工坊 Batch 值
export class BatchesValues {
    batches: BatchValuesWithWorker[] = [];
    cost: number = 0;
    value: number = 0;

    constructor(value: number, cost: number, batches: BatchValuesWithWorker[]) {
        this.value = value;
        this.cost = cost;
        this.batches = batches;
    }

    static fromArray(array: Uint16Array): BatchesValues[] {
        let offset = 0;
        const values = [];
        while (offset < array.length) {
            const batches = [];
            const value = array[offset++];
            const cost = array[offset++];
            const count = array[offset++];
            for (let i = 0; i < count; i++) {
                const worker = array[offset++];
                const value = array[offset++];
                const cost = array[offset++];
                const step = array[offset++];
                const steps = [];
                for (let j = 0; j < 6; j++) {
                    steps.push(array[offset++]);
                }
                const values = [];
                for (let j = 0; j < 6; j++) {
                    values.push(array[offset++]);
                }
                steps.length = step;
                values.length = step;
                const val = new BatchValuesWithWorker(worker, 0, 0, value, cost, steps, values);
                batches.push(val);
            }
            const batch = new BatchesValues(value, cost, batches);
            values.push(batch);
        }
        return values;
    }

    static fromSingleWorkerArray(batches: BatchValuesWithWorker[]): BatchesValues[] {
        const arr = [];
        for (let i = 0; i < batches.length; i++) {
            const element = batches[i];
            arr.push(new BatchesValues(element.value * element.workers, element.cost * element.workers, [element]));
        }
        return arr;
    }
}

export class WorkerSteps {
    worker: number = 1;
    steps: number[] = [];

    /**
     * 
     * @param worker 工坊數量
     * @param steps 步驟，最多6步
     */
    constructor(worker: number, steps: number[]) {
        this.worker = worker;
        if (steps.length > 6)
            steps = steps.slice(0, 6);
        this.steps = steps;
    }

    clone(): WorkerSteps {
        return new WorkerSteps(this.worker, this.steps.slice());
    }

    setU8Array(arr: Uint8Array) {
        arr[0] = this.worker;
        for (let i = 0; i < this.steps.length; i++) {
            arr[1 + i] = this.steps[i];
        }
        for (let i = this.steps.length; i < 6; i++) {
            arr[1 + i] = 0;
        }
    }

    getRecipeProduct(id: number) {
        let count = 0;
        for (let i = 0; i < this.steps.length; i++) {
            if (this.steps[i] == id) {
                count += (i == 0 ? 1 : 2) * this.worker;
            }
        }
        return count;
    }

    static toU8Array(steps: WorkerSteps[]) {
        const seq = new Uint8Array(steps.length * 7);
        for (let i = 0; i < steps.length; i++) {
            steps[i].setU8Array(seq.subarray(i * 7));
        }
        return seq;
    }

    static fromSolverArray(array: Uint16Array): WorkerSteps[][] {
        const result = [];
        let offset = 0;
        while (offset < array.length) {
            const value = array[offset++];
            const cost = array[offset++];
            const workers = array[offset++];
            const arr = [];
            for (let i = 0; i < workers; i++) {
                const worker = array[offset++];
                const seq = array[offset++];
                const steps = [];
                for (let j = 0; j < 6; j++) {
                    steps.push(array[offset++]);
                }
                offset += 6;
                steps.length = seq;
                arr.push(new WorkerSteps(worker, steps));
            }
            result.push(arr);
        }

        return result;
    }
}

export class FavorItem {
    id: number;
    num: number;

    constructor(id: number, num: number) {
        this.id = id;
        this.num = num;
    }

    clone(): FavorItem {
        return new FavorItem(this.id, this.num);
    }

    setU8Array(arr: Uint8Array) {
        arr[0] = this.id;
        arr[1] = Math.max(this.num, 0);
    }

    apply(worker: WorkerSteps) {
        for (let i = 0; i < worker.steps.length; i++) {
            if (this.id == worker.steps[i]) {
                this.num -= (i == 0 ? 1 : 2) * worker.worker;
            }
        }
    }

    static toU8Array(items: FavorItem[]) {
        const seq = new Uint8Array(items.length * 2);
        for (let i = 0; i < items.length; i++) {
            items[i].setU8Array(seq.subarray(i * 2));
        }
        return seq;
    }
}