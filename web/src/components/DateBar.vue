<template>
  <div
    class="datebar segmented"
    role="group"
    aria-label="選擇日期"
  >
    <button
      type="button"
      :class="{ active: isSelected(0) }"
      :aria-pressed="isSelected(0)"
      title="手動輸入需求"
      @click="select(0)"
    >
      自訂
    </button>
    <button
      v-for="i in 7"
      :key="i"
      type="button"
      :class="{ active: isSelected(i) }"
      :aria-pressed="isSelected(i)"
      :title="'第 ' + i + ' 天'"
      @click="select(i)"
    >
      {{ i }}
    </button>
  </div>
</template>
<script lang="ts">
import { Component, Prop, Vue, Watch } from "vue-facing-decorator";
@Component({
  emits: [
    "update:modelValue"
  ]
})
export default class DateBar extends Vue {
  @Prop()
  modelValue: number = 0;

  value: number = 0;

  select(index: number) {
    this.value = index;
    this.$emit("update:modelValue", index);
  }

  isSelected(id: number) {
    return this.value == id;
  }

  mounted() {
    this.onModelChange();
  }
  @Watch("modelValue")
  onModelChange() {
    this.value = this.modelValue;
  }
}
</script>
<style>
.datebar {
  display: flex;
  width: 100%;
}
.datebar button {
  flex: 1 1 0;
  min-width: 0;
  padding: 0 4px;
}
</style>
