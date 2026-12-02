<template>
  <button
    class="close-btn icon-btn sm"
    type="button"
    aria-label="關閉"
    title="關閉"
    @click="close"
  >
    <X :size="18" />
  </button>
</template>
<script lang="ts">
import { Component, Vue } from "vue-facing-decorator";
import { X } from "lucide-vue-next";
@Component({
  components: { X },
  emits: [
    "close"
  ]
})
export default class Close extends Vue {
  close(event: MouseEvent) {
    this.$emit("close");
    event.stopPropagation();
  }
}
</script>
