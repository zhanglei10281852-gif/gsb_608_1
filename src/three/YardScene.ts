import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import TWEEN from '@tweenjs/tween.js';
import type { Container } from '../types';
import {
  YARD_COLS, YARD_ROWS, YARD_TIERS,
  CONTAINER_WIDTH, CONTAINER_LENGTH, CONTAINER_HEIGHT,
  GAP_X, GAP_Z, GAP_Y, STATUS_COLORS, VIEW_PRESETS
} from '../utils/constants';
import { buildYardGrid, getStackHeight } from '../utils/mockData';

export interface HoverInfo {
  container: Container | null;
  screenX: number;
  screenY: number;
}

export interface ContainerMeshData {
  container: Container;
  mesh: THREE.Mesh;
  originalMaterial: THREE.MeshStandardMaterial;
}

export class YardScene {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;

  private containerMeshes: Map<string, ContainerMeshData> = new Map();
  private containersGroup: THREE.Group;
  private heatmapGroup: THREE.Group;
  private gantryGroup: THREE.Group;
  private trolley!: THREE.Mesh;
  private cable!: THREE.Mesh;
  private spreaderMesh!: THREE.Mesh;

  private grid: (Container | null)[][][] = [];
  private animationId: number | null = null;
  private isHeatmapMode = false;

  public onHover: ((info: HoverInfo | null) => void) | null = null;
  public onClick: ((container: Container | null) => void) | null = null;

  private highlightedMesh: THREE.Mesh | null = null;
  private selectedContainerId: string | null = null;
  private blinkTimeout: number | null = null;

