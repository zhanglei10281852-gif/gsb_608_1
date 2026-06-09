import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import TWEEN from '@tweenjs/tween.js'
import type { Container, ContainerStatus } from '../types'
import { YARD_CONFIG, STATUS_COLORS } from '../types'

export interface HoverInfo {
  container: Container
  screenX: number
  screenY: number
}

export type ViewPreset = 'top' | 'side' | 'bird'

type ContainerMesh = THREE.Mesh & { userData: { container?: Container; originalColor?: number } }

export class YardScene {
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer
  private controls: OrbitControls
  private containerGroup: THREE.Group
  private heatmapGroup: THREE.Group
  private ground: THREE.Mesh | null = null
  private crane: THREE.Group | null = null
  private craneBeam: THREE.Group | null = null
  private craneTrolley: THREE.Group | null = null
  private spreader: THREE.Mesh | null = null
  private containerMeshes: Map<string, ContainerMesh> = new Map()
  private raycaster: THREE.Raycaster
  private mouse: THREE.Vector2
  private animationId: number = 0
  private isHeatmapMode: boolean = false
  private highlightedContainer: string | null = null
  private blinkingContainer: string | null = null
  private blinkState: boolean = false
  private blinkTimer: number = 0
  private isAnimating: boolean = false
  
  onHover: ((info: HoverInfo | null) => void) | null = null
  onClick: ((container: Container | null) => void) | null = null

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x1a1a2e)
    this.scene.fog = new THREE.Fog(0x1a1a2e, 50, 200)

    const width = container.clientWidth
    const height = container.clientHeight

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000)
    this.camera.position.set(40, 50, 60)

    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setSize(width, height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(this.renderer.domElement)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.05
    this.controls.minDistance = 10
    this.controls.maxDistance = 150
    this.controls.maxPolarAngle = Math.PI / 2.1

    this.containerGroup = new THREE.Group()
    this.heatmapGroup = new THREE.Group()
    this.heatmapGroup.visible = false
    this.scene.add(this.containerGroup)
    this.scene.add(this.heatmapGroup)

    this.raycaster = new THREE.Raycaster()
    this.mouse = new THREE.Vector2()

    this.setupLights()
    this.createGround()
    this.createRailTracks()
    this.createCrane()
    this.setupEventListeners(container)
    this.animate()
  }

  private setupLights(): void {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    this.scene.add(ambientLight)

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
    directionalLight.position.set(50, 80, 30)
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 2048
    directionalLight.shadow.mapSize.height = 2048
    directionalLight.shadow.camera.near = 0.5
    directionalLight.shadow.camera.far = 200
    directionalLight.shadow.camera.left = -80
    directionalLight.shadow.camera.right = 80
    directionalLight.shadow.camera.top = 80
    directionalLight.shadow.camera.bottom = -80
    this.scene.add(directionalLight)

    const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x362222, 0.3)
    this.scene.add(hemisphereLight)
  }

  private createGround(): void {
    const yardWidth = YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP)
    const yardDepth = YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)

    const groundGeometry = new THREE.PlaneGeometry(yardWidth + 40, yardDepth + 40)
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a5568,
      roughness: 0.9,
      metalness: 0.1
    })
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial)
    this.ground.rotation.x = -Math.PI / 2
    this.ground.receiveShadow = true
    this.ground.position.y = -0.1
    this.scene.add(this.ground)

    const yardGeometry = new THREE.PlaneGeometry(yardWidth, yardDepth)
    const yardMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d3748,
      roughness: 0.8,
      metalness: 0.2
    })
    const yardGround = new THREE.Mesh(yardGeometry, yardMaterial)
    yardGround.rotation.x = -Math.PI / 2
    yardGround.receiveShadow = true
    yardGround.position.y = 0
    this.scene.add(yardGround)

    const gridHelper = new THREE.GridHelper(
      Math.max(yardWidth, yardDepth) + 20,
      40,
      0x4a5568,
      0x374151
    )
    gridHelper.position.y = 0.01
    this.scene.add(gridHelper)
  }

  private createRailTracks(): void {
    const yardDepth = YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)
    const yardWidth = YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP)
    const craneSpan = yardWidth + 50
    const trackX = craneSpan / 2

    const trackPositions = [-trackX, trackX]

    trackPositions.forEach(x => {
      const railGeometry = new THREE.BoxGeometry(1.2, 0.5, yardDepth + 30)
      const railMaterial = new THREE.MeshStandardMaterial({
        color: 0x6b7280,
        metalness: 0.8,
        roughness: 0.3
      })
      const rail = new THREE.Mesh(railGeometry, railMaterial)
      rail.position.set(x, 0.25, 0)
      rail.castShadow = true
      rail.receiveShadow = true
      this.scene.add(rail)
    })
  }

  private createCrane(): void {
    const yardDepth = YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)
    const yardWidth = YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP)
    const beamWidth = yardWidth + 50
    const legOffset = beamWidth / 2
    const legLength = yardDepth + 30

    this.crane = new THREE.Group()
    this.crane.name = 'crane'

    const leftLeg = this.createLeg(legLength)
    leftLeg.position.set(-legOffset, 0, 0)
    this.crane.add(leftLeg)

    const rightLeg = this.createLeg(legLength)
    rightLeg.position.set(legOffset, 0, 0)
    this.crane.add(rightLeg)

    this.craneBeam = new THREE.Group()
    this.craneBeam.name = 'craneBeam'
    this.craneBeam.position.z = -yardDepth / 2

    const beamGeometry = new THREE.BoxGeometry(beamWidth, 2, 2.5)
    const beamMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6b35,
      metalness: 0.6,
      roughness: 0.4
    })
    const beam = new THREE.Mesh(beamGeometry, beamMaterial)
    beam.position.y = 25
    beam.castShadow = true
    this.craneBeam.add(beam)

    const trolleyGeometry = new THREE.BoxGeometry(8, 1.2, 3)
    const trolleyMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c42,
      metalness: 0.6,
      roughness: 0.4
    })
    this.craneTrolley = new THREE.Group()
    this.craneTrolley.name = 'craneTrolley'
    const trolley = new THREE.Mesh(trolleyGeometry, trolleyMaterial)
    trolley.position.y = 23.5
    trolley.castShadow = true
    this.craneTrolley.add(trolley)
    this.craneBeam.add(this.craneTrolley)

    const spreaderGeometry = new THREE.BoxGeometry(7, 0.5, 3)
    const spreaderMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.7,
      roughness: 0.3
    })
    this.spreader = new THREE.Mesh(spreaderGeometry, spreaderMaterial)
    this.spreader.position.set(0, 20, 0)
    this.spreader.name = 'spreader'
    this.spreader.castShadow = true
    this.craneTrolley.add(this.spreader)

    const ropeGeometry = new THREE.CylinderGeometry(0.08, 0.08, 3.5, 8)
    const ropeMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 })
    
    const ropePositions = [
      [-3, 21.75, 1.2], [3, 21.75, 1.2],
      [-3, 21.75, -1.2], [3, 21.75, -1.2]
    ]
    
    ropePositions.forEach((pos, index) => {
      const rope = new THREE.Mesh(ropeGeometry, ropeMaterial)
      rope.position.set(pos[0], pos[1], pos[2])
      rope.name = `rope-${index}`
      this.craneTrolley!.add(rope)
    })

    this.crane.add(this.craneBeam)

    this.scene.add(this.crane)
  }

  private createLeg(length: number): THREE.Group {
    const legGroup = new THREE.Group()

    const legGeometry = new THREE.BoxGeometry(2, 25, 2)
    const legMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6b35,
      metalness: 0.6,
      roughness: 0.4
    })

    const frontLeg = new THREE.Mesh(legGeometry, legMaterial)
    frontLeg.position.set(0, 12.5, length / 2 - 2)
    frontLeg.castShadow = true
    legGroup.add(frontLeg)

    const backLeg = new THREE.Mesh(legGeometry, legMaterial)
    backLeg.position.set(0, 12.5, -length / 2 + 2)
    backLeg.castShadow = true
    legGroup.add(backLeg)

    const topBeamGeometry = new THREE.BoxGeometry(3, 1.2, length)
    const topBeam = new THREE.Mesh(topBeamGeometry, legMaterial)
    topBeam.position.set(0, 25, 0)
    topBeam.castShadow = true
    legGroup.add(topBeam)

    const bottomBeamGeometry = new THREE.BoxGeometry(3, 1, length)
    const bottomBeamMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a5568,
      metalness: 0.7,
      roughness: 0.3
    })
    const bottomBeam = new THREE.Mesh(bottomBeamGeometry, bottomBeamMaterial)
    bottomBeam.position.set(0, 0.5, 0)
    bottomBeam.castShadow = true
    bottomBeam.receiveShadow = true
    legGroup.add(bottomBeam)

    return legGroup
  }

  private setupEventListeners(container: HTMLElement): void {
    const onMouseMove = (event: MouseEvent) => {
      if (this.isAnimating) return
      
      const rect = container.getBoundingClientRect()
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      this.handleHover(event.clientX, event.clientY)
    }

    const onClick = (event: MouseEvent) => {
      if (this.isAnimating) return
      
      const rect = container.getBoundingClientRect()
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      this.handleClick()
    }

    const onResize = () => {
      const width = container.clientWidth
      const height = container.clientHeight
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(width, height)
    }

    container.addEventListener('mousemove', onMouseMove)
    container.addEventListener('click', onClick)
    window.addEventListener('resize', onResize)
  }

  private findContainerMesh(obj: THREE.Object3D): ContainerMesh | null {
    let current: THREE.Object3D | null = obj
    while (current) {
      if ((current as ContainerMesh).userData?.container) {
        return current as ContainerMesh
      }
      current = current.parent
    }
    return null
  }

  private handleHover(clientX: number, clientY: number): void {
    if (this.isHeatmapMode) {
      if (this.onHover) this.onHover(null)
      return
    }

    this.raycaster.setFromCamera(this.mouse, this.camera)
    const intersects = this.raycaster.intersectObjects(this.containerGroup.children, true)

    if (intersects.length > 0) {
      const containerMesh = this.findContainerMesh(intersects[0].object)
      if (containerMesh && containerMesh.userData.container) {
        if (this.highlightedContainer !== containerMesh.userData.container.id) {
          this.clearHighlight()
          this.highlightContainer(containerMesh.userData.container.id)
        }
        if (this.onHover) {
          this.onHover({
            container: containerMesh.userData.container,
            screenX: clientX,
            screenY: clientY
          })
        }
      }
    } else {
      this.clearHighlight()
      if (this.onHover) this.onHover(null)
    }
  }

  private handleClick(): void {
    if (this.isHeatmapMode) return

    this.raycaster.setFromCamera(this.mouse, this.camera)
    const intersects = this.raycaster.intersectObjects(this.containerGroup.children, true)

    if (intersects.length > 0) {
      const containerMesh = this.findContainerMesh(intersects[0].object)
      if (containerMesh && containerMesh.userData.container && this.onClick) {
        this.onClick(containerMesh.userData.container)
      }
    } else if (this.onClick) {
      this.onClick(null)
    }
  }

  private highlightContainer(containerId: string): void {
    const mesh = this.containerMeshes.get(containerId)
    if (mesh) {
      const material = mesh.material as THREE.MeshStandardMaterial
      material.emissive = new THREE.Color(0x00ffff)
      material.emissiveIntensity = 0.5
      this.highlightedContainer = containerId
    }
  }

  private clearHighlight(): void {
    if (this.highlightedContainer && this.highlightedContainer !== this.blinkingContainer) {
      const mesh = this.containerMeshes.get(this.highlightedContainer)
      if (mesh) {
        const material = mesh.material as THREE.MeshStandardMaterial
        material.emissive = new THREE.Color(0x000000)
        material.emissiveIntensity = 0
      }
    }
    this.highlightedContainer = null
  }

  private getContainerPosition(column: number, row: number, tier: number): THREE.Vector3 {
    const yardWidth = YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP)
    const yardDepth = YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)

    const x = column * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP) - yardWidth / 2 + YARD_CONFIG.CONTAINER_WIDTH / 2
    const z = row * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP) - yardDepth / 2 + YARD_CONFIG.CONTAINER_DEPTH / 2
    const y = tier * (YARD_CONFIG.CONTAINER_HEIGHT + YARD_CONFIG.GAP) + YARD_CONFIG.CONTAINER_HEIGHT / 2

    return new THREE.Vector3(x, y, z)
  }

  loadContainers(containers: Container[]): void {
    this.containerGroup.clear()
    this.heatmapGroup.clear()
    this.containerMeshes.clear()

    containers.forEach(container => {
      const position = this.getContainerPosition(
        container.position.column,
        container.position.row,
        container.position.tier
      )

      const geometry = new THREE.BoxGeometry(
        YARD_CONFIG.CONTAINER_WIDTH,
        YARD_CONFIG.CONTAINER_HEIGHT,
        YARD_CONFIG.CONTAINER_DEPTH
      )

      const color = STATUS_COLORS[container.status as ContainerStatus]
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.7,
        metalness: 0.3
      })

      const mesh = new THREE.Mesh(geometry, material) as ContainerMesh
      mesh.position.copy(position)
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.userData = { container, originalColor: color }

      const edges = new THREE.EdgesGeometry(geometry)
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0x1a1a2e, linewidth: 1 })
      const wireframe = new THREE.LineSegments(edges, lineMaterial)
      mesh.add(wireframe)

      this.containerGroup.add(mesh)
      this.containerMeshes.set(container.id, mesh)
    })

    this.createHeatmap(containers)
  }

  private createHeatmap(containers: Container[]): void {
    const heights: number[][] = Array(YARD_CONFIG.COLUMNS)
      .fill(null)
      .map(() => Array(YARD_CONFIG.ROWS).fill(0))

    containers.forEach(container => {
      const { column, row, tier } = container.position
      heights[column][row] = Math.max(heights[column][row], tier + 1)
    })

    const yardWidth = YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP)
    const yardDepth = YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)

    for (let col = 0; col < YARD_CONFIG.COLUMNS; col++) {
      for (let row = 0; row < YARD_CONFIG.ROWS; row++) {
        const height = heights[col][row]
        const heightRatio = height / YARD_CONFIG.TIERS

        const color = new THREE.Color()
        color.setHSL(0 - heightRatio * 0.33, 0.9, 0.5 + heightRatio * 0.2)

        const geometry = new THREE.BoxGeometry(
          YARD_CONFIG.CONTAINER_WIDTH,
          0.2,
          YARD_CONFIG.CONTAINER_DEPTH
        )
        const material = new THREE.MeshStandardMaterial({
          color,
          transparent: true,
          opacity: 0.8
        })

        const mesh = new THREE.Mesh(geometry, material)
        const pos = this.getContainerPosition(col, row, 0)
        mesh.position.set(pos.x, 0.1, pos.z)
        this.heatmapGroup.add(mesh)
      }
    }
  }

  setHeatmapMode(enabled: boolean): void {
    this.isHeatmapMode = enabled
    this.containerGroup.visible = !enabled
    this.heatmapGroup.visible = enabled

    if (enabled) {
      this.setViewPreset('top')
      this.controls.enableRotate = false
    } else {
      this.controls.enableRotate = true
    }
  }

  setViewPreset(preset: ViewPreset): void {
    const yardWidth = YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP)
    const yardDepth = YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)
    const maxDim = Math.max(yardWidth, yardDepth)

    let targetPosition: THREE.Vector3
    let targetLookAt = new THREE.Vector3(0, 0, 0)

    switch (preset) {
      case 'top':
        targetPosition = new THREE.Vector3(0, maxDim * 0.8, 0.01)
        break
      case 'side':
        targetPosition = new THREE.Vector3(maxDim * 0.6, maxDim * 0.3, 0)
        break
      case 'bird':
      default:
        targetPosition = new THREE.Vector3(maxDim * 0.5, maxDim * 0.5, maxDim * 0.6)
        break
    }

    this.animateCamera(targetPosition, targetLookAt, 1000)
  }

  private animateCamera(targetPosition: THREE.Vector3, targetLookAt: THREE.Vector3, duration: number): void {
    const startPosition = this.camera.position.clone()
    const startLookAt = this.controls.target.clone()

    new TWEEN.Tween({ t: 0 })
      .to({ t: 1 }, duration)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(({ t }) => {
        this.camera.position.lerpVectors(startPosition, targetPosition, t)
        const newLookAt = new THREE.Vector3().lerpVectors(startLookAt, targetLookAt, t)
        this.controls.target.copy(newLookAt)
        this.controls.update()
      })
      .start()
  }

  flyToContainer(containerId: string): void {
    const mesh = this.containerMeshes.get(containerId)
    if (!mesh) return

    this.startBlinking(containerId)

    const containerPos = mesh.position.clone()
    const offset = new THREE.Vector3(15, 12, 15)
    const targetPosition = containerPos.clone().add(offset)

    this.animateCamera(targetPosition, containerPos, 1500)

    setTimeout(() => {
      this.stopBlinking()
    }, 3000)
  }

  private startBlinking(containerId: string): void {
    this.blinkingContainer = containerId
    this.blinkState = false
    this.blinkTimer = 0
  }

  private stopBlinking(): void {
    if (this.blinkingContainer) {
      const mesh = this.containerMeshes.get(this.blinkingContainer)
      if (mesh) {
        const material = mesh.material as THREE.MeshStandardMaterial
        material.emissive = new THREE.Color(0x000000)
        material.emissiveIntensity = 0
      }
    }
    this.blinkingContainer = null
  }

  private updateBlinking(delta: number): void {
    if (!this.blinkingContainer) return

    this.blinkTimer += delta
    if (this.blinkTimer >= 0.3) {
      this.blinkTimer = 0
      this.blinkState = !this.blinkState

      const mesh = this.containerMeshes.get(this.blinkingContainer)
      if (mesh) {
        const material = mesh.material as THREE.MeshStandardMaterial
        if (this.blinkState) {
          material.emissive = new THREE.Color(0x00ffff)
          material.emissiveIntensity = 0.8
        } else {
          material.emissive = new THREE.Color(0x000000)
          material.emissiveIntensity = 0
        }
      }
    }
  }

  async performPickupAnimation(targetContainer: Container, containersAbove: Container[]): Promise<number> {
    if (!this.crane || !this.craneBeam || !this.craneTrolley || !this.spreader) {
      return containersAbove.length
    }

    this.isAnimating = true

    const targetPos = this.getContainerPosition(
      targetContainer.position.column,
      targetContainer.position.row,
      targetContainer.position.tier
    )

    const exitPos = new THREE.Vector3(
      -YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP) / 2 - 15,
      0,
      0
    )

    let rehandleCount = 0

    for (const aboveContainer of containersAbove) {
      rehandleCount++
      const aboveMesh = this.containerMeshes.get(aboveContainer.id)
      if (!aboveMesh) continue

      const abovePos = this.getContainerPosition(
        aboveContainer.position.column,
        aboveContainer.position.row,
        aboveContainer.position.tier
      )

      const tempPos = this.findTemporaryPosition(aboveContainer)
      
      await this.moveCraneTo(abovePos.x, abovePos.z)
      await this.lowerSpreader(abovePos.y + YARD_CONFIG.CONTAINER_HEIGHT / 2 + 0.5)
      await this.attachContainer(aboveMesh)
      await this.raiseSpreader(20)
      await this.moveCraneTo(tempPos.x, tempPos.z)
      await this.lowerSpreader(tempPos.y + YARD_CONFIG.CONTAINER_HEIGHT / 2 + 0.5)
      await this.detachContainer(aboveMesh, tempPos)
      
      aboveContainer.position.column = Math.floor(
        (tempPos.x + YARD_CONFIG.COLUMNS * (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP) / 2) / 
        (YARD_CONFIG.CONTAINER_WIDTH + YARD_CONFIG.GAP)
      )
      aboveContainer.position.row = Math.floor(
        (tempPos.z + YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP) / 2) / 
        (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)
      )
      aboveContainer.position.tier = Math.floor(
        (tempPos.y - YARD_CONFIG.CONTAINER_HEIGHT / 2) / 
        (YARD_CONFIG.CONTAINER_HEIGHT + YARD_CONFIG.GAP)
      )
    }

    const targetMesh = this.containerMeshes.get(targetContainer.id)
    if (targetMesh) {
      await this.moveCraneTo(targetPos.x, targetPos.z)
      await this.lowerSpreader(targetPos.y + YARD_CONFIG.CONTAINER_HEIGHT / 2 + 0.5)
      await this.attachContainer(targetMesh)
      await this.raiseSpreader(20)
      await this.moveCraneTo(exitPos.x, exitPos.z)
      await this.lowerSpreader(3)
      
      targetMesh.visible = false
      this.containerMeshes.delete(targetContainer.id)
    }

    await this.resetCranePosition()

    this.isAnimating = false

    return rehandleCount
  }

  private findTemporaryPosition(sourceContainer: Container): THREE.Vector3 {
    for (let col = 0; col < YARD_CONFIG.COLUMNS; col++) {
      for (let row = 0; row < YARD_CONFIG.ROWS; row++) {
        if (col === sourceContainer.position.column && row === sourceContainer.position.row) continue
        
        let maxTier = -1
        this.containerMeshes.forEach((mesh) => {
          const c = mesh.userData.container
          if (c && c.position.column === col && c.position.row === row) {
            maxTier = Math.max(maxTier, c.position.tier)
          }
        })
        
        if (maxTier < YARD_CONFIG.TIERS - 1) {
          return this.getContainerPosition(col, row, maxTier + 1)
        }
      }
    }
    return this.getContainerPosition(0, 0, 0)
  }

  private moveCraneTo(x: number, z: number): Promise<void> {
    return new Promise(resolve => {
      if (!this.craneBeam || !this.craneTrolley) {
        resolve()
        return
      }

      const startBeamZ = this.craneBeam.position.z
      const startTrolleyX = this.craneTrolley.position.x

      const distance = Math.sqrt((x - startTrolleyX) ** 2 + (z - startBeamZ) ** 2)
      const duration = Math.max(500, distance * 25)

      new TWEEN.Tween({ beamZ: startBeamZ, trolleyX: startTrolleyX })
        .to({ beamZ: z, trolleyX: x }, duration)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(({ beamZ, trolleyX }) => {
          if (this.craneBeam) {
            this.craneBeam.position.z = beamZ
          }
          if (this.craneTrolley) {
            this.craneTrolley.position.x = trolleyX
          }
        })
        .onComplete(() => resolve())
        .start()
    })
  }

  private lowerSpreader(targetY: number): Promise<void> {
    return new Promise(resolve => {
      if (!this.spreader || !this.craneTrolley) {
        resolve()
        return
      }

      const startY = this.spreader.position.y
      const distance = Math.abs(targetY - startY)
      const duration = Math.max(300, distance * 80)

      new TWEEN.Tween({ y: startY })
        .to({ y: targetY }, duration)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(({ y }) => {
          if (this.spreader) {
            this.spreader.position.y = y
            this.updateRopes(y)
          }
        })
        .onComplete(() => resolve())
        .start()
    })
  }

  private raiseSpreader(targetY: number): Promise<void> {
    return this.lowerSpreader(targetY)
  }

  private updateRopes(spreaderY: number): void {
    if (!this.craneTrolley) return

    const ropes = this.craneTrolley.children.filter(c => c.name.startsWith('rope-'))
    ropes.forEach(rope => {
      const ropeLength = 23.5 - spreaderY - 0.6
      rope.scale.y = ropeLength / 3.5
      rope.position.y = spreaderY + ropeLength / 2 + 0.25
    })
  }

  private attachContainer(mesh: ContainerMesh): Promise<void> {
    return new Promise(resolve => {
      if (!this.spreader) {
        resolve()
        return
      }

      mesh.parent?.remove(mesh)
      this.spreader.add(mesh)
      mesh.position.set(0, -YARD_CONFIG.CONTAINER_HEIGHT / 2 - 0.25, 0)

      setTimeout(resolve, 200)
    })
  }

  private detachContainer(mesh: ContainerMesh, targetPosition: THREE.Vector3): Promise<void> {
    return new Promise(resolve => {
      if (!this.spreader) {
        resolve()
        return
      }

      this.spreader.remove(mesh)
      this.containerGroup.add(mesh)
      mesh.position.copy(targetPosition)

      setTimeout(resolve, 200)
    })
  }

  private resetCranePosition(): Promise<void> {
    return new Promise(resolve => {
      if (!this.craneBeam || !this.craneTrolley || !this.spreader) {
        resolve()
        return
      }

      const yardDepth = YARD_CONFIG.ROWS * (YARD_CONFIG.CONTAINER_DEPTH + YARD_CONFIG.GAP)

      const startBeamZ = this.craneBeam.position.z
      const startTrolleyX = this.craneTrolley.position.x
      const startSpreaderY = this.spreader.position.y

      const targetBeamZ = -yardDepth / 2
      const targetTrolleyX = 0
      const targetSpreaderY = 20

      new TWEEN.Tween({ beamZ: startBeamZ, trolleyX: startTrolleyX, spreaderY: startSpreaderY })
        .to({ beamZ: targetBeamZ, trolleyX: targetTrolleyX, spreaderY: targetSpreaderY }, 1500)
        .easing(TWEEN.Easing.Quadratic.InOut)
        .onUpdate(({ beamZ, trolleyX, spreaderY }) => {
          if (this.craneBeam) {
            this.craneBeam.position.z = beamZ
          }
          if (this.craneTrolley) {
            this.craneTrolley.position.x = trolleyX
          }
          if (this.spreader) {
            this.spreader.position.y = spreaderY
            this.updateRopes(spreaderY)
          }
        })
        .onComplete(() => resolve())
        .start()
    })
  }

  private animate(): void {
    this.animationId = requestAnimationFrame(() => this.animate())

    const delta = 1 / 60

    TWEEN.update()
    this.controls.update()
    this.updateBlinking(delta)

    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    cancelAnimationFrame(this.animationId)
    this.renderer.dispose()
  }

  getContainerMesh(containerId: string): ContainerMesh | undefined {
    return this.containerMeshes.get(containerId)
  }

  getIsAnimating(): boolean {
    return this.isAnimating
  }
}
