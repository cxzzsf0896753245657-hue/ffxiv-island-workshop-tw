<template>
  <button
    type="button"
    class="sort-label"
    :class="{ active }"
    :aria-sort="active ? (activeUp ? 'ascending' : 'descending') : 'none'"
    @click="click(active ? !activeUp : true)"
  >
    <slot />
    <ArrowUp v-if="active && activeUp" :size="13" />
    <ArrowDown v-else-if="active" :size="13" />
    <ArrowUpDown v-else :size="13" class="idle" />
  </button>
</template>
<script lang="ts">
import { Component, Prop, Vue } from "vue-facing-decorator";
import { ArrowUp, ArrowDown, ArrowUpDown } from "lucide-vue-next";
@Component({
  components: { ArrowUp, ArrowDown, ArrowUpDown },
  emits: ["click"]
})
export default class SortLabel extends Vue {
  @Prop()
  active?: boolean;

  @Prop()
  activeUp?: boolean;

  click(up: boolean) {
    this.$emit("click", up);
  }
}
</script>
<style lang="scss">
.sort-label {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 2px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  white-space: nowrap;

  .idle {
    opacity: 0;
    transition: opacity var(--dur) var(--ease);
  }

  &:hover .idle,
  &:focus-visible .idle {
    opacity: 0.6;
  }

  &.active {
    color: var(--accent-text);
  }
}

@media (hover: none) {
  .sort-label .idle {
    opacity: 0.35;
  }
}
</style>
