import type { YardScene } from "@/three/YardScene";
import { BOX, CRANE, slotToWorld, YARD_DIM } from "@/three/YardScene";
import type { useYardStore } from "@/stores/yardStore";

const SPREADER_REST_Y = CRANE.spreaderRestY; // 吊具巡航高度（高于 5 层堆顶）
const SPREADER_PICKUP_OFFSET = BOX.h / 2 + 0.2; // 吊具底部到箱顶的间隙

type Store = ReturnType<typeof useYardStore>;

interface OperationOptions {
  onLog: (msg: string) => void;
}

/**
 * Move spreader (carrying nothing or a box) to be directly above (col,row,topTier),
 * Then descend to grab top tier or place at next tier, then ascend.
 */
async function moveSpreaderTo(
  scene: YardScene,
  worldX: number,
  worldZ: number,
): Promise<void> {
  // Crane gantry moves along z (group.position.z); spreader moves along x.
  await scene.moveCrane(worldX, worldZ, 800);
}

/**
 * Pick up a container at (col, row, tier).
 */
async function pickContainer(
  scene: YardScene,
  containerId: string,
  col: number,
  row: number,
  tier: number,
  onLog: (msg: string) => void,
): Promise<void> {
  const target = slotToWorld(col, row, tier);
  await moveSpreaderTo(scene, target.x, target.z);
  // descend to top of container
  const topY = target.y + SPREADER_PICKUP_OFFSET;
  await scene.moveSpreaderY(topY, 600);
  onLog(`吊具下降至 列${col + 1}-排${row + 1}-层${tier + 1}`);
  // attach
  scene.attachToSpreader(containerId);
  onLog(`夹取集装箱 ${containerId}`);
  // ascend
  await scene.moveSpreaderY(SPREADER_REST_Y, 600);
}

/**
 * Place currently carried container at (col, row, tier).
 */
async function placeContainer(
  scene: YardScene,
  containerId: string,
  col: number,
  row: number,
  tier: number,
  onLog: (msg: string) => void,
): Promise<void> {
  const target = slotToWorld(col, row, tier);
  await moveSpreaderTo(scene, target.x, target.z);
  // descend
  const topY = target.y + SPREADER_PICKUP_OFFSET;
  await scene.moveSpreaderY(topY, 600);
  // detach
  scene.detachFromSpreader();
  // sync three position to canonical slot
  await scene.setContainerSlot(containerId, col, row, tier, false);
  onLog(`放下集装箱 ${containerId} 至 列${col + 1}-排${row + 1}-层${tier + 1}`);
  await scene.moveSpreaderY(SPREADER_REST_Y, 500);
}

/**
 * Carry to exit gate and remove.
 */
async function carryToExitAndRemove(
  scene: YardScene,
  containerId: string,
  onLog: (msg: string) => void,
): Promise<void> {
  const exitX = 0;
  const exitZ = YARD_DIM.length / 2 + 12;
  await moveSpreaderTo(scene, exitX, exitZ);
  await scene.moveSpreaderY(BOX.h / 2 + 0.2, 700);
  scene.detachFromSpreader();
  scene.removeContainerMesh(containerId);
  onLog(`集装箱 ${containerId} 已运至出口`);
  await scene.moveSpreaderY(SPREADER_REST_Y, 500);
}

export async function executeOutbound(
  scene: YardScene,
  store: Store,
  containerId: string,
  options: OperationOptions,
): Promise<{ relocations: number }> {
  const target = store.findById(containerId);
  if (!target) return { relocations: 0 };

  const above = store.getContainersAbove(target);
  let relocations = 0;

  options.onLog(`开始出箱：${containerId}（上方阻挡 ${above.length} 箱）`);

  // Relocate containers above one by one (top-down)
  for (const blocker of above) {
    const empty = store.findNearestEmptySlot(blocker.col, blocker.row, {
      col: target.col,
      row: target.row,
    });
    if (!empty) {
      options.onLog(`无法找到翻箱临时位，操作中止`);
      return { relocations };
    }
    await pickContainer(
      scene,
      blocker.id,
      blocker.col,
      blocker.row,
      blocker.tier,
      options.onLog,
    );
    await placeContainer(
      scene,
      blocker.id,
      empty.col,
      empty.row,
      empty.tier,
      options.onLog,
    );
    store.moveContainer(blocker.id, empty);
    store.incrementRelocation();
    relocations++;
    options.onLog(
      `翻箱 ${blocker.id} → 列${empty.col + 1}-排${empty.row + 1}-层${empty.tier + 1}`,
    );
  }

  // Now pick the target
  await pickContainer(
    scene,
    target.id,
    target.col,
    target.row,
    target.tier,
    options.onLog,
  );
  await carryToExitAndRemove(scene, target.id, options.onLog);
  store.removeContainer(target.id);

  options.onLog(`出箱完成，本次翻箱 ${relocations} 次`);
  return { relocations };
}
