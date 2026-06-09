import { ref, onMounted, onUnmounted, type Ref } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useYardStore } from "@/stores/yardStore";
import {
  YARD_CONFIG,
  CONTAINER_SCALE,
  CONTAINER_GAP,
  STATUS_COLORS,
  CRANE_RAIL_Y,
  SPREADER_DEFAULT_Y_OFFSET,
} from "@/utils/constants";
import type { Container } from "@/types";

export function useThreeScene(canvasRef: Ref<HTMLCanvasElement | null>) {
  const store = useYardStore();

  let scene: THREE.Scene;
  let camera: THREE.PerspectiveCamera;
  let renderer: THREE.WebGLRenderer;
  let controls: OrbitControls;
  let animationFrameId: number = 0;
  const containerMeshes = new Map<string, THREE.Mesh>();
  let craneGroup!: THREE.Group;
  let trolleyGroup!: THREE.Group;
  let craneSpreader!: THREE.Mesh;
  let craneCable!: THREE.Mesh;
  let raycaster!: THREE.Raycaster;
  let mouse!: THREE.Vector2;

  const isInitialized = ref(false);
  const mousePosition = ref({ x: 0, y: 0 });

  function getWorldPosition(col: number, row: number, tier: number) {
    const totalWidth =
      YARD_CONFIG.columns * (CONTAINER_SCALE.width + CONTAINER_GAP);
    const totalDepth =
      YARD_CONFIG.rows * (CONTAINER_SCALE.depth + CONTAINER_GAP);
    const offsetX = -totalWidth / 2 + CONTAINER_SCALE.width / 2;
    const offsetZ = -totalDepth / 2 + CONTAINER_SCALE.depth / 2;

    return {
      x: offsetX + col * (CONTAINER_SCALE.width + CONTAINER_GAP),
      y:
        tier * (CONTAINER_SCALE.height + CONTAINER_GAP) +
        CONTAINER_SCALE.height / 2,
      z: offsetZ + row * (CONTAINER_SCALE.depth + CONTAINER_GAP),
    };
  }

  function init() {
    if (!canvasRef.value) return;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1628);
    scene.fog = new THREE.FogExp2(0x0a1628, 0.003);

    const aspect = canvasRef.value.clientWidth / canvasRef.value.clientHeight;
    camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 500);
    camera.position.set(60, 70, 80);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.value,
      antialias: true,
      alpha: false,
    });
    renderer.setSize(canvasRef.value.clientWidth, canvasRef.value.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 10;
    controls.maxDistance = 200;

    setupLights();
    setupGround();
    setupRails();
    setupCrane();
    createContainers();

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    isInitialized.value = true;
    animate();
  }

  function setupLights() {
    const ambientLight = new THREE.AmbientLight(0x334466, 0.8);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(30, 60, 40);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 200;
    dirLight.shadow.camera.left = -80;
    dirLight.shadow.camera.right = 80;
    dirLight.shadow.camera.top = 80;
    dirLight.shadow.camera.bottom = -80;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x4488aa, 0.4);
    fillLight.position.set(-20, 30, -30);
    scene.add(fillLight);

    const hemisphereLight = new THREE.HemisphereLight(0x446688, 0x111122, 0.3);
    scene.add(hemisphereLight);
  }

  function setupGround() {
    const totalWidth =
      YARD_CONFIG.columns * (CONTAINER_SCALE.width + CONTAINER_GAP) + 10;
    const totalDepth =
      YARD_CONFIG.rows * (CONTAINER_SCALE.depth + CONTAINER_GAP) + 10;

    const groundGeo = new THREE.PlaneGeometry(totalWidth, totalDepth);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1a2a3a,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(
      Math.max(totalWidth, totalDepth),
      40,
      0x1a3a4a,
      0x0f2030,
    );
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);
  }

  function setupRails() {
    const totalDepth =
      YARD_CONFIG.rows * (CONTAINER_SCALE.depth + CONTAINER_GAP);
    const totalWidth =
      YARD_CONFIG.columns * (CONTAINER_SCALE.width + CONTAINER_GAP);
    const halfWidth = totalWidth / 2 + 3;

    const railMat = new THREE.LineBasicMaterial({
      color: 0x44aacc,
      linewidth: 2,
    });

    const points1 = [
      new THREE.Vector3(-halfWidth, 0.05, -totalDepth / 2 - 2),
      new THREE.Vector3(-halfWidth, 0.05, totalDepth / 2 + 2),
    ];
    const points2 = [
      new THREE.Vector3(halfWidth, 0.05, -totalDepth / 2 - 2),
      new THREE.Vector3(halfWidth, 0.05, totalDepth / 2 + 2),
    ];

    const geo1 = new THREE.BufferGeometry().setFromPoints(points1);
    const geo2 = new THREE.BufferGeometry().setFromPoints(points2);

    const railLine1 = new THREE.Line(geo1, railMat);
    const railLine2 = new THREE.Line(geo2, railMat);
    scene.add(railLine1);
    scene.add(railLine2);

    const railShape = new THREE.Shape();
    railShape.moveTo(-0.15, 0);
    railShape.lineTo(0.15, 0);
    railShape.lineTo(0.15, 0.1);
    railShape.lineTo(-0.15, 0.1);
    railShape.lineTo(-0.15, 0);

    const railExtrudeSettings = { depth: totalDepth + 4, bevelEnabled: false };
    const railGeo = new THREE.ExtrudeGeometry(railShape, railExtrudeSettings);
    const rail3D = new THREE.MeshStandardMaterial({
      color: 0x556677,
      metalness: 0.8,
      roughness: 0.3,
    });

    const railMesh1 = new THREE.Mesh(railGeo, rail3D);
    railMesh1.position.set(-halfWidth, 0, -totalDepth / 2 - 2);
    scene.add(railMesh1);

    const railMesh2 = new THREE.Mesh(railGeo.clone(), rail3D);
    railMesh2.position.set(halfWidth, 0, -totalDepth / 2 - 2);
    scene.add(railMesh2);
  }

  function setupCrane() {
    craneGroup = new THREE.Group();
    trolleyGroup = new THREE.Group();

    const totalWidth =
      YARD_CONFIG.columns * (CONTAINER_SCALE.width + CONTAINER_GAP);
    const halfWidth = totalWidth / 2 + 3;
    const craneHeight = CRANE_RAIL_Y;
    const spreaderDefaultY = craneHeight + SPREADER_DEFAULT_Y_OFFSET;

    const legMat = new THREE.MeshStandardMaterial({
      color: 0xcc4422,
      metalness: 0.6,
      roughness: 0.4,
    });
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xdd5533,
      metalness: 0.6,
      roughness: 0.4,
    });

    const legGeo = new THREE.BoxGeometry(0.6, craneHeight, 0.6);
    const leg1 = new THREE.Mesh(legGeo, legMat);
    leg1.position.set(-halfWidth + 0.5, craneHeight / 2, 0);
    craneGroup.add(leg1);

    const leg2 = new THREE.Mesh(legGeo, legMat);
    leg2.position.set(halfWidth - 0.5, craneHeight / 2, 0);
    craneGroup.add(leg2);

    const beamGeo = new THREE.BoxGeometry(totalWidth + 6, 0.8, 1.0);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0, craneHeight, 0);
    craneGroup.add(beam);

    const trolleyGeo = new THREE.BoxGeometry(2.0, 0.5, 1.5);
    const trolleyMat = new THREE.MeshStandardMaterial({
      color: 0xee6644,
      metalness: 0.5,
      roughness: 0.5,
    });
    const trolley = new THREE.Mesh(trolleyGeo, trolleyMat);
    trolley.position.set(0, craneHeight - 0.7, 0);
    trolleyGroup.add(trolley);

    const cableLength = craneHeight - 0.9 - spreaderDefaultY;
    const cableGeo = new THREE.CylinderGeometry(0.04, 0.04, cableLength, 4);
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0xaaaaaa,
      metalness: 0.5,
    });
    craneCable = new THREE.Mesh(cableGeo, cableMat);
    craneCable.position.set(0, craneHeight - 0.9 - cableLength / 2, 0);
    trolleyGroup.add(craneCable);

    const spreaderGeo = new THREE.BoxGeometry(
      CONTAINER_SCALE.width + 0.6,
      0.4,
      CONTAINER_SCALE.depth + 0.6,
    );
    const spreaderMat = new THREE.MeshStandardMaterial({
      color: 0xffaa00,
      metalness: 0.7,
      roughness: 0.3,
      emissive: 0xffaa00,
      emissiveIntensity: 0.3,
    });
    craneSpreader = new THREE.Mesh(spreaderGeo, spreaderMat);
    craneSpreader.position.set(0, spreaderDefaultY, 0);
    trolleyGroup.add(craneSpreader);

    trolleyGroup.position.set(0, 0, 0);
    craneGroup.add(trolleyGroup);

    scene.add(craneGroup);
  }

  function updateCable() {
    if (!craneCable || !craneSpreader) return;
    const craneHeight = CRANE_RAIL_Y;
    const trolleyBottom = craneHeight - 0.9;
    const spreaderTop = craneSpreader.position.y + 0.2;
    const cableLength = Math.max(0.1, trolleyBottom - spreaderTop);
    const originalHeight = (craneCable.geometry as THREE.CylinderGeometry)
      .parameters.height;
    craneCable.scale.y = cableLength / originalHeight;
    craneCable.position.set(0, trolleyBottom - cableLength / 2, 0);
  }

  function createContainerMesh(container: Container): THREE.Mesh {
    const geo = new THREE.BoxGeometry(
      CONTAINER_SCALE.width,
      CONTAINER_SCALE.height,
      CONTAINER_SCALE.depth,
    );

    const color = STATUS_COLORS[container.status];
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.6,
      metalness: 0.3,
    });

    const mesh = new THREE.Mesh(geo, mat);
    const pos = getWorldPosition(
      container.column,
      container.row,
      container.tier,
    );
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      containerId: container.id,
      column: container.column,
      row: container.row,
      tier: container.tier,
    };

    const edges = new THREE.EdgesGeometry(geo);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.15,
    });
    const wireframe = new THREE.LineSegments(edges, lineMat);
    mesh.add(wireframe);

    return mesh;
  }

  function createContainers() {
    for (const container of store.containers) {
      const mesh = createContainerMesh(container);
      scene.add(mesh);
      containerMeshes.set(container.id, mesh);
    }
  }

  function getContainerMesh(id: string): THREE.Mesh | undefined {
    return containerMeshes.get(id);
  }

  function highlightContainer(id: string | null) {
    for (const [meshId, mesh] of containerMeshes) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (meshId === id) {
        mat.emissive.setHex(0x00e5ff);
        mat.emissiveIntensity = 0.5;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }
  }

  function flashContainer(id: string) {
    const mesh = containerMeshes.get(id);
    if (!mesh) return;

    let count = 0;
    const maxFlashes = 6;
    const interval = setInterval(() => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (count % 2 === 0) {
        mat.emissive.setHex(0x00e5ff);
        mat.emissiveIntensity = 0.8;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
      count++;
      if (count >= maxFlashes) {
        clearInterval(interval);
        const mat2 = mesh.material as THREE.MeshStandardMaterial;
        mat2.emissive.setHex(0x000000);
        mat2.emissiveIntensity = 0;
      }
    }, 300);
  }

  function raycast(
    clientX: number,
    clientY: number,
    rect: DOMRect,
  ): Container | null {
    if (!canvasRef.value) return null;

    mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const meshes = Array.from(containerMeshes.values());
    const intersects = raycaster.intersectObjects(meshes, false);

    if (intersects.length > 0) {
      const hit = intersects[0].object as THREE.Mesh;
      const containerId = hit.userData.containerId as string;
      return store.containers.find((c) => c.id === containerId) || null;
    }

    return null;
  }

  function getScreenPosition(
    container: Container,
    rect: DOMRect,
  ): { x: number; y: number } | null {
    const mesh = containerMeshes.get(container.id);
    if (!mesh) return null;

    const pos = new THREE.Vector3();
    mesh.getWorldPosition(pos);
    pos.project(camera);

    return {
      x: (pos.x * 0.5 + 0.5) * rect.width + rect.left,
      y: (-pos.y * 0.5 + 0.5) * rect.height + rect.top,
    };
  }

  function updateHeatmapMode(enabled: boolean) {
    if (enabled) {
      const heightMap = new Map<string, number>();
      for (const container of store.containers) {
        const key = `${container.column}-${container.row}`;
        const current = heightMap.get(key) || 0;
        heightMap.set(key, Math.max(current, container.tier + 1));
      }

      for (const [id, mesh] of containerMeshes) {
        const container = store.containers.find((c) => c.id === id);
        if (!container) continue;
        const key = `${container.column}-${container.row}`;
        const height = heightMap.get(key) || 0;
        const ratio = height / YARD_CONFIG.maxTier;
        const mat = mesh.material as THREE.MeshStandardMaterial;

        const r = ratio;
        const g = 1 - ratio * 0.7;
        const b = 1 - ratio;
        mat.color.setRGB(r, g, b);
        mat.emissive.setRGB(r * 0.2, g * 0.2, b * 0.2);
        mat.emissiveIntensity = 0.3;
      }
    } else {
      for (const [id, mesh] of containerMeshes) {
        const container = store.containers.find((c) => c.id === id);
        if (!container) continue;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(STATUS_COLORS[container.status]);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }
  }

  function removeContainerMesh(id: string) {
    const mesh = containerMeshes.get(id);
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      containerMeshes.delete(id);
    }
  }

  function moveContainerMesh(
    id: string,
    col: number,
    row: number,
    tier: number,
  ) {
    const mesh = containerMeshes.get(id);
    if (mesh) {
      const pos = getWorldPosition(col, row, tier);
      mesh.position.set(pos.x, pos.y, pos.z);
    }
  }

  function animate() {
    animationFrameId = requestAnimationFrame(animate);
    controls.update();
    updateCable();
    renderer.render(scene, camera);
  }

  function onResize() {
    if (!canvasRef.value) return;
    const w = canvasRef.value.clientWidth;
    const h = canvasRef.value.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  onMounted(() => {
    init();
    window.addEventListener("resize", onResize);
  });

  onUnmounted(() => {
    window.removeEventListener("resize", onResize);
    cancelAnimationFrame(animationFrameId);
    if (renderer) renderer.dispose();
  });

  function getCamera() {
    return camera;
  }
  function getControls() {
    return controls;
  }
  function getCraneGroup() {
    return craneGroup;
  }
  function getTrolleyGroup() {
    return trolleyGroup;
  }
  function getCraneSpreader() {
    return craneSpreader;
  }

  return {
    isInitialized,
    getCamera,
    getControls,
    getCraneGroup,
    getTrolleyGroup,
    getCraneSpreader,
    getWorldPosition,
    getContainerMesh,
    highlightContainer,
    flashContainer,
    raycast,
    getScreenPosition,
    updateHeatmapMode,
    removeContainerMesh,
    moveContainerMesh,
    onResize,
  };
}
