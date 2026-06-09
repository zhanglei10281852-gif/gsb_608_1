import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Tween, Easing, Group as TweenGroup } from "@tweenjs/tween.js";
import type { Container } from "@/types/yard";
import { YARD, STATUS_COLORS } from "@/types/yard";

export const BOX = {
  w: 2.4, // x (column width)
  h: 2.6, // y (tier height)
  l: 6.0, // z (row length)
  gapX: 0.4,
  gapZ: 0.4,
  gapY: 0.05,
};

export const CRANE = {
  railHeight: 20, // 龙门吊横梁高度（高于 5 层堆顶 13.25）
  spreaderRestY: 18, // 吊具静止/巡航高度，确保吸到箱子后仍高于堆顶
};

export const YARD_DIM = {
  width: YARD.cols * (BOX.w + BOX.gapX),
  length: YARD.rows * (BOX.l + BOX.gapZ),
};

export interface SceneCallbacks {
  onHover: (
    containerId: string | null,
    screenX: number,
    screenY: number,
  ) => void;
  onClick: (containerId: string | null) => void;
}

export type ViewPreset = "top" | "side" | "angle";

export function slotToWorld(
  col: number,
  row: number,
  tier: number,
): THREE.Vector3 {
  const x = (col - (YARD.cols - 1) / 2) * (BOX.w + BOX.gapX);
  const z = (row - (YARD.rows - 1) / 2) * (BOX.l + BOX.gapZ);
  const y = tier * (BOX.h + BOX.gapY) + BOX.h / 2;
  return new THREE.Vector3(x, y, z);
}

