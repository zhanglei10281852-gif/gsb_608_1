import { ref, computed } from 'vue';
import type { Container, YardStatistics } from '../types';
import { generateMockContainers, calculateStatistics, buildYardGrid } from '../utils/mockData';
export function useContainerData() {
 const containers = ref<Container[]>([]);
 const selectedContainer = ref<Container | null>(null);
 const flipCount = ref(0);
 const stats = computed<YardStatistics>(() => calculateStatistics(containers.value));
 const grid = computed(() => buildYardGrid(containers.value));
 function initData() {
 containers.value = generateMockContainers(300);
 selectedContainer.value = null;
 flipCount.value = 0;
 }
 function selectContainer(container: Container | null) {
 selectedContainer.value = container;
 }
 function removeContainer(container: Container) {
 const idx = containers.value.findIndex(c => c.id === container.id);
 if (idx >= 0) {
 containers.value.splice(idx, 1);
 }
 if (selectedContainer.value?.id === container.id) {
 selectedContainer.value = null;
 }
 }
 function updateContainer(container: Container) {
 const idx = containers.value.findIndex(c => c.id === container.id);
 if (idx >= 0) {
 containers.value[idx] = { ...container };
 }
 }
 function searchContainer(containerNo: string): Container | null {
 const upper = containerNo.toUpperCase();
 return containers.value.find(c => c.containerNo.toUpperCase().includes(upper)) || null;
 }
 return {
 containers,
 selectedContainer,
 flipCount,
 stats,
 grid,
 initData,
 selectContainer,
 removeContainer,
 updateContainer,
 searchContainer
 };
}

