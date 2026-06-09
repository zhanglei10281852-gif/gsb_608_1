import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import { useYardStore } from "@/stores/yardStore";
import {
  YARD_CONFIG,
  CONTAINER_SCALE,
  CONTAINER_GAP,
  CRANE_RAIL_Y,
  SPREADER_DEFAULT_Y_OFFSET,
} from "@/utils/constants";
import type { Container } from "@/types";

interface SceneApi {
  getCamera: () => THREE.Camera;
  getControls: () => { target: THREE.Vector3; update: () => void };
  getCraneGroup: () => THREE.Group;
  getTrolleyGroup: () => THREE.Group;
  getCraneSpreader: () => THREE.Mesh;
  getWorldPosition: (
    col: number,
    row: number,
    tier: number,
  ) => { x: number; y: number; z: number };
}

const SPREADER_DEFAULT_Y = CRANE_RAIL_Y + SPREADER_DEFAULT_Y_OFFSET;
const SPREADER_UP_Y = CRANE_RAIL_Y - 2;

export function useAnimation(sceneApi: SceneApi) {
  const store = useYardStore();

  let animationLoopId: number | null = null;

  function startTweenLoop() {
    if (animationLoopId !== null) return;
    function loop(time: number) {
      TWEEN.update(time);
      animationLoopId = requestAnimationFrame(loop);
    }
    animationLoopId = requestAnimationFrame(loop);
  }

  function stopTweenLoop() {
    if (animationLoopId !== null) {
      cancelAnimationFrame(animationLoopId);
      animationLoopId = null;
    }
  }

  function flyToPosition(
    position: { x: number; y: number; z: number },
    target: { x: number; y: number; z: number },
    duration: number = 1500,
  ): Promise<void> {
    return new Promise((resolve) => {
      const camera = sceneApi.getCamera();
      const controls = sceneApi.getControls();
      const camPos = {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      };
      const tgtPos = {
        x: controls.target.x,
        y: controls.target.y,
        z: controls.target.z,
      };

      new TWEEN.Tween(camPos)
        .to(position, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(() => {
          camera.position.set(camPos.x, camPos.y, camPos.z);
        })
        .start();

      new TWEEN.Tween(tgtPos)
        .to(target, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(() => {
          controls.target.set(tgtPos.x, tgtPos.y, tgtPos.z);
        })
        .onComplete(() => {
          resolve();
        })
        .start();

      startTweenLoop();
    });
  }

  function flyToContainer(container: Container): Promise<void> {
    const pos = sceneApi.getWorldPosition(
      container.column,
      container.row,
      container.tier,
    );
    return flyToPosition(
      { x: pos.x + 20, y: pos.y + 25, z: pos.z + 25 },
      { x: pos.x, y: pos.y, z: pos.z },
    );
  }

  function resetCranePosition() {
    const craneGroup = sceneApi.getCraneGroup();
    const trolleyGroup = sceneApi.getTrolleyGroup();
    const spreader = sceneApi.getCraneSpreader();
    craneGroup.position.set(0, 0, 0);
    trolleyGroup.position.set(0, 0, 0);
    spreader.position.set(0, SPREADER_DEFAULT_Y, 0);
  }

  function animateCraneSequence(
    targetContainer: Container,
    containersAbove: Container[],
    onRelocate: (
      container: Container,
      newCol: number,
      newRow: number,
      newTier: number,
    ) => void,
    onRemove: (containerId: string) => void,
  ): Promise<void> {
    return new Promise((resolve) => {
      store.craneState.isAnimating = true;
      store.craneState.targetContainerId = targetContainer.id;
      store.craneState.relocationCount = 0;
      store.craneState.currentStep = "准备中...";

      resetCranePosition();

      let chain: Promise<void> = Promise.resolve();

      for (const aboveContainer of containersAbove) {
        chain = chain.then(() => relocateContainer(aboveContainer, onRelocate));
      }

      chain
        .then(() => pickAndRemoveContainer(targetContainer, onRemove))
        .then(() => {
          resetCranePosition();
          store.craneState.isAnimating = false;
          store.craneState.currentStep = "完成";
          store.craneState.targetContainerId = null;
          resolve();
        });
    });
  }

  function tweenCraneZ(targetZ: number, duration: number = 800): Promise<void> {
    return new Promise((resolve) => {
      const craneGroup = sceneApi.getCraneGroup();
      const val = { z: craneGroup.position.z };
      new TWEEN.Tween(val)
        .to({ z: targetZ }, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(() => {
          craneGroup.position.z = val.z;
        })
        .onComplete(() => resolve())
        .start();
      startTweenLoop();
    });
  }

  function tweenTrolleyX(
    targetX: number,
    duration: number = 600,
  ): Promise<void> {
    return new Promise((resolve) => {
      const trolleyGroup = sceneApi.getTrolleyGroup();
      const val = { x: trolleyGroup.position.x };
      new TWEEN.Tween(val)
        .to({ x: targetX }, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(() => {
          trolleyGroup.position.x = val.x;
        })
        .onComplete(() => resolve())
        .start();
      startTweenLoop();
    });
  }

  function tweenSpreaderY(
    targetY: number,
    duration: number = 700,
  ): Promise<void> {
    return new Promise((resolve) => {
      const spreader = sceneApi.getCraneSpreader();
      const val = { y: spreader.position.y };
      new TWEEN.Tween(val)
        .to({ y: targetY }, duration)
        .easing(TWEEN.Easing.Cubic.InOut)
        .onUpdate(() => {
          spreader.position.y = val.y;
        })
        .onComplete(() => resolve())
        .start();
      startTweenLoop();
    });
  }

  async function relocateContainer(
    container: Container,
    onRelocate: (
      container: Container,
      newCol: number,
      newRow: number,
      newTier: number,
    ) => void,
  ): Promise<void> {
    store.craneState.currentStep = `翻箱: ${container.id}`;
    store.craneState.relocationCount++;

    const containerPos = sceneApi.getWorldPosition(
      container.column,
      container.row,
      container.tier,
    );
    const emptySlot = store.findEmptySlot();
    if (!emptySlot) return;

    const tempPos = sceneApi.getWorldPosition(
      emptySlot.column,
      emptySlot.row,
      emptySlot.tier,
    );

    await tweenCraneZ(containerPos.z);
    await tweenTrolleyX(containerPos.x);
    await tweenSpreaderY(containerPos.y + CONTAINER_SCALE.height / 2 + 0.5);
    await tweenSpreaderY(SPREADER_UP_Y);
    await tweenCraneZ(tempPos.z);
    await tweenTrolleyX(tempPos.x);
    await tweenSpreaderY(tempPos.y + CONTAINER_SCALE.height / 2 + 0.5);
    onRelocate(container, emptySlot.column, emptySlot.row, emptySlot.tier);
    await tweenSpreaderY(SPREADER_DEFAULT_Y);
    await tweenTrolleyX(0);
  }

  async function pickAndRemoveContainer(
    container: Container,
    onRemove: (containerId: string) => void,
  ): Promise<void> {
    store.craneState.currentStep = `取箱: ${container.id}`;

    const containerPos = sceneApi.getWorldPosition(
      container.column,
      container.row,
      container.tier,
    );
    const exitZ = 0;

    await tweenCraneZ(containerPos.z);
    await tweenTrolleyX(containerPos.x);
    await tweenSpreaderY(containerPos.y + CONTAINER_SCALE.height / 2 + 0.5);
    onRemove(container.id);
    await tweenSpreaderY(SPREADER_UP_Y);
    await tweenCraneZ(exitZ);
    await tweenTrolleyX(0);
  }

  return {
    flyToPosition,
    flyToContainer,
    animateCraneSequence,
    startTweenLoop,
    stopTweenLoop,
  };
}
