import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function studio() {
  const texture = paint(1024, 512, (ctx) => {
    const light = ctx.createLinearGradient(0, 0, 0, 512)
    const stops = ['#e9e3d9', '#9699a5', '#262333', '#151313', '#433a36', '#120e09']
    stops.forEach((c, i) => light.addColorStop(i / 5, c))
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 1024, 512)
    ctx.fillStyle = '#fff'
    for (const x of [12, 196, 467, 671, 940]) {
      ctx.fillRect(x, 62, 52, 183)
      ctx.fillRect(x + 56, 62, 4, 183)
    }
    ctx.fillStyle = '#ff7d3a'
    ctx.fillRect(788, 115, 62, 206)
    ctx.fillStyle = '#eceae0'
    ctx.fillRect(288, 190, 101, 54)
  })
  texture.mapping = T.EquirectangularReflectionMapping
  return texture
}

function lacquer(cd: boolean) {
  return paint(1536, 1536, (c) => {
    c.translate(768, 768)
    const sheen = c.createConicGradient(0.35, 0, 0)
    const hues = cd
      ? [
          '#aba8a7',
          '#e0e1ff',
          '#7fcdc1',
          '#fff4ae',
          '#f3b2be',
          '#ada8ca',
          '#e6dcd8',
          '#969da4',
          '#efede8',
          '#afcafa',
          '#b7f6d7',
          '#ffe9ac',
          '#f7a9ac',
          '#a6aad6',
          '#d8e2ec',
          '#aba8a7',
        ]
      : [
          '#060608',
          '#15141a',
          '#60606a',
          '#16161a',
          '#09090b',
          '#16141c',
          '#09090b',
          '#17171b',
          '#747784',
          '#17171a',
          '#09090b',
          '#1f1f22',
          '#09090b',
          '#383639',
          '#17161b',
          '#060608',
        ]
    hues.forEach((color, i) => sheen.addColorStop(i / (hues.length - 1), color))
    c.fillStyle = sheen
    c.fillRect(-768, -768, 1536, 1536)
    function groove(r: number, w: number, color: string) {
      c.lineWidth = w
      c.strokeStyle = color
      c.beginPath()
      c.arc(0, 0, r, 0, 2 * Math.PI)
      c.stroke()
    }
    for (let i = 278; i < 752; i += 3.2) {
      groove(i, 1.65, cd ? '#302d4320' : '#0000008a')
      groove(i + 1.7, 0.55, cd ? '#ffffff40' : '#ffffff24')
    }
    if (!cd)
      for (const r of [282, 373, 452, 562, 643, 750]) {
        groove(r, 7, '#04040597')
        groove(r + 4, 1, '#ffffff35')
      }
    groove(764, 4, '#ffffff45')
    groove(261, 5, '#09090b')
  })
}

