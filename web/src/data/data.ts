import CraftObjectsCN from "./cn/MJICraftworksObject.json";
import ItemPouchCN from "./cn/MJIItemPouch.json";
import PopularityCN from "@/data/cn/MJICraftworksPopularity.json";
import ObjectThemesCN from "./cn/MJICraftworksObjectTheme.json";
import CraftObjectsGlobal from "./global/MJICraftworksObject.json";
import ItemPouchGlobal from "./global/MJIItemPouch.json";
import PopularityGlobal from "@/data/global/MJICraftworksPopularity.json";
import ObjectThemesGlobal from "./global/MJICraftworksObjectTheme.json";

export class CraftworkObject {
    Id!: number;
    // 產物名稱
    Name!: string;
    // 圖示
    Icon!: number;
    // 基礎價格
    Price!: number;
    // 成本
    Cost!: number;
    // 等級
    Level!: number;
    // 所需時間
    Time!: number;
    // 類別1
    Theme0!: number;
    // 類別2
    Theme1!: number;
    // 配方
    Ingredients!: CraftworkIngredient[];
}

export class CraftworkIngredient {
    // 原料ID
    Id!: number;
    // 原料數量
    Count!: number;
}

export class ItemName {
    Id!: number;
    Name!: string;
    // 圖示
    Icon!: number;
    // 分類
    Category!: number;
}

export enum ItemCategory {
    // 未知
    Unknown,
    // 採集物品
    Material,
    // 遠征
    RareMaterial,
    // 種子
    Seed,
    // 農場產品
    Produce,
    // 牧場產品
    Leavings,
    // 飼料
    Feed,
    // 捕獸
    Restraint,
}

export enum Region {
    Global,
    CN
}

export class CraftworkData {

    region!: Region;

    constructor(region: Region) {
        this.region = region;
    }

    public SetRegion(region: Region) {
        this.region = region;
    }

    /**
     * 配方表
     */
    get Recipes(): CraftworkObject[] {
        switch (this.region) {
            case Region.Global:
                return CraftObjectsGlobal;
            case Region.CN:
                return CraftObjectsCN;
            default:
                return [];
        }
    }

    /**
     * 原料表
     */
    get Items(): ItemName[] {
        switch (this.region) {
            case Region.Global:
                return ItemPouchGlobal;
            case Region.CN:
                return ItemPouchCN;
            default:
                return [];
        }
    }

    get Popularity(): number[][] {
        switch (this.region) {
            case Region.Global:
                return PopularityGlobal;
            case Region.CN:
                return PopularityCN;
            default:
                return [];
        }
    }

    get Themes(): string[] {
        switch (this.region) {
            case Region.CN:
                return ObjectThemesCN;
            case Region.Global:
                return ObjectThemesGlobal;
            default:
                return [];
        }
    }

    /**
     * 獲取指定ID的配方
     * @param global 區域
     * @param id 配方ID
     * @returns 配方
     */
    public GetRecipe(id: number): CraftworkObject {
        return this.Recipes[id];
    }

    /**
     * 縮短名字長度
     * @param name 原名字
     * @returns 新名字
     */
    /**
     * 完整的官方名稱（繁中服產品名都帶「海島」「開拓工坊」等前綴，照遊戲內顯示）。
     * 英文名稱仍去掉共同前綴以節省空間。
     */
    public static DisplayName(name: string) {
        if (/[\u4e00-\u9fff]/.test(name)) return name;
        return CraftworkData.TrimName(name);
    }

    /**
     * 去掉共同前綴的短名，用在空間很小的格子裡。
     */
    public static TrimName(name: string) {
        if (name.startsWith("海島")) return name.slice(2);
        if (name.startsWith("開拓工坊")) return name.slice(4);
        if (name.startsWith("開拓工房無人")) return name.slice(6);
        if (name.startsWith("開拓工房")) return name.slice(4);
        if (name.startsWith("牧場動物的")) return name.slice(5);
        if (name.startsWith("無人島")) return name.slice(3);
        if (name.startsWith("Island")) return name.slice(7);
        if (name.startsWith("Raw Island")) return name.slice(11);
        if (name.startsWith("Sanctuary")) return name.slice(10);
        if (name.startsWith("Isleworks")) return name.slice(10);
        return name;
    }

    /**
     * 獲取原料
     * @param id 
     * @returns 
     */
    public GetItem(id: number): ItemName {
        return this.Items[id];
    }

    /**
     * 獲取分類
     * @param id 
     * @returns 
     */
    public GetTheme(id: number): string {
        return this.Themes[id];
    }
}