  private readonly CRANE_BEAM_Y = 12;
  private readonly CRANE_TROLLEY_Y = 11.2;
  private readonly SPREADER_UP_Y = 9;
  private readonly CRANE_HOME_Z = 0;
  private readonly CRANE_HOME_X = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f172a);
    this.scene.fog = new THREE.Fog(0x0f172a, 80, 150);

    const aspect = container.clientWidth / container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 500);
    this.camera.position.set(VIEW_PRESETS.iso.position.x, VIEW_PRESETS.iso.position.y, VIEW_PRESETS.iso.position.z);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 100;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.target.set(VIEW_PRESETS.iso.target.x, VIEW_PRESETS.iso.target.y, VIEW_PRESETS.iso.target.z);

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    this.containersGroup = new THREE.Group();
    this.heatmapGroup = new THREE.Group();
    this.gantryGroup = new THREE.Group();
    this.heatmapGroup.visible = false;
    this.scene.add(this.containersGroup);
    this.scene.add(this.heatmapGroup);
    this.scene.add(this.gantryGroup);

    this.setupLights();
    this.createGround();
    this.createRails();
    this.createGantryCrane();
    this.setupEventListeners();
    this.animate();
  }

  private setupLights(): void {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(30, 50, 30);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.left = -40;
    dirLight.shadow.camera.right = 40;
    dirLight.shadow.camera.top = 40;
    dirLight.shadow.camera.bottom = -40;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 120;
    this.scene.add(dirLight);

    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x362d1f, 0.3);
    this.scene.add(hemiLight);
  }

  private createGround(): void {
    const yardWidth = YARD_COLS * (CONTAINER_WIDTH + GAP_X);
    const yardLength = YARD_ROWS * (CONTAINER_LENGTH + GAP_Z);
    const groundSize = Math.max(yardWidth, yardLength) + 10;

    const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x374151,
      roughness: 0.9,
      metalness: 0.1
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    this.scene.add(groundMesh);

    const gridHelper = new THREE.GridHelper(groundSize, 60, 0x4b5563, 0x374151);
    gridHelper.position.y = 0.01;
    this.scene.add(gridHelper);
  }

  private createRails(): void {
    const yardLength = YARD_ROWS * (CONTAINER_LENGTH + GAP_Z) + 4;
    const railX1 = -YARD_COLS * (CONTAINER_WIDTH + GAP_X) / 2 - 2;
    const railX2 = YARD_COLS * (CONTAINER_WIDTH + GAP_X) / 2 + 2;

    const railMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.3 });
    const railGeo = new THREE.BoxGeometry(0.3, 0.2, yardLength);

    const rail1 = new THREE.Mesh(railGeo, railMat);
    rail1.position.set(railX1, 0.1, 0);
    rail1.castShadow = true;
    rail1.receiveShadow = true;
    this.scene.add(rail1);

    const rail2 = new THREE.Mesh(railGeo, railMat);
    rail2.position.set(railX2, 0.1, 0);
    rail2.castShadow = true;
    rail2.receiveShadow = true;
    this.scene.add(rail2);

    const tieGeo = new THREE.BoxGeometry(0.5, 0.1, 0.3);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x4b5563 });
    for (let z = -yardLength / 2; z <= yardLength / 2; z += 1.5) {
      const tie1 = new THREE.Mesh(tieGeo, tieMat);
      tie1.position.set(railX1, 0.05, z);
      this.scene.add(tie1);
      const tie2 = new THREE.Mesh(tieGeo, tieMat);
      tie2.position.set(railX2, 0.05, z);
      this.scene.add(tie2);
    }
  }

  private createGantryCrane(): void {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.6, roughness: 0.4 });
    const railX1 = -YARD_COLS * (CONTAINER_WIDTH + GAP_X) / 2 - 2;
    const railX2 = YARD_COLS * (CONTAINER_WIDTH + GAP_X) / 2 + 2;
    const span = railX2 - railX1;

    const legGeo = new THREE.BoxGeometry(0.4, 12, 0.4);
    const leg1 = new THREE.Mesh(legGeo, frameMat);
    leg1.position.set(railX1, 6, this.CRANE_HOME_Z);
    leg1.castShadow = true;
    this.gantryGroup.add(leg1);

    const leg2 = new THREE.Mesh(legGeo, frameMat);
    leg2.position.set(railX2, 6, this.CRANE_HOME_Z);
    leg2.castShadow = true;
    this.gantryGroup.add(leg2);

    const beamGeo = new THREE.BoxGeometry(span + 1, 0.6, 0.6);
    const beam = new THREE.Mesh(beamGeo, frameMat);
    beam.position.set(0, this.CRANE_BEAM_Y, this.CRANE_HOME_Z);
    beam.castShadow = true;
    this.gantryGroup.add(beam);

    const trolleyGeo = new THREE.BoxGeometry(1.5, 0.8, 1.5);
    const trolleyMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.3 });
    this.trolley = new THREE.Mesh(trolleyGeo, trolleyMat);
    this.trolley.position.set(this.CRANE_HOME_X, this.CRANE_TROLLEY_Y, this.CRANE_HOME_Z);
    this.trolley.castShadow = true;
    this.gantryGroup.add(this.trolley);

    const cableGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8);
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
    this.cable = new THREE.Mesh(cableGeo, cableMat);
    this.cable.position.set(this.CRANE_HOME_X, (this.CRANE_TROLLEY_Y + this.SPREADER_UP_Y) / 2, this.CRANE_HOME_Z);
    this.cable.scale.y = this.CRANE_TROLLEY_Y - this.SPREADER_UP_Y;
    this.gantryGroup.add(this.cable);

    const spreaderGeo = new THREE.BoxGeometry(CONTAINER_WIDTH + 0.4, 0.2, CONTAINER_LENGTH + 0.4);
    const spreaderMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.2 });
    this.spreaderMesh = new THREE.Mesh(spreaderGeo, spreaderMat);
    this.spreaderMesh.position.set(this.CRANE_HOME_X, this.SPREADER_UP_Y, this.CRANE_HOME_Z);
    this.spreaderMesh.castShadow = true;
    this.gantryGroup.add(this.spreaderMesh);

    this.gantryGroup.position.set(0, 0, 0);
  }

  private resetCranePosition(): Promise<void> {
    return new Promise((resolve) => {
      const s = {
        gantryZ: this.gantryGroup.position.z,
        trolleyX: this.trolley.position.x,
        spreaderY: this.spreaderMesh.position.y
      };
      new TWEEN.Tween(s)
        .to({
          gantryZ: this.CRANE_HOME_Z,
          trolleyX: this.CRANE_HOME_X,
          spreaderY: this.SPREADER_UP_Y
        }, 500)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.applyCraneTransform(s);
        })
        .onComplete(() => resolve())
        .start();
    });
  }

  private setCableLength(length: number): void {
    this.cable.scale.y = Math.max(0.1, length);
    this.cable.position.y = this.CRANE_TROLLEY_Y - length / 2;
  }

  public getWorldPosition(col: number, row: number, tier: number): THREE.Vector3 {
    const yardWidth = YARD_COLS * (CONTAINER_WIDTH + GAP_X) - GAP_X;
    const yardLength = YARD_ROWS * (CONTAINER_LENGTH + GAP_Z) - GAP_Z;
    const x = col * (CONTAINER_WIDTH + GAP_X) - yardWidth / 2 + CONTAINER_WIDTH / 2;
    const z = row * (CONTAINER_LENGTH + GAP_Z) - yardLength / 2 + CONTAINER_LENGTH / 2;
    const y = tier * (CONTAINER_HEIGHT + GAP_Y) + CONTAINER_HEIGHT / 2;
    return new THREE.Vector3(x, y, z);
  }

  public loadContainers(containers: Container[]): void {
    this.containersGroup.clear();
    this.containerMeshes.clear();
    this.grid = buildYardGrid(containers);

    containers.forEach(container => {
      this.createContainerMesh(container);
    });

    this.updateHeatmap();
  }

  private createContainerMesh(container: Container): void {
    const geo = new THREE.BoxGeometry(CONTAINER_WIDTH, CONTAINER_HEIGHT, CONTAINER_LENGTH);
    const color = STATUS_COLORS[container.status] || 0x666666;
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.7,
      metalness: 0.3
    });
    const mesh = new THREE.Mesh(geo, mat);
    const pos = this.getWorldPosition(container.position.col, container.position.row, container.position.tier);
    mesh.position.copy(pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { containerId: container.id, isContainer: true };
    this.containersGroup.add(mesh);
    this.containerMeshes.set(container.id, { container, mesh, originalMaterial: mat });
  }

  private updateHeatmap(): void {
    this.heatmapGroup.clear();

    const yardWidth = YARD_COLS * (CONTAINER_WIDTH + GAP_X) - GAP_X;
    const yardLength = YARD_ROWS * (CONTAINER_LENGTH + GAP_Z) - GAP_Z;

    for (let c = 0; c < YARD_COLS; c++) {
      for (let r = 0; r < YARD_ROWS; r++) {
        const height = getStackHeight(this.grid, c, r);
        const ratio = height / YARD_TIERS;
        const color = this.getHeatmapColor(ratio);
        const geo = new THREE.BoxGeometry(CONTAINER_WIDTH, 0.3, CONTAINER_LENGTH);
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
        const mesh = new THREE.Mesh(geo, mat);
        const x = c * (CONTAINER_WIDTH + GAP_X) - yardWidth / 2 + CONTAINER_WIDTH / 2;
        const z = r * (CONTAINER_LENGTH + GAP_Z) - yardLength / 2 + CONTAINER_LENGTH / 2;
        mesh.position.set(x, 0.15, z);
        this.heatmapGroup.add(mesh);
      }
    }
  }

  private getHeatmapColor(ratio: number): number {
    if (ratio === 0) return 0xffffff;
    const colors = [0xffffff, 0xfef3c7, 0xfbbf24, 0xf97316, 0xdc2626, 0x7f1d1d];
    const idx = Math.min(Math.floor(ratio * YARD_TIERS), colors.length - 1);
    return colors[idx];
  }

  public setHeatmapMode(enabled: boolean): void {
    this.isHeatmapMode = enabled;
    this.containersGroup.visible = !enabled;
    this.heatmapGroup.visible = enabled;
    this.gantryGroup.visible = !enabled;
  }

  public setViewPreset(preset: 'top' | 'side' | 'iso'): void {
    const presetData = VIEW_PRESETS[preset];
    this.flyToCamera(
      new THREE.Vector3(presetData.position.x, presetData.position.y, presetData.position.z),
      new THREE.Vector3(presetData.target.x, presetData.target.y, presetData.target.z)
    );
  }

  public flyToContainer(containerId: string): void {
    const meshData = this.containerMeshes.get(containerId);
    if (!meshData) return;

    const targetPos = meshData.mesh.position.clone();
    const cameraOffset = new THREE.Vector3(8, 10, 8);
    const cameraPos = targetPos.clone().add(cameraOffset);

    this.flyToCamera(cameraPos, targetPos);
    this.blinkHighlight(containerId);
  }

  private flyToCamera(toPos: THREE.Vector3, toTarget: THREE.Vector3): void {
    const fromPos = this.camera.position.clone();
    const fromTarget = this.controls.target.clone();

    new TWEEN.Tween({ t: 0 })
      .to({ t: 1 }, 800)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(({ t }) => {
        this.camera.position.lerpVectors(fromPos, toPos, t);
        this.controls.target.lerpVectors(fromTarget, toTarget, t);
        this.controls.update();
      })
      .start();
  }

  private blinkHighlight(containerId: string): void {
    if (this.blinkTimeout) {
      clearInterval(this.blinkTimeout);
    }

    const meshData = this.containerMeshes.get(containerId);
    if (!meshData) return;

    let blinkCount = 0;
    const highlightMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.8
    });

    this.blinkTimeout = window.setInterval(() => {
      blinkCount++;
      if (blinkCount > 10) {
        if (this.blinkTimeout) clearInterval(this.blinkTimeout);
        if (this.selectedContainerId !== containerId) {
          meshData.mesh.material = meshData.originalMaterial;
        }
        return;
      }
      if (blinkCount % 2 === 1) {
        meshData.mesh.material = highlightMat;
      } else {
        meshData.mesh.material = this.selectedContainerId === containerId
          ? new THREE.MeshStandardMaterial({
              color: meshData.originalMaterial.color,
              emissive: 0x22d3ee,
              emissiveIntensity: 0.3,
              roughness: 0.7,
              metalness: 0.3
            })
          : meshData.originalMaterial;
      }
    }, 200);
  }

  public async performDispatch(container: Container): Promise<number> {
    const { col, row, tier } = container.position;
    const toMove: Container[] = [];

    for (let t = YARD_TIERS - 1; t > tier; t--) {
      const c = this.grid[col][row][t];
      if (c) {
        toMove.push(c);
      }
    }

    let flipCount = 0;
    const exitPos = new THREE.Vector3(
      -YARD_COLS * (CONTAINER_WIDTH + GAP_X) / 2 - 6,
      CONTAINER_HEIGHT / 2,
      0
    );

    for (const contToMove of toMove) {
      const emptySlot = this.findNearestEmptySlot(col, row);
      if (emptySlot) {
        await this.moveContainerAnimation(contToMove, emptySlot);
        this.grid[contToMove.position.col][contToMove.position.row][contToMove.position.tier] = null;
        contToMove.position = { col: emptySlot.col, row: emptySlot.row, tier: emptySlot.tier };
        this.grid[emptySlot.col][emptySlot.row][emptySlot.tier] = contToMove;
        const meshData = this.containerMeshes.get(contToMove.id);
        if (meshData) {
          meshData.container.position = contToMove.position;
        }
        flipCount++;
      }
    }

    await this.moveContainerAnimation(container, { col: -1, row: -1, tier: -1 }, exitPos, true);
    this.grid[col][row][tier] = null;
    const meshData = this.containerMeshes.get(container.id);
    if (meshData) {
      this.containersGroup.remove(meshData.mesh);
      meshData.mesh.geometry.dispose();
      (meshData.mesh.material as THREE.Material).dispose();
      this.containerMeshes.delete(container.id);
    }
    this.updateHeatmap();
    await this.resetCranePosition();

    return flipCount;
  }

  private findNearestEmptySlot(nearCol: number, nearRow: number): { col: number; row: number; tier: number } | null {
    for (let dist = 1; dist < Math.max(YARD_COLS, YARD_ROWS); dist++) {
      for (let c = Math.max(0, nearCol - dist); c <= Math.min(YARD_COLS - 1, nearCol + dist); c++) {
        for (let r = Math.max(0, nearRow - dist); r <= Math.min(YARD_ROWS - 1, nearRow + dist); r++) {
          if (c === nearCol && r === nearRow) continue;
          for (let t = 0; t < YARD_TIERS; t++) {
            let canPlace = true;
            if (t > 0) {
              for (let below = 0; below < t; below++) {
                if (!this.grid[c][r][below]) {
                  canPlace = false;
                  break;
                }
              }
            }
            if (canPlace && !this.grid[c][r][t]) {
              return { col: c, row: r, tier: t };
            }
          }
        }
      }
    }
    return null;
  }

  private async moveContainerAnimation(
    container: Container,
    targetSlot: { col: number; row: number; tier: number },
    fixedTarget?: THREE.Vector3,
    isExit: boolean = false
  ): Promise<void> {
    const meshData = this.containerMeshes.get(container.id);
    if (!meshData && !fixedTarget) return;

    const startPos = meshData
      ? meshData.mesh.getWorldPosition(new THREE.Vector3())
      : this.getWorldPosition(container.position.col, container.position.row, container.position.tier);
    const targetPos = fixedTarget || this.getWorldPosition(targetSlot.col, targetSlot.row, targetSlot.tier);

    const containerMesh = meshData ? meshData.mesh : null;

    const gantryStartZ = this.gantryGroup.position.z;
    const trolleyStartX = this.trolley.position.x;
    const spreaderStartY = this.spreaderMesh.position.y;

    const pickSpreaderWorldY = startPos.y + CONTAINER_HEIGHT / 2 + 0.15;
    const placeSpreaderWorldY = targetPos.y + CONTAINER_HEIGHT / 2 + 0.15;
    const liftSpreaderY = this.SPREADER_UP_Y;

    const containerLocalOffsetY = -CONTAINER_HEIGHT / 2 - 0.1;

    const moveDuration = Math.max(700, (Math.abs(targetPos.x - startPos.x) + Math.abs(targetPos.z - startPos.z)) * 35);

    const tweenState = {
      gantryZ: gantryStartZ,
      trolleyX: trolleyStartX,
      spreaderY: spreaderStartY
    };

    await new Promise<void>((resolve) => {
      new TWEEN.Tween(tweenState)
        .to({ gantryZ: startPos.z, trolleyX: startPos.x }, 600)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.applyCraneTransform(tweenState);
        })
        .onComplete(() => resolve())
        .start();
    });

    await new Promise<void>((resolve) => {
      new TWEEN.Tween(tweenState)
        .to({ spreaderY: pickSpreaderWorldY }, 500)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.applyCraneTransform(tweenState);
        })
        .onComplete(() => resolve())
        .start();
    });

    if (containerMesh) {
      this.spreaderMesh.attach(containerMesh);
      containerMesh.position.set(0, containerLocalOffsetY, 0);
    }

    await new Promise<void>((resolve) => {
      new TWEEN.Tween(tweenState)
        .to({ spreaderY: liftSpreaderY }, 500)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.applyCraneTransform(tweenState);
        })
        .onComplete(() => resolve())
        .start();
    });

    await new Promise<void>((resolve) => {
      new TWEEN.Tween(tweenState)
        .to({ gantryZ: targetPos.z, trolleyX: targetPos.x }, moveDuration)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.applyCraneTransform(tweenState);
        })
        .onComplete(() => resolve())
        .start();
    });

    if (isExit) {
      if (containerMesh) {
        containerMesh.visible = false;
        this.containersGroup.attach(containerMesh);
      }
      await new Promise<void>((resolve) => {
        new TWEEN.Tween(tweenState)
          .to({ spreaderY: liftSpreaderY }, 100)
          .onComplete(() => resolve())
          .start();
      });
      return;
    }

    await new Promise<void>((resolve) => {
      new TWEEN.Tween(tweenState)
        .to({ spreaderY: placeSpreaderWorldY }, 500)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.applyCraneTransform(tweenState);
        })
        .onComplete(() => resolve())
        .start();
    });

    if (containerMesh) {
      this.containersGroup.attach(containerMesh);
      containerMesh.position.copy(targetPos);
    }

    await new Promise<void>((resolve) => {
      new TWEEN.Tween(tweenState)
        .to({ spreaderY: liftSpreaderY }, 500)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(() => {
          this.applyCraneTransform(tweenState);
        })
        .onComplete(() => resolve())
        .start();
    });
  }

  private applyCraneTransform(s: { gantryZ: number; trolleyX: number; spreaderY: number }): void {
    this.gantryGroup.position.z = s.gantryZ;

    this.trolley.position.x = s.trolleyX;
    this.cable.position.x = s.trolleyX;
    this.spreaderMesh.position.x = s.trolleyX;

    this.trolley.position.z = 0;
    this.cable.position.z = 0;
    this.spreaderMesh.position.z = 0;

    this.spreaderMesh.position.y = s.spreaderY;

    const cableLen = this.CRANE_TROLLEY_Y - s.spreaderY;
    this.setCableLength(cableLen);
  }

  private findParentContainerMesh(obj: THREE.Object3D | null): THREE.Mesh | null {
    while (obj) {
      if (obj.userData && obj.userData.isContainer && obj instanceof THREE.Mesh) {
        return obj;
      }
      obj = obj.parent;
    }
    return null;
  }

  private setupEventListeners(): void {
    this.renderer.domElement.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.renderer.domElement.addEventListener('click', this.onMouseClick.bind(this));
    window.addEventListener('resize', this.onResize.bind(this));
  }

  private onMouseMove(event: MouseEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.isHeatmapMode) {
      if (this.highlightedMesh) {
        this.restoreMesh(this.highlightedMesh);
        this.highlightedMesh = null;
      }
      if (this.onHover) this.onHover(null);
      return;
    }

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.containersGroup.children, true);

    if (this.highlightedMesh) {
      this.restoreMesh(this.highlightedMesh);
      this.highlightedMesh = null;
    }

    const containerMesh = this.findParentContainerMesh(intersects.length > 0 ? intersects[0].object : null);

    if (containerMesh) {
      this.highlightedMesh = containerMesh;
      const mat = containerMesh.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(0xffffff);
      mat.emissiveIntensity = 0.3;

      const containerId = containerMesh.userData.containerId;
      const meshData = this.containerMeshes.get(containerId);
      if (meshData && this.onHover) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.onHover({
          container: meshData.container,
          screenX: event.clientX,
          screenY: event.clientY
        });
      }
    } else {
      this.renderer.domElement.style.cursor = 'default';
      if (this.onHover) this.onHover(null);
    }
  }

  private restoreMesh(mesh: THREE.Mesh): void {
    const containerId = mesh.userData.containerId;
    const meshData = this.containerMeshes.get(containerId);
    if (meshData && containerId !== this.selectedContainerId) {
      mesh.material = meshData.originalMaterial;
    }
  }

  private onMouseClick(event: MouseEvent): void {
    if (this.isHeatmapMode) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.containersGroup.children, true);

    const containerMesh = this.findParentContainerMesh(intersects.length > 0 ? intersects[0].object : null);

    if (containerMesh) {
      const containerId = containerMesh.userData.containerId;
      const meshData = this.containerMeshes.get(containerId);

      if (this.selectedContainerId && this.selectedContainerId !== containerId) {
        const prevData = this.containerMeshes.get(this.selectedContainerId);
        if (prevData) {
          prevData.mesh.material = prevData.originalMaterial;
        }
      }

      this.selectedContainerId = containerId;

      if (meshData) {
        const selectedMat = new THREE.MeshStandardMaterial({
          color: meshData.originalMaterial.color,
          emissive: 0x22d3ee,
          emissiveIntensity: 0.3,
          roughness: 0.7,
          metalness: 0.3
        });
        containerMesh.material = selectedMat;

        if (this.onClick) this.onClick(meshData.container);
      }
    } else {
      if (this.selectedContainerId) {
        const prevData = this.containerMeshes.get(this.selectedContainerId);
        if (prevData) {
          prevData.mesh.material = prevData.originalMaterial;
        }
      }
      this.selectedContainerId = null;
      if (this.onClick) this.onClick(null);
    }
  }

  private onResize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private animate(): void {
    this.animationId = requestAnimationFrame(this.animate.bind(this));
    TWEEN.update();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public getContainerByNo(containerNo: string): Container | null {
    for (const [, data] of this.containerMeshes) {
      if (data.container.containerNo.toUpperCase().includes(containerNo.toUpperCase())) {
        return data.container;
      }
    }
    return null;
  }

  public getAllContainers(): Container[] {
    return Array.from(this.containerMeshes.values()).map(d => d.container);
  }

  public refreshGrid(): void {
    this.grid = buildYardGrid(this.getAllContainers());
    this.updateHeatmap();
  }

  public dispose(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.blinkTimeout) {
      clearInterval(this.blinkTimeout);
    }
    window.removeEventListener('resize', this.onResize.bind(this));
    this.renderer.dispose();
    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