export function createDeck(canvas: HTMLCanvasElement, control: HTMLDivElement, cd: boolean) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  if (!gl) return
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const world = new T.Scene()
  const camera = new T.OrthographicCamera(-6.2, 6.2, 4.34, -4.34, 0.1, 70)
  const env = studio()
  world.environment = env
  world.environmentIntensity = 1.1
  const key = new T.DirectionalLight(0xfff5df, 2.25)
  key.position.set(-5, 19, -5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 })
  key.shadow.normalBias = 0.012
  key.shadow.bias = -0.00015
  const rim = new T.DirectionalLight(0xffad75, 1.4)
  rim.position.set(5, 3, -3)
  const fill = new T.DirectionalLight(0xc9dbff, 0.7)
  fill.position.set(-2, 3, 7)
  world.add(key, rim, fill, new T.AmbientLight(0xfff6ee, 0.34))
  const steel = (color: number, roughness = 0.35, metalness = 0.82) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const chrome = steel(0xe6e6ec, 0.15, 0.94)
  const nickel = steel(0xadacac, 0.27)
  const shadow = steel(0x242426, 0.32, 0.55)
  const rubber = steel(0x101012, 0.68, 0.12)
  const bright = steel(0xd1ccc2, 0.42, 0.57)
  const orange = steel(0xff571e, 0.35, 0.15)
  const indicator = new T.MeshBasicMaterial({ color: 0xff662a })
  const root = new T.Group()
  world.add(root)
  function mesh(
    p: T.Object3D,
    geometry: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    m.receiveShadow = true
    m.castShadow = true
    p.add(m)
    return m
  }
  function box(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.05,
  ) {
    return mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z)
  }
  function cylinder(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    return mesh(p, new T.CylinderGeometry(r, r, h, r > 2 ? 160 : 48), m, x, y, z)
  }
  function plane(p: T.Object3D, m: T.Material, x: number, y: number, z: number, w: number, h: number) {
    const flat = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z)
    flat.rotation.x = -Math.PI / 2
    flat.castShadow = false
    return flat
  }
  const shade = paint(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 15, 128, 128, 128)
    g.addColorStop(0, '#000d')
    g.addColorStop(0.72, '#0009')
    g.addColorStop(1, '#0000')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  const ao = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
  const contact = (x: number, z: number, r: number, y = 0.004) => plane(root, ao, x, y, z, r, r)
  const face = (map: T.Texture) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const cx = -1.03
  for (const x of [-4.16, 4.16])
    for (const z of [-2.91, 2.91]) {
      cylinder(root, rubber, x, -0.94, z, 0.48, 0.38)
      cylinder(root, nickel, x, -0.92, z, 0.49, 0.085)
      cylinder(root, shadow, x, -0.82, z, 0.5, 0.1)
    }
  box(root, shadow, 0, -0.63, 0, 9.86, 0.46, 7.26, 0.15)
  box(root, rubber, 0, -0.46, 0, 9.96, 0.18, 7.36, 0.07)
  box(root, bright, 0, -0.217, 0, 10, 0.434, 7.4, 0.13)
  box(root, nickel, 0, -0.403, 0, 9.97, 0.045, 7.37, 0.02)
  const brand = paint(512, 136, (c) => {
    c.fillStyle = '#191919'
    c.font = '900 91px Arial'
    c.fillText('SIDE B', 8, 90)
    c.fillStyle = '#ff5416'
    c.fillRect(12, 103, 78, 13)
    c.fillStyle = '#131313'
    c.font = 'bold 26px Arial'
    c.fillText(cd ? 'CD–02' : 'TT–01', 355, 90)
  })
  plane(root, face(brand), -4.11, 0.007, -3.24, 1.28, 0.34)
  const lettering = paint(512, 90, (c) => {
    c.fillStyle = '#ddd'
    c.font = 'bold 39px Arial'
    c.fillText(cd ? 'O P T I C A L' : 'D I R E C T   D R I V E', 3, 55)
  })
  const tag = plane(root, face(lettering), -3.47, -0.65, 3.636, 1.9, 0.33)
  tag.rotation.x = 0
  const radius = cd ? 2.99 : 3.32
  contact(cx, 0, 7.83)
  for (const [r, y, h, m] of [
    [3.54, 0.054, 0.104, shadow],
    [3.49, 0.135, 0.096, chrome],
    [3.485, 0.24, 0.122, nickel],
    [3.49, 0.312, 0.025, chrome],
    [3.45, 0.352, 0.065, shadow],
    [3.43, 0.402, 0.04, rubber],
  ] as const)
    cylinder(root, m, cx, y, 0, r, h)
  const disc = new T.Group()
  disc.position.set(cx, 0.434, 0)
  root.add(disc)
  cylinder(disc, cd ? chrome : rubber, 0, 0.015, 0, radius, 0.055)
  const surface = new T.MeshStandardMaterial({
    map: lacquer(cd),
    roughness: cd ? 0.28 : 0.28,
    metalness: cd ? 0.48 : 0.4,
    envMapIntensity: cd ? 0.9 : 0.25,
  })
  const top = mesh(disc, new T.CircleGeometry(radius, 160), surface, 0, 0.045, 0)
  top.rotation.x = -Math.PI / 2
  const labelRadius = cd ? 1.32 : 1.08
  cylinder(disc, rubber, 0, 0.052, 0, labelRadius + 0.012, 0.013)
  control.style.setProperty('--label-size', (labelRadius / radius) * 100 + '%')
  let dirty = true
  if (cd) cylinder(disc, shadow, 0, 0.078, 0, 0.44, 0.056)
  cylinder(disc, chrome, 0, 0.09, 0, cd ? 0.34 : 0.114, 0.055)
  cylinder(disc, cd ? rubber : nickel, 0, 0.165, 0, cd ? 0.255 : 0.076, 0.17)
  function knob(x: number, z: number, r: number) {
    contact(x, z, r * 2.95)
    cylinder(root, rubber, x, 0.045, z, r + 0.05, 0.086)
    cylinder(root, chrome, x, 0.13, z, r, 0.145)
    cylinder(root, shadow, x, 0.207, z, r * 0.96, 0.028)
    cylinder(root, nickel, x, 0.23, z, r * 0.84, 0.03)
    box(root, rubber, x, 0.251, z - r * 0.54, 0.038, 0.017, r * 0.42, 0.003)
  }
  knob(-4.27, 2.91, 0.355)
  cylinder(root, shadow, -3.69, 0.024, 3.16, 0.105, 0.035)
  cylinder(root, indicator, -3.69, 0.056, 3.16, 0.068, 0.035)
  const arm = new T.Group()
  root.add(arm)
  if (!cd) {
    const px = 3.52,
      pz = -2.04
    contact(px, pz, 2.27)
    for (const [r, y, h, m] of [
      [0.87, 0.085, 0.17, nickel],
      [0.8, 0.195, 0.09, rubber],
      [0.72, 0.325, 0.21, chrome],
      [0.63, 0.479, 0.117, shadow],
      [0.46, 0.603, 0.13, nickel],
    ] as const)
      cylinder(root, m, px, y, pz, r, h)
    arm.position.set(px, 0.91, pz)
    cylinder(arm, shadow, 0, -0.08, 0, 0.355, 0.6)
    cylinder(arm, chrome, 0, 0.238, 0, 0.32, 0.055)
    cylinder(arm, shadow, 0, 0.28, 0, 0.23, 0.06)
    cylinder(arm, nickel, 0, 0.32, 0, 0.116, 0.03)
    for (const [r, z, len, m] of [
      [0.119, -0.6, 0.98, chrome],
      [0.294, -0.743, 0.186, shadow],
      [0.325, -1.02, 0.41, nickel],
      [0.328, -1.16, 0.045, chrome],
      [0.273, -1.267, 0.085, rubber],
    ] as const) {
      cylinder(arm, m, 0, 0, z, r, len).rotation.x = Math.PI / 2
    }
    const curve = new T.CatmullRomCurve3(
      [
        [0, 0, 0.08],
        [0, 0, 2.31],
        [0.09, 0, 3.02],
        [0.16, 0, 3.43],
        [-0.04, 0, 3.95],
        [-0.37, 0, 4.47],
      ].map((v) => new T.Vector3(...v)),
    )
    mesh(arm, new T.TubeGeometry(curve, 68, 0.086, 20, false), chrome, 0, 0, 0)
    const head = new T.Group()
    head.position.set(-0.41, 0, 4.53)
    head.rotation.y = -0.59
    arm.add(head)
    cylinder(head, shadow, 0, 0, -0.1, 0.133, 0.34).rotation.x = Math.PI / 2
    box(head, shadow, 0, 0, 0.345, 0.38, 0.208, 0.774, 0.042)
    box(head, orange, 0, -0.168, 0.528, 0.322, 0.166, 0.307, 0.03)
    box(head, chrome, 0.24, 0.038, 0.355, 0.23, 0.049, 0.066, 0.015)
    for (const x of [-0.094, 0.094]) cylinder(head, chrome, x, 0.12, 0.35, 0.04, 0.025)
    cylinder(head, shadow, 0, -0.334, 0.56, 0.016, 0.17)
    cylinder(root, shadow, 3.56, 0.36, 0.35, 0.138, 0.7)
    box(root, nickel, 3.56, 0.74, 0.35, 0.47, 0.13, 0.19)
    box(root, shadow, 4.39, 0.034, 1.38, 0.13, 0.068, 2.75)
    box(root, shadow, 4.39, 0.15, 1.73, 0.44, 0.22, 0.238)
    box(root, bright, 4.39, 0.267, 1.73, 0.345, 0.019, 0.035)
    for (let i = 0; i < 11; i++)
      box(root, shadow, 4.09, 0.006, 0.17 + i * 0.245, i % 5 === 0 ? 0.208 : 0.11, 0.01, 0.023)
  } else {
    box(root, shadow, 3.56, 0.06, -0.36, 1.36, 0.13, 4.77, 0.062)
    box(root, rubber, 3.56, 0.125, -0.36, 1.07, 0.065, 4.43, 0.03)
    for (const x of [3.14, 3.98])
      cylinder(root, chrome, x, 0.24, -0.36, 0.065, 4.2).rotation.x = Math.PI / 2
    arm.position.set(3.56, 0.3, -1)
    box(arm, nickel, 0, 0, 0, 1.03, 0.24, 1.04)
    cylinder(arm, shadow, 0, 0.15, 0, 0.344, 0.075)
    cylinder(arm, chrome, 0, 0.2, 0, 0.22, 0.053)
    cylinder(arm, indicator, 0, 0.246, 0, 0.146, 0.049)
  }
  knob(3.25, 2.93, 0.39)
  box(root, shadow, 4.27, 0.032, 3.02, 0.55, 0.081, 0.36)
  box(root, orange, 4.27, 0.097, 3.02, 0.47, 0.093, 0.283)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let view = 0,
    position = 0,
    played = -1,
    first = 0,
    last = 0,
    settled = false
  function resize() {
    const scale = Math.min(2, devicePixelRatio, 1600 / Math.max(1, canvas.clientWidth))
    renderer.setSize(
      Math.max(1, Math.round(canvas.clientWidth * scale)),
      Math.max(1, Math.round(canvas.clientHeight * scale)),
      false,
    )
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  function draw(timestamp: number, playing: boolean, progress: number, overhead: boolean) {
    const elapsed = first ? (timestamp - first) / 1000 : 0
    const dt = Math.min(0.35, (timestamp - last) / 1000)
    last = timestamp
    if (!first) first = timestamp
    const target = Number(overhead)
    const engaged = playing ? 1 : 0
    const dropping = reduced ? 0 : Math.pow(1 - Math.min(1, elapsed / 0.53), 3)
    const changed =
      dirty ||
      !settled ||
      target !== view ||
      position !== engaged ||
      (playing && Math.abs(played - progress) > 0.012)
    if (!changed) return
    dirty = false
    settled = dropping === 0
    view = reduced ? target : view + (target - view) * Math.min(1, dt * 12)
    if (Math.abs(target - view) < 0.002) view = target
    const move = elapsed > 0.26 || reduced ? engaged : 0
    position = reduced ? move : position + (move - position) * Math.min(1, dt * 7)
    if (Math.abs(move - position) < 0.002) position = move
    played = progress
    const pitch = T.MathUtils.degToRad(39 + view * 51)
    const yaw = T.MathUtils.degToRad(-16 * (1 - view))
    const center = new T.Vector3(0, -0.175, 0)
    camera.position
      .set(Math.sin(yaw) * 18, Math.tan(pitch) * 18, Math.cos(yaw) * 18)
      .normalize()
      .multiplyScalar(23)
      .add(center)
    camera.lookAt(center)
    camera.zoom = 1 + view * 0.084
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const pt = new T.Vector3(cx, 0.5 + dropping * 1.4, 0).project(camera)
    Object.assign(control.style, {
      left: (pt.x + 1) * 50 + '%',
      top: (1 - pt.y) * 50 + '%',
      width: ((radius * camera.zoom) / 6.2) * 100 + '%',
      height: ((radius * camera.zoom * Math.sin(pitch)) / 4.34) * 100 + '%',
    })
    control.style.setProperty('--tilt', Math.sin(pitch).toString())
    control.style.setProperty('--yaw', yaw + 'rad')
    disc.position.y = 0.434 + dropping * 1.4
    indicator.color.set(playing ? 0xff5214 : 0x6b2810)
    if (cd) arm.position.z = 1.06 - position * (0.48 + progress * 2.56)
    else {
      arm.rotation.y = 0.05 - position * (0.431 + 0.324 * progress)
      arm.position.y = 0.914 + 0.18 * Math.sin(position * Math.PI)
    }
    renderer.render(world, camera)
  }
  return {
    draw,
    dispose() {
      observer.disconnect()
      world.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose()
          m.material.map?.dispose()
          m.material.dispose()
        }
      })
      key.shadow.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}
