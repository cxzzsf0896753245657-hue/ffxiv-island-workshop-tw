<template>
  <popup @close="$emit('close')">
    <div class="dev-diary mji-wooden-plate">
      <div class="dd-head">
        <NotebookPen :size="20" />
        <h2>開發日記</h2>
        <span class="muted">版本更新紀錄</span>
      </div>
      <div class="dd-body">
        <section v-for="e in entries" :key="e.version" class="dd-entry">
          <div class="dd-title">
            <CalendarDays :size="16" />
            <span>{{ e.date }}</span>
            <span class="dd-ver">{{ e.version }}</span>
          </div>
          <ul>
            <li v-for="(it, i) in e.items" :key="i">{{ it }}</li>
          </ul>
        </section>
      </div>
    </div>
  </popup>
</template>

<script lang="ts">
import { Component, Vue } from "vue-facing-decorator";
import { NotebookPen, CalendarDays } from "lucide-vue-next";
import { DevDiary } from "@/model/devDiary";
import Dialog from "@/components/Dialog.vue";

@Component({
  components: { Popup: Dialog, NotebookPen, CalendarDays },
  emits: ["close"],
})
export default class DevDiaryDialog extends Vue {
  entries = DevDiary;
}
</script>

<style lang="scss" scoped>
.dev-diary {
  width: min(620px, calc(100vw - 48px));
  padding: 22px 24px;
}

.dd-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);

  svg { align-self: center; color: var(--accent-text); }
  h2 { margin: 0; font-size: 18px; }
}

.dd-body {
  max-height: min(60vh, 560px);
  overflow-y: auto;
  padding-top: 14px;
}

.dd-entry + .dd-entry {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed var(--border);
}

.dd-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: var(--accent-text);

  .dd-ver {
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--accent-soft);
    font-size: var(--fs-sm);
  }
}

@media (max-width: 767px) {
  .dev-diary {
    width: auto;
    padding: 18px 16px;
  }
}

ul {
  margin: 8px 0 0;
  padding-left: 1.3em;
  color: var(--text-2);
  line-height: 1.7;
}
</style>
