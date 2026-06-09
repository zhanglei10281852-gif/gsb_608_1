<script setup lang="ts">
import { computed } from 'vue';
import type { Container } from '@/types/yard';
import { STATUS_LABEL } from '@/types/yard';

const props = defineProps<{
  container: Container | null;
  x: number;
  y: number;
}>();

const style = computed(() => ({
  left: `${props.x + 16}px`,
  top: `${props.y + 16}px`,
}));
</script>

<template>
  <Teleport to="body">
    <div v-if="container" class="label-tag" :style="style">
      <div class="label-row">
        <span class="label-key">箱号</span>
        <span>{{ container.id }}</span>
      </div>
      <div class="label-row">
        <span class="label-key">状态</span>
        <span>{{ STATUS_LABEL[container.status] }}</span>
      </div>
      <div class="label-row">
        <span class="label-key">货主</span>
        <span>{{ container.owner }}</span>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.label-tag {
  position: fixed;
  z-index: 1000;
  transform: translate3d(0, 0, 0);
}
</style>
