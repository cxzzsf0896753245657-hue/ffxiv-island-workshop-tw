import { Region } from "@/data/data";

const CONFIG_KEY = "MJICraftworksConfig";

export class Config {

  _region: Region = Region.CN;
  _level: number = 20;
  _maxTension: number = 45;
  _craftLevel: number = 4;
  _workers: number = 4;
  _popPattern: number = 1;
  _withCost: boolean = false;
  _styleStepWidth: boolean = false;
  _totalDemand: boolean = false;
  _hideIngredients: boolean = false;
  _showNetValue: boolean = false;
  _showItemPopup: boolean = true;
  _differentWorkers: number = 2;
  _defaultBanList: number[] = [];
  _autoWeeklyPattern: boolean = true;
  /** 材料限制：0 不限制、1 排除選取的材料、2 只用選取的材料 */
  _materialMode: number = 0;
  /** 依請求排班時，所有工坊排同一套班表 */
  _favorUniform: boolean = true;
  _materials: number[] = [];
  /** 最近一次自動套用（或手動確認）需求趨勢的週次 */
  _appliedWeek: number = -1;

  /**
   * 需求變化規律表
   */
  public demandPatterns: number[] = [];

  /**
   * 資料區域
   */
  public get region() {
    return this._region;
  }
  public set region(val: Region) {
    this._region = val;
    this.save();
  }

  /**
   * 開拓等級，用於過濾配方，1-10
   */
  public get level() {
    return this._level;
  }
  public set level(val: number) {
    this._level = val;
    this.save();
  }

  /**
   * 最大幹勁
   */
  public get maxTension() {
    return this._maxTension;
  }
  public set maxTension(val: number) {
    this._maxTension = val;
    this.save();
  }

  /**
   * 工坊等級，0-2
   */
  public get craftLevel() {
    return this._craftLevel;
  }
  public set craftLevel(val: number) {
    this._craftLevel = val;
    this.save();
  }

  /**
   * 同時執行的工房數量（1-3）
   */
  public get workers() {
    return this._workers;
  }

  public set workers(val: number) {
    this._workers = val;
    this.save();
  }

  /**
   * 歡迎度模式
   */
  public get popPattern() {
    return this._popPattern;
  }

  public set popPattern(val: number) {
    this._popPattern = val;
    this.save();
  }

  /**
   * 是否考慮成本
   */
  public get withCost() {
    return this._withCost;
  }
  public set withCost(val: boolean) {
    this._withCost = val;
    this.save();
  }

  /**
   * 步驟是否等寬
   */
  public get styleStepWidth() {
    return this._styleStepWidth;
  }
  public set styleStepWidth(val: boolean) {
    this._styleStepWidth = val;
    this.save();
  }

  /**
   * 是否使用整個排班表計算需求變動
   */
  public get totalDemand() {
    return this._totalDemand;
  }
  public set totalDemand(val: boolean) {
    this._totalDemand = val;
    this.save();
  }

  /**
   * 是否不顯示原材料
   */
  public get hideIngredients() {
    return this._hideIngredients;
  }

  public set hideIngredients(val: boolean) {
    this._hideIngredients = val;
    this.save();
  }

  /**
   * 是否顯示淨收益
   */
  public get showNetValue() {
    return this._showNetValue;
  }

  public set showNetValue(val: boolean) {
    this._showNetValue = val;
    this.save();
  }

  /**
   * 是否顯示詳細彈窗
   */
  public get showItemPopup() {
    return this._showItemPopup;
  }

  public set showItemPopup(val: boolean) {
    this._showItemPopup = val;
    this.save();
  }

  /**
   * 每一天不同型別的工坊的數量
   */
  public get differentWorkers() {
    return this._differentWorkers
  }

  public set differentWorkers(val: number) {
    this._differentWorkers = val;
    this.save();
  }

  public get defaultBanList() {
    return this._defaultBanList;
  }

  public set defaultBanList(val: number[]) {
    this._defaultBanList = val;
    this.save();
  }

  public get favorUniform() {
    return this._favorUniform;
  }
  public set favorUniform(val: boolean) {
    this._favorUniform = val;
    this.save();
  }

  public get materialMode() {
    return this._materialMode;
  }
  public set materialMode(val: number) {
    this._materialMode = val;
    this.save();
  }

  public get materials() {
    return this._materials;
  }
  public set materials(val: number[]) {
    this._materials = val;
    this.save();
  }

  /**
   * 每週自動套用內建需求趨勢
   */
  public get autoWeeklyPattern() {
    return this._autoWeeklyPattern;
  }
  public set autoWeeklyPattern(val: boolean) {
    this._autoWeeklyPattern = val;
    this.save();
  }

  public get appliedWeek() {
    return this._appliedWeek;
  }
  public set appliedWeek(val: number) {
    this._appliedWeek = val;
    this.save();
  }

  constructor(len: number) {
    for (let i = 0; i < len; i++) {
      this.demandPatterns.push(0);
    }
  }

  public save() {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(this));
    } catch (e) {
      // 部分環境（如沙箱 iframe）不允許存取 localStorage，此時只在本次開啟期間生效
    }
  }

  public static load(recipeLen: number): Config {
    const cfg = new Config(recipeLen);
    let str: string | null = null;
    try {
      str = localStorage.getItem(CONFIG_KEY);
    } catch (e) {
      str = null;
    }
    if (str == null) {
      return cfg;
    }
    const obj = JSON.parse(str);
    cfg._region = obj._region ?? 1;
    cfg._craftLevel = obj._craftLevel;
    cfg._level = obj._level;
    cfg._maxTension = obj._maxTension;
    cfg._popPattern = obj._popPattern;
    cfg._workers = obj._workers;
    cfg.demandPatterns = obj.demandPatterns;
    cfg._withCost = obj._withCost ?? false;
    cfg._styleStepWidth = obj._styleStepWidth ?? false;
    cfg._totalDemand = obj._totalDemand ?? false;
    cfg._hideIngredients = obj._hideIngredients ?? false;
    cfg._showNetValue = obj._showNetValue ?? false;
    cfg._showItemPopup = obj._showItemPopup ?? true;
    cfg._differentWorkers = obj._differentWorkers ?? 1;
    cfg._defaultBanList = obj._defaultBanList ?? [];
    cfg._autoWeeklyPattern = obj._autoWeeklyPattern ?? true;
    cfg._materialMode = obj._materialMode ?? 0;
    cfg._favorUniform = obj._favorUniform ?? true;
    cfg._materials = obj._materials ?? [];
    cfg._appliedWeek = obj._appliedWeek ?? -1;
    return cfg;
  }
}