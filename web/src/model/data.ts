export const PatternNames: string[] =
    [
        "未知",
        "2強",
        "2弱",
        "3強",
        "3弱",
        "4強",
        "4弱",
        "5強",
        "5弱",
        "6強",
        "6弱",
        "7強",
        "7弱",
    ];

export class Utils {
    public static Hex2U8Array(text: string): Uint8Array {
        const array = new Uint8Array(text.length / 2);
        for (let i = 0; i < text.length; i += 2) {
            array[i / 2] = parseInt(text.substring(i, i + 2), 16);
        }
        return array;
    }

    /**
     * 修改指定Array的指定Index的值，保持Array的總和不超過Max
     * @param array 
     * @param index 
     * @param val 
     * @param max 
     * @returns 
     */
    public static ChangeArrayVal(array: number[], index: number, val: number, max: number) {
        let sumWorker = 0;
        for (let i = 0; i < array.length; i++) {
            sumWorker += i == index ? val : array[i];
        }

        if (sumWorker <= max) {
            array[index] = val;
            return;
        }

        let delta = sumWorker - max;
        for (let i = 1; i < array.length; i++) {
            const id = (i + index) % array.length;
            if (array[id] < delta) {
                delta -= array[id];
                array[id] = 0;
            } else {
                array[id] -= delta;
                delta = 0;
                break;
            }
        }

        if (delta > 0) {
            val -= delta;
        }
        array[index] = val;
    }
}

export class DemandUtils {
    /**
     * 從真實需求值獲取需求區間值
     * @param val 
     * @returns 
     */
    public static GetDemand(val: number): number {
        if (val >= 18) return 0;
        if (val >= 10) return 1;
        if (val >= 2) return 2;
        if (val >= -6) return 3;
        return 4;
    }

    /**
     * 從需求區間值給出一個真實需求值
     * @param val 
     * @returns 
     */
    public static FromDemand(val: number): number {
        switch (val) {
            case 0: return 24;
            case 1: return 13;
            case 2: return 9;
            case 3: return 0;
            case 4: return -7;
            default: return 9;
        }
    }

    /**
     * 從真實需求變動值獲取變動區間值
     * @param val 
     * @returns 
     */
    public static GetDemandChange(val: number): number {
        if (val >= 5) return 2;
        if (val >= 2) return 1;
        if (val >= -1) return 0;
        if (val >= -5) return -1;
        return -2;
    }
}