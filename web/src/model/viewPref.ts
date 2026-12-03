import { reactive, watch } from "vue";

/** 排班表的顯示方式：week = 7 天並排、list = 一天一列 */
export type PlanLayout = "week" | "list";

const KEY = "MJIPlanLayout2";

function load(): PlanLayout {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "week" || v === "list") return v;
  } catch (e) { /* ignore */ }
  return "list";
}

export const viewPref = reactive({ planLayout: load() as PlanLayout });

watch(() => viewPref.planLayout, (v) => {
  try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ }
});
