import { ref, type Ref } from "vue";
import * as THREE from "three";
import { useYardStore } from "@/stores/yardStore";
import type { Container } from "@/types";

export function useInteraction(
  canvasRef: Ref<HTMLCanvasElement | null>,
  sceneApi: {
    raycast: (
      clientX: number,
      clientY: number,
      rect: DOMRect,
    ) => Container | null;
    highlightContainer: (id: string | null) => void;
    getScreenPosition: (
      container: Container,
      rect: DOMRect,
    ) => { x: number; y: number } | null;
  },
) {
  const store = useYardStore();
  const tooltipPosition = ref({ x: 0, y: 0 });
  const tooltipVisible = ref(false);
  const tooltipData = ref<Container | null>(null);

  let lastHoveredId: string | null = null;

  function onMouseMove(event: MouseEvent) {
    if (!canvasRef.value) return;
    const rect = canvasRef.value.getBoundingClientRect();

    const container = sceneApi.raycast(event.clientX, event.clientY, rect);

    if (container) {
      if (container.id !== lastHoveredId) {
        lastHoveredId = container.id;
        sceneApi.highlightContainer(container.id);
        store.setHoveredContainer(container);
      }

      const screenPos = sceneApi.getScreenPosition(container, rect);
      if (screenPos) {
        tooltipPosition.value = { x: screenPos.x, y: screenPos.y - 30 };
        tooltipVisible.value = true;
        tooltipData.value = container;
      }
    } else {
      if (lastHoveredId) {
        lastHoveredId = null;
        sceneApi.highlightContainer(null);
        store.setHoveredContainer(null);
      }
      tooltipVisible.value = false;
      tooltipData.value = null;
    }
  }

  function onClick(event: MouseEvent) {
    if (!canvasRef.value) return;
    const rect = canvasRef.value.getBoundingClientRect();

    const container = sceneApi.raycast(event.clientX, event.clientY, rect);
    store.selectContainer(container);
  }

  function bindEvents() {
    canvasRef.value?.addEventListener("mousemove", onMouseMove);
    canvasRef.value?.addEventListener("click", onClick);
  }

  function unbindEvents() {
    canvasRef.value?.removeEventListener("mousemove", onMouseMove);
    canvasRef.value?.removeEventListener("click", onClick);
  }

  return {
    tooltipPosition,
    tooltipVisible,
    tooltipData,
    bindEvents,
    unbindEvents,
  };
}