export class YardScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  raycaster: THREE.Raycaster;
  mouse: THREE.Vector2;
  containerMeshes: Map<string, THREE.Mesh> = new Map();
  hoveredId: string | null = null;
  selectedId: string | null = null;
  flashingIds: Set<string> = new Set();
  heatmapMode = false;
  craneGroup: THREE.Group | null = null;
  spreader: THREE.Mesh | null = null;
  cable: THREE.Mesh | null = null;
  trolley: THREE.Mesh | null = null;
  craneCarriedMesh: THREE.Mesh | null = null;
  tweenGroup: TweenGroup;
  callbacks: SceneCallbacks;
  container: HTMLElement;
  resizeObserver: ResizeObserver | null = null;
  rafId = 0;
  clock = new THREE.Clock();
  exitGate: THREE.Vector3;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.tweenGroup = new TweenGroup();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050b16);
    this.scene.fog = new THREE.Fog(0x050b16, 80, 260);

    const w = container.clientWidth;
    const h = container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
    this.camera.position.set(60, 60, 90);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = false;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minDistance = 15;
    this.controls.maxDistance = 220;

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    this.exitGate = new THREE.Vector3(0, BOX.h / 2, YARD_DIM.length / 2 + 12);

    this.buildLights();
    this.buildGround();
    this.buildCrane();

    this.renderer.domElement.addEventListener(
      "pointermove",
      this.onPointerMove,
    );
    this.renderer.domElement.addEventListener(
      "pointerdown",
      this.onPointerDown,
    );

    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(container);

    this.animate();
  }

  private buildLights(): void {
    const hemi = new THREE.HemisphereLight(0x88aaff, 0x101424, 0.6);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(40, 80, 60);
    this.scene.add(dir);

    const dir2 = new THREE.DirectionalLight(0x38e0ff, 0.4);
    dir2.position.set(-50, 40, -30);
    this.scene.add(dir2);
  }

  private buildGround(): void {
    const groundSize = Math.max(YARD_DIM.width, YARD_DIM.length) * 2.2;
    const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0a1322,
      metalness: 0.2,
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    this.scene.add(ground);

    // grid
    const grid = new THREE.GridHelper(groundSize, 40, 0x1a3458, 0x0e1d33);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.5;
    grid.position.y = 0;
    this.scene.add(grid);

    // Yard outline
    const outlineGeo = new THREE.BufferGeometry();
    const halfW = YARD_DIM.width / 2 + 0.5;
    const halfL = YARD_DIM.length / 2 + 0.5;
    const points = [
      new THREE.Vector3(-halfW, 0.02, -halfL),
      new THREE.Vector3(halfW, 0.02, -halfL),
      new THREE.Vector3(halfW, 0.02, halfL),
      new THREE.Vector3(-halfW, 0.02, halfL),
      new THREE.Vector3(-halfW, 0.02, -halfL),
    ];
    outlineGeo.setFromPoints(points);
    const outline = new THREE.Line(
      outlineGeo,
      new THREE.LineBasicMaterial({
        color: 0x38e0ff,
        transparent: true,
        opacity: 0.9,
      }),
    );
    this.scene.add(outline);

    // Crane rails along x edges (parallel to row direction = z)
    const railOffset = halfW + 4;
    const railHeight = CRANE.railHeight;
    const railGeo = new THREE.BufferGeometry();
    railGeo.setFromPoints([
      new THREE.Vector3(railOffset, railHeight, -halfL - 4),
      new THREE.Vector3(railOffset, railHeight, halfL + 4),
    ]);
    const railMat = new THREE.LineBasicMaterial({
      color: 0xff7a1a,
      linewidth: 2,
    });
    this.scene.add(new THREE.Line(railGeo, railMat));

    const railGeo2 = new THREE.BufferGeometry();
    railGeo2.setFromPoints([
      new THREE.Vector3(-railOffset, railHeight, -halfL - 4),
      new THREE.Vector3(-railOffset, railHeight, halfL + 4),
    ]);
    this.scene.add(new THREE.Line(railGeo2, railMat));

    // ground rails (track)
    for (const sign of [-1, 1]) {
      const trackGeo = new THREE.BufferGeometry();
      trackGeo.setFromPoints([
        new THREE.Vector3(sign * railOffset, 0.05, -halfL - 4),
        new THREE.Vector3(sign * railOffset, 0.05, halfL + 4),
      ]);
      this.scene.add(
        new THREE.Line(
          trackGeo,
          new THREE.LineBasicMaterial({
            color: 0x4a7ab8,
            transparent: true,
            opacity: 0.7,
          }),
        ),
      );
    }

    // Exit marker
    const exitGeo = new THREE.RingGeometry(2, 2.3, 32);
    const exitMat = new THREE.MeshBasicMaterial({
      color: 0x3ddc97,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    const exitRing = new THREE.Mesh(exitGeo, exitMat);
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(this.exitGate.x, 0.03, this.exitGate.z);
    this.scene.add(exitRing);
  }

  private buildCrane(): void {
    const group = new THREE.Group();
    const halfW = YARD_DIM.width / 2 + 4;
    const railHeight = CRANE.railHeight;

    // gantry beam
    const beamGeo = new THREE.BoxGeometry(halfW * 2 + 0.5, 0.4, 0.4);
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xff7a1a,
      emissive: 0x331100,
      metalness: 0.5,
      roughness: 0.5,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0, railHeight, 0);
    group.add(beam);

    // legs
    for (const sign of [-1, 1]) {
      const legGeo = new THREE.BoxGeometry(0.3, railHeight, 0.3);
      const leg = new THREE.Mesh(legGeo, beamMat);
      leg.position.set(sign * halfW, railHeight / 2, 0);
      group.add(leg);
    }

    // trolley (沿横梁滑动的小车，spreader 的父级)
    const trolleyGeo = new THREE.BoxGeometry(1.6, 0.5, 1.0);
    const trolleyMat = new THREE.MeshStandardMaterial({
      color: 0xff9a44,
      emissive: 0x331100,
      metalness: 0.4,
      roughness: 0.5,
    });
    const trolley = new THREE.Mesh(trolleyGeo, trolleyMat);
    // 小车贴在横梁底部
    trolley.position.set(0, railHeight - 0.45, 0);
    group.add(trolley);

    // cable (从小车底部向下延伸到吊具顶部，长度动态变化)
    // 单位 cylinder：高度 1，沿 +Y 方向；通过 scale.y 控制长度
    const cableGeo = new THREE.CylinderGeometry(0.04, 0.04, 1, 8);
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x999999 });
    const cable = new THREE.Mesh(cableGeo, cableMat);
    // 把几何体的原点放到顶部，方便从挂点向下伸长
    cableGeo.translate(0, -0.5, 0);
    cable.position.set(0, railHeight - 0.7, 0);
    group.add(cable);

    // spreader (吊具)
    const spreaderGeo = new THREE.BoxGeometry(BOX.w + 0.4, 0.3, BOX.l + 0.4);
    const spreaderMat = new THREE.MeshStandardMaterial({
      color: 0xffd84d,
      emissive: 0x554000,
      metalness: 0.6,
      roughness: 0.4,
    });
    const spreader = new THREE.Mesh(spreaderGeo, spreaderMat);
    spreader.position.set(0, CRANE.spreaderRestY, 0);
    group.add(spreader);

    this.craneGroup = group;
    this.spreader = spreader;
    this.cable = cable;
    this.trolley = trolley;
    this.scene.add(group);
    this.updateCable();
  }

  private updateCable(): void {
    if (!this.cable || !this.spreader) return;
    if (this.trolley) {
      this.trolley.position.x = this.spreader.position.x;
    }
    // cable 顶端固定在小车底部（railHeight - 0.7），底端连接 spreader 顶部
    const top = CRANE.railHeight - 0.7;
    const bottom = this.spreader.position.y + 0.15; // spreader 半高
    const length = Math.max(0.05, top - bottom);
    this.cable.position.x = this.spreader.position.x;
    this.cable.position.y = top;
    this.cable.scale.y = length;
  }

  loadContainers(containers: Container[]): void {
    // Remove old
    for (const mesh of this.containerMeshes.values()) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.containerMeshes.clear();

    const geo = new THREE.BoxGeometry(BOX.w, BOX.h, BOX.l);

    for (const c of containers) {
      const color = STATUS_COLORS[c.status];
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: 0x000000,
        metalness: 0.3,
        roughness: 0.6,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const pos = slotToWorld(c.col, c.row, c.tier);
      mesh.position.copy(pos);
      mesh.userData.containerId = c.id;
      mesh.userData.baseColor = color;
      mesh.userData.col = c.col;
      mesh.userData.row = c.row;
      this.scene.add(mesh);
      this.containerMeshes.set(c.id, mesh);

      // edges outline
      const edges = new THREE.EdgesGeometry(geo);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
          color: 0x000000,
          transparent: true,
          opacity: 0.4,
        }),
      );
      mesh.add(line);
    }
  }

  setContainerSlot(
    id: string,
    col: number,
    row: number,
    tier: number,
    animate = false,
  ): Promise<void> {
    return new Promise((resolve) => {
      const mesh = this.containerMeshes.get(id);
      if (!mesh) return resolve();
      mesh.userData.col = col;
      mesh.userData.row = row;
      const target = slotToWorld(col, row, tier);
      if (!animate) {
        mesh.position.copy(target);
        return resolve();
      }
      new Tween(mesh.position, this.tweenGroup)
        .to({ x: target.x, y: target.y, z: target.z }, 700)
        .easing(Easing.Quadratic.InOut)
        .onComplete(() => resolve())
        .start();
    });
  }

  setHeatmapMode(enabled: boolean, slotHeights: number[][]): void {
    this.heatmapMode = enabled;
    for (const mesh of this.containerMeshes.values()) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (enabled) {
        const col = mesh.userData.col as number;
        const row = mesh.userData.row as number;
        const baseHeight = slotHeights[col]?.[row] ?? 0;
        const ratio = Math.min(1, baseHeight / YARD.tiers);
        const color = new THREE.Color().lerpColors(
          new THREE.Color(0xffffff),
          new THREE.Color(0x8b0000),
          ratio,
        );
        mat.color.copy(color);
        mat.emissive.setHex(0x220000);
        mat.emissive.multiplyScalar(ratio);
      } else {
        const c = mesh.userData.baseColor as number;
        mat.color.setHex(c);
        mat.emissive.setHex(0x000000);
      }
    }
  }

  setSelected(id: string | null): void {
    if (this.selectedId && this.containerMeshes.has(this.selectedId)) {
      const m = this.containerMeshes.get(this.selectedId)!;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (!this.heatmapMode) {
        mat.emissive.setHex(0x000000);
      }
    }
    this.selectedId = id;
    if (id && this.containerMeshes.has(id)) {
      const m = this.containerMeshes.get(id)!;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (!this.heatmapMode) {
        mat.emissive.setHex(0x88ccff);
      }
    }
  }

  setHovered(id: string | null): void {
    if (this.hoveredId === id) return;
    if (this.hoveredId && this.containerMeshes.has(this.hoveredId)) {
      const m = this.containerMeshes.get(this.hoveredId)!;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (this.hoveredId !== this.selectedId && !this.heatmapMode) {
        mat.emissive.setHex(0x000000);
      }
    }
    this.hoveredId = id;
    if (
      id &&
      this.containerMeshes.has(id) &&
      id !== this.selectedId &&
      !this.heatmapMode
    ) {
      const m = this.containerMeshes.get(id)!;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(0xffaa44);
    }
  }

  applyView(preset: ViewPreset): void {
    let target: THREE.Vector3;
    switch (preset) {
      case "top":
        target = new THREE.Vector3(0, 140, 0.01);
        break;
      case "side":
        target = new THREE.Vector3(0, 30, 130);
        break;
      case "angle":
      default:
        target = new THREE.Vector3(60, 60, 90);
    }
    this.cameraTo(target, new THREE.Vector3(0, 0, 0));
  }

  cameraTo(
    pos: THREE.Vector3,
    lookAt: THREE.Vector3,
    duration = 900,
  ): Promise<void> {
    return new Promise((resolve) => {
      const startLook = this.controls.target.clone();
      const lookProxy = { x: startLook.x, y: startLook.y, z: startLook.z };
      new Tween(this.camera.position, this.tweenGroup)
        .to({ x: pos.x, y: pos.y, z: pos.z }, duration)
        .easing(Easing.Quadratic.InOut)
        .start();
      new Tween(lookProxy, this.tweenGroup)
        .to({ x: lookAt.x, y: lookAt.y, z: lookAt.z }, duration)
        .easing(Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.controls.target.set(lookProxy.x, lookProxy.y, lookProxy.z);
        })
        .onComplete(() => resolve())
        .start();
    });
  }

  flyToContainer(id: string): Promise<void> {
    const mesh = this.containerMeshes.get(id);
    if (!mesh) return Promise.resolve();
    const pos = mesh.position.clone();
    const camPos = pos.clone().add(new THREE.Vector3(15, 18, 22));
    return this.cameraTo(camPos, pos, 1100);
  }

  flashContainer(id: string, times = 6): Promise<void> {
    return new Promise((resolve) => {
      const mesh = this.containerMeshes.get(id);
      if (!mesh) return resolve();
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const baseEmissive = mat.emissive.getHex();
      let count = 0;
      const flash = () => {
        if (count >= times) {
          mat.emissive.setHex(baseEmissive);
          return resolve();
        }
        const isOn = count % 2 === 0;
        mat.emissive.setHex(isOn ? 0xffffff : 0x000000);
        count++;
        setTimeout(flash, 220);
      };
      flash();
    });
  }

  // crane operations -------------------------------------------------
  moveCrane(targetX: number, targetZ: number, duration = 900): Promise<void> {
    return new Promise((resolve) => {
      if (!this.craneGroup || !this.spreader) return resolve();
      // gantry frame moves along z, trolley (spreader) moves along x
      new Tween(this.craneGroup.position, this.tweenGroup)
        .to({ z: targetZ }, duration)
        .easing(Easing.Quadratic.InOut)
        .start();
      new Tween(this.spreader.position, this.tweenGroup)
        .to({ x: targetX }, duration)
        .easing(Easing.Quadratic.InOut)
        .onComplete(() => resolve())
        .start();
    });
  }

  moveSpreaderY(y: number, duration = 600): Promise<void> {
    return new Promise((resolve) => {
      if (!this.spreader) return resolve();
      new Tween(this.spreader.position, this.tweenGroup)
        .to({ y }, duration)
        .easing(Easing.Quadratic.InOut)
        .onComplete(() => resolve())
        .start();
    });
  }

  attachToSpreader(containerId: string): void {
    const mesh = this.containerMeshes.get(containerId);
    if (!mesh || !this.spreader) return;
    this.craneCarriedMesh = mesh;
    this.spreader.attach(mesh);
    // Snap container to hang directly under spreader for visual correctness
    mesh.position.set(0, -(0.15 + BOX.h / 2), 0);
    mesh.rotation.set(0, 0, 0);
  }

  detachFromSpreader(): void {
    if (!this.craneCarriedMesh) return;
    const mesh = this.craneCarriedMesh;
    this.scene.attach(mesh);
    this.craneCarriedMesh = null;
  }

  removeContainerMesh(id: string): void {
    const mesh = this.containerMeshes.get(id);
    if (!mesh) return;
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    this.containerMeshes.delete(id);
  }

  pickAt(x: number, y: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((x - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((y - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const meshes = Array.from(this.containerMeshes.values());
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.containerId as string) ?? null;
    }
    return null;
  }

  private onPointerMove = (e: PointerEvent): void => {
    const id = this.pickAt(e.clientX, e.clientY);
    this.setHovered(id);
    this.callbacks.onHover(id, e.clientX, e.clientY);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    const id = this.pickAt(e.clientX, e.clientY);
    this.callbacks.onClick(id);
  };

  private onResize = (): void => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const t = performance.now();
    this.tweenGroup.update(t);
    this.updateCable();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.renderer.domElement.removeEventListener(
      "pointermove",
      this.onPointerMove,
    );
    this.renderer.domElement.removeEventListener(
      "pointerdown",
      this.onPointerDown,
    );
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
