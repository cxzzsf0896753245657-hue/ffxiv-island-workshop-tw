<template>
  <span class="mji-box-wrap">
    <span v-if="count > 0" class="mji-box-stack" :class="'n' + count">
      <icon v-for="i in count" :key="i" class="mji mji-box" />
    </span>
    <icon v-if="count === 0" class="mji mji-no-box" />
    <icon v-if="count === -1" class="mji mji-false" />
  </span>
</template>

<script lang="ts">
import { Component, Vue, Prop } from "vue-facing-decorator";

/** 箱子圖示：多個箱子堆成一個小方塊（像疊起來的貨箱），不會左右疊在一起或撐寬欄位 */
@Component({})
export default class MjiBox extends Vue {
  @Prop()
  count!: number;
}
</script>

<style>
.mji-box-wrap {
  display: inline-flex;
  align-items: center;
  flex: none;
}

.mji-box-stack {
  display: inline-flex;
  flex-wrap: wrap-reverse;
  justify-content: center;
  align-content: center;
  width: 28px;
  height: 28px;
}

.mji-box-stack icon.mji.mji-box {
  --scale: 0.35 !important;
  margin: 0 !important;
}

.mji-box-stack.n1 icon.mji.mji-box {
  --scale: 0.6 !important;
}
</style>
