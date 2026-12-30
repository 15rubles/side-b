import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { positionControls, normalView, type View, type Settings } from './hardware'
import type { Finish } from './Player'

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

function walnut(honey = false) {
  return paint(1536, 512, (c) => {
    let seed = 71
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    c.fillStyle = honey ? '#975320' : '#8b4825'
    c.fillRect(0, 0, 1536, 512)
    for (let i = 0; i < 4400; i++) {
      const y = random() * 590 - 40
      const start = i < 800 ? -2 : random() * 1720 - 175
      const end = i < 800 ? 1540 : start + random() * 263
      c.lineWidth = i < 240 ? 3 + random() * 8 : 0.45 + random() * 1.8
      c.strokeStyle = random() > 0.5 ? '#ffc375' : '#240b03'
      c.globalAlpha = random() * (honey ? (i < 240 ? 0.08 : 0.19) : 0.23)
      c.beginPath()
      for (let x = start; x <= end; x += 9) {
        const wave = 7 * Math.sin(x * 0.004 + y * 0.037) + 2 * Math.sin(x * 0.013 + y * 0.058)
        const burl = 26 * Math.exp(-(((x - 475) / 337) ** 2 + ((y - 180) / 95) ** 2))
        c.lineTo(x, y + wave + burl + random() * 0.85)
      }
      c.stroke()
    }
  })
}

function meters() {
  return paint(768, 174, (c) => {
    c.fillStyle = '#15130e'
    c.fillRect(0, 0, 768, 174)
    for (const x of [199, 569]) {
      const light = c.createRadialGradient(x, 130, 30, x, 130, 205)
      light.addColorStop(0, '#ffdf99')
      light.addColorStop(0.78, '#eaa958')
      light.addColorStop(1, '#965127')
      c.fillStyle = light
      c.fillRect(x - 172, 17, 344, 140)
      c.save()
      c.beginPath()
      c.rect(x - 172, 17, 344, 140)
      c.clip()
      c.translate(x, 234)
      for (let i = 0; i <= 32; i++) {
        c.save()
        c.rotate((i - 16) * 0.048)
        c.fillStyle = i > 23 ? '#b03318' : '#241c14'
        c.fillRect(-1.7, -197, 3.4, i % 4 ? 10 : 21)
        c.restore()
      }
      c.fillStyle = '#332718'
      c.font = 'bold 21px serif'
      c.fillText('VU', -15, -110)
      c.rotate(x < 300 ? -0.34 : 0.17)
      c.fillRect(-2, -204, 4, 207)
      c.restore()
    }
  })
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

function listeningRoom() {
  const map = paint(1024, 512, (c) => {
    const wall = c.createLinearGradient(0, 0, 0, 512)
    for (const [y, color] of [
      [0, '#0d140d'],
      [0.24, '#0e1a14'],
      [0.43, '#202412'],
      [0.51, '#040806'],
      [0.68, '#1b1109'],
      [1, '#060803'],
    ] as const)
      wall.addColorStop(y, color)
    c.fillStyle = wall
    c.fillRect(0, 0, 1024, 512)
    for (const [x, y, w, h, color] of [
      [72, 97, 86, 116, '#203b36'],
      [147, 110, 5, 98, '#ffd684'],
      [179, 117, 2, 75, '#fffad8'],
      [327, 65, 49, 158, '#263a3b'],
      [383, 84, 13, 158, '#9ce2fe'],
      [402, 85, 3, 142, '#ffe6cc'],
      [565, 149, 6, 107, '#fff0b2'],
      [578, 172, 37, 68, '#946431'],
      [663, 108, 13, 99, '#9fc2d0'],
      [691, 87, 28, 177, '#ffe3bc'],
      [724, 145, 3, 88, '#ffdf90'],
      [851, 240, 162, 7, '#ff9817'],
      [862, 250, 150, 12, '#ff6617'],
      [67, 300, 15, 130, '#ffbd66'],
      [133, 294, 6, 123, '#fff3be'],
      [215, 311, 24, 123, '#ffc759'],
      [352, 315, 26, 106, '#71aacf'],
      [391, 291, 8, 134, '#feffff'],
      [443, 366, 16, 80, '#9dadad'],
      [695, 291, 12, 128, '#ffd68d'],
      [712, 291, 5, 128, '#fff7e2'],
      [787, 308, 22, 96, '#fff1bf'],
      [865, 265, 8, 190, '#84bdcf'],
      [920, 293, 10, 122, '#ebeacb'],
    ] as const) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}

function varnish(map: T.Texture, vinyl = false) {
  const material = new T.MeshPhysicalMaterial({
    map,
    roughness: vinyl ? 0.22 : 0.35,
    metalness: vinyl ? 0.38 : 0,
    clearcoat: 1,
    clearcoatRoughness: vinyl ? 0.075 : 0.12,
    bumpMap: vinyl ? null : map,
    bumpScale: 0.0035,
    color: vinyl ? 0x1c3e25 : 0xffedcf,
  })
  material.customProgramCacheKey = () => (vinyl ? 'shellac' : 'varnish')
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 roomPosition;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      roomPosition=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      'varying vec3 roomPosition;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 reflected=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      vec2 ceiling=roomPosition.xz+reflected.xz*(5.8-roomPosition.y)/max(.1,reflected.y);
      vec2 panes=abs(ceiling-vec2(-6.1,-3.2));
      float windowLight=(1.-smoothstep(1.2,1.85,panes.x))*(1.-smoothstep(1.96,2.28,panes.y));
      windowLight*=.55+.45*smoothstep(.04,.22,abs(panes.x-.5));
      float amber=exp(-9.*abs(ceiling.x+6.86))*smoothstep(-4.4,-3.3,ceiling.y)*(1.-smoothstep(-1.9,-1.1,ceiling.y));
      float gleam=exp(-10.*length(ceiling-vec2(-2.,-5.56)));
      float shine=smoothstep(.1,.6,reflected.y);
      outgoingLight+=shine*(vec3(.003,.007,.008)*windowLight+vec3(.21,.047,.003)*amber+vec3(.22,.14,.022)*gleam);
      ${
        vinyl
          ? `
        vec2 radial=roomPosition.xz-vec2(-1.03,0.);
        float ray=dot(normalize(radial),normalize(reflected.xz+vec2(.0001)));
        outgoingLight*=vec3(.39,.52,.33);
        float groove=sin(104.*length(radial))*(1.-smoothstep(.012,.04,fwidth(length(radial))));
        outgoingLight+=vec3(.009,.012,.004)*pow(abs(ray),51.)*(.81+.19*groove);
        outgoingLight+=shine*vec3(.002,.004,.004)*windowLight;
      `
          : `
        float spill=exp(-1.25*abs(roomPosition.z-4.06)-.066*pow(abs(roomPosition.x+1.75),2.)-3.6*abs(roomPosition.y-.23));
        float rail=smoothstep(3.94,4.01,roomPosition.z)*smoothstep(.14,.27,roomPosition.y);
        outgoingLight+=spill*diffuseColor.rgb*vec3(3.2,2.25,.76);
        outgoingLight+=spill*rail*vec3(2.3,.92,.087);
        float streak=exp(-14.*abs(ceiling.y+2.08))*(1.-smoothstep(1.35,2.15,abs(ceiling.x-.67)));
        outgoingLight+=shine*vec3(.35,.233,.087)*streak;
        outgoingLight*=mix(vec3(.48,.33,.19),vec3(1.),smoothstep(-.3,.01,roomPosition.y));
      `
      }
      #include <opaque_fragment>
    `,
      )
  }
  return material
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
  const room = listeningRoom()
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
  const brass = steel(0xdca563, 0.3, 0.78)
  const markings = steel(0x242426, 0.48, 0.33)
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
  const cabinet = new T.Group()
  const standard = new T.Group()
  root.add(cabinet, standard)
  const classic = new T.Group()
  const modern = new T.Group()
  root.add(classic, modern)
  box(modern, shadow, 0, -0.63, 0, 9.86, 0.46, 7.26, 0.15)
  box(root, rubber, 0, -0.46, 0, 9.96, 0.18, 7.36, 0.07)
  const plate = bright.clone()
  box(standard, plate, 0, -0.217, 0, 10, 0.434, 7.4, 0.08)
  box(modern, nickel, 0, -0.403, 0, 9.97, 0.045, 7.37, 0.02)
  const veneer = walnut()
  const wood = new T.MeshStandardMaterial({
    map: veneer,
    bumpMap: veneer,
    bumpScale: 0.012,
    roughness: 0.46,
    metalness: 0.02,
  })
  box(classic, wood, 0, -0.627, 0, 10.61, 1.12, 8.02, 0.08)
  box(classic, brass, 0, -0.061, 0, 10.08, 0.046, 7.48, 0.02)
  box(classic, rubber, 0, -1.214, 0, 10.37, 0.09, 7.78, 0.044)
  box(classic, brass, 0, -1.145, 0, 10.6, 0.037, 8.025, 0.014)
  box(classic, brass, -3.67, -0.61, 4.014, 2.04, 0.49, 0.049, 0.02)
  box(classic, shadow, -3.67, -0.61, 4.046, 1.97, 0.423, 0.023, 0.008)
  const badge = paint(512, 112, (c) => {
    c.fillStyle = '#f3c989'
    c.font = 'bold italic 76px Georgia'
    c.fillText('Side B', 21, 80)
    c.font = 'bold 29px Arial'
    c.fillText(cd ? 'CD  120' : 'STEREO  76', 286, 72)
  })
  plane(classic, face(badge), -3.67, -0.61, 4.062, 1.9, 0.4).rotation.x = 0
  box(classic, brass, 0.42, -0.6, 4.02, 2.96, 0.717, 0.074, 0.032)
  plane(classic, face(meters()), 0.42, -0.6, 4.061, 2.89, 0.654).rotation.x = 0
  const eq: T.Group[] = []
  for (const x of [2.65, 3.39, 4.24]) {
    const radius = x === 4.24 ? 0.316 : 0.22
    cylinder(classic, shadow, x, -0.615, 4.033, radius + 0.044, 0.087).rotation.x = Math.PI / 2
    cylinder(classic, brass, x, -0.615, 4.14, radius, 0.203).rotation.x = Math.PI / 2
    cylinder(classic, nickel, x, -0.615, 4.245, radius * 0.88, 0.024).rotation.x = Math.PI / 2
    const dial = new T.Group()
    classic.add(dial)
    dial.position.set(x, -0.615, 4.264)
    box(dial, rubber, 0, radius * 0.57, 0, 0.044, radius * 0.64, 0.018, 0.004)
    eq.push(dial)
  }
  for (const x of [-4.77, 4.77])
    for (const z of [-3.47, 3.47]) {
      cylinder(classic, brass, x, 0.008, z, 0.068, 0.023)
      box(classic, shadow, x, 0.023, z, 0.1, 0.009, 0.016, 0.002).rotation.y = x * 0.15
    }
  const oak = varnish(walnut(true))
  const ebony = steel(0x11120d, 0.26, 0.44)
  const lacquered = steel(0x222827, 0.19, 0.56)
  const honey = new T.PointLight(0xffad36, 70, 7.7, 2)
  honey.position.set(-2.18, 1.29, 4.54)
  cabinet.add(honey)
  const backlight = new T.PointLight(0xffac43, 27, 6.8, 2)
  backlight.position.set(2.6, 2.8, 3.53)
  cabinet.add(backlight)
  const signal = new T.MeshBasicMaterial({ color: 0xb5ff67 })
  const weave = paint(768, 160, (c) => {
    c.fillStyle = '#262626'
    c.fillRect(0, 0, 768, 160)
    for (let y = 0; y < 160; y += 4)
      for (let x = 0; x < 768; x += 4) {
        c.fillStyle = (x + y) % 8 ? '#534d3d' : '#101614'
        c.fillRect(x, y, 3, 3)
      }
  })
  const fabric = new T.MeshStandardMaterial({ map: weave, roughness: 1 })
  box(cabinet, oak, 0, -0.78, 0, 12.25, 1.44, 8.49, 0.095)
  box(cabinet, ebony, 0, -1.516, 0, 12.1, 0.1, 8.36)
  box(cabinet, oak, 0, 0.14, -4.06, 12.2, 0.46, 0.31, 0.055)
  for (const x of [-5.98, 5.98]) box(cabinet, oak, x, 0.128, 0, 0.279, 0.43, 8.28, 0.04)
  box(cabinet, oak, 0, 0.095, 4.104, 12.2, 0.348, 0.28, 0.044)
  const glow = new T.MeshBasicMaterial({
    map: shade,
    color: 0xff8b1d,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.31,
  })
  plane(cabinet, glow, -1.55, 0.28, 4.1, 10.4, 1.02)
  box(cabinet, ebony, -0.12, -0.025, 0, 9.66, 0.1, 7.6, 0.05)
  box(cabinet, oak, -0.12, 0.008, 0, 9.56, 0.066, 7.5, 0.032)
  box(cabinet, ebony, 5.36, -0.032, 0, 1.27, 0.11, 7.57, 0.04)
  box(cabinet, ebony, -5.34, -0.012, 0, 0.79, 0.12, 7.43)
  for (const x of [-5.72, -4.96]) box(cabinet, oak, x, 0.134, 0, 0.103, 0.37, 7.5, 0.024)
  for (const z of [-3.72, 3.72]) box(cabinet, oak, -5.34, 0.134, z, 0.86, 0.37, 0.103, 0.024)
  for (const x of [-4.86, 4.86]) box(cabinet, rubber, x, 0.36, -4.04, 1.03, 0.23, 0.36)
  for (const x of [-3.02, 3.02]) {
    box(cabinet, ebony, x, -0.745, 4.256, 5.31, 1.06, 0.054)
    plane(cabinet, fabric, x, -0.745, 4.29, 5.16, 0.942).rotation.x = 0
  }
  box(cabinet, brass, 6.128, -0.735, 0, 0.015, 0.046, 8.22, 0.007)
  box(cabinet, brass, -6.128, -0.735, 0, 0.015, 0.046, 8.22, 0.007)
  const names = paint(256, 1536, (c) => {
    c.fillStyle = '#e4cbaa'
    c.textAlign = 'center'
    c.font = 'bold 22px Arial'
    for (const [label, z] of [
      ['BASS', -1.58],
      ['TREBLE', -0.58],
      ['BALANCE', 0.42],
      ['POWER', 1.43],
    ] as const)
      c.fillText(label, 128, (z + 4.2) * 200)
    c.font = 'bold 23px Arial'
    c.fillText('VOL', 128, 44)
    c.fillText('S  I  D  E    B', 128, 1498)
  })
  plane(cabinet, face(names), 5.36, 0.032, 0, 1.24, 7.52)
  const cap = paint(384, 384, (c) => {
    const g = c.createConicGradient(-1.1, 192, 192)
    const colors = [
      '#090808',
      '#31302c',
      '#0c0e0c',
      '#a3763a',
      '#151818',
      '#070808',
      '#383733',
      '#111',
      '#ab9367',
      '#101010',
      '#090808',
    ]
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    c.fillStyle = g
    c.fillRect(0, 0, 384, 384)
  })
  const dials = [-2.92, 2.78].map((z) => {
    cylinder(cabinet, rubber, 5.36, 0.14, z, 0.481, 0.22)
    cylinder(cabinet, chrome, 5.36, 0.32, z, 0.461, 0.19)
    const dial = new T.Group()
    dial.position.set(5.36, 0.427, z)
    cabinet.add(dial)
    mesh(dial, new T.CircleGeometry(0.432, 64), face(cap), 0, 0, 0).rotation.x = -Math.PI / 2
    box(dial, bright, 0, 0.012, -0.32, 0.026, 0.02, 0.143, 0.009)
    return dial
  })
  const switches = [-1.58, -0.58, 0.42, 1.43].map((z) => {
    cylinder(cabinet, shadow, 5.36, 0.075, z, 0.195, 0.106)
    cylinder(cabinet, chrome, 5.36, 0.14, z, 0.138, 0.078)
    const lever = new T.Group()
    cabinet.add(lever)
    lever.position.set(5.36, 0.17, z)
    cylinder(lever, chrome, 0, 0.153, 0, 0.05, 0.35)
    cylinder(lever, brass, 0, 0.315, 0, 0.069, 0.216)
    return lever
  })
  for (const x of [4.86, 5.86])
    for (const z of [-3.65, 3.65]) {
      cylinder(cabinet, nickel, x, 0.044, z, 0.058, 0.034)
      box(cabinet, rubber, x, 0.067, z, 0.081, 0.01, 0.014, 0.003)
    }
  cylinder(cabinet, signal, 5.36, 0.044, -2.23, 0.057, 0.028)
  const halo = new T.MeshBasicMaterial({
    map: shade,
    color: 0x7dff31,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.48,
  })
  plane(cabinet, halo, 5.36, 0.068, -2.23, 0.38, 0.38)
  const brand = paint(512, 136, (c) => {
    c.fillStyle = 'white'
    c.font = '900 91px Arial'
    c.fillText('SIDE B', 8, 90)
    c.fillStyle = 'white'
    c.fillRect(12, 103, 78, 13)
    c.fillStyle = 'white'
    c.font = 'bold 26px Arial'
    c.fillText(cd ? 'CD–02' : 'TT–01', 355, 90)
  })
  const ink = face(brand)
  plane(standard, ink, -4.01, 0.007, -3.17, 1.28, 0.34)
  const lettering = paint(512, 90, (c) => {
    c.fillStyle = '#ddd'
    c.font = 'bold 39px Arial'
    c.fillText(cd ? 'O P T I C A L' : 'D I R E C T   D R I V E', 3, 55)
  })
  const tag = plane(modern, face(lettering), -3.47, -0.65, 3.636, 1.9, 0.33)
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
    roughness: 0.28,
    metalness: cd ? 0.48 : 0.4,
    envMapIntensity: cd ? 0.9 : 0.25,
  })
  const top = mesh(disc, new T.CircleGeometry(radius, 160), surface, 0, 0.045, 0)
  const pressing = cd ? surface : varnish(surface.map!, true)
  top.rotation.x = -Math.PI / 2
  const labelRadius = cd ? 1.32 : 1.08
  cylinder(disc, rubber, 0, 0.052, 0, labelRadius + 0.012, 0.013)

  let dirty = true
  if (cd) cylinder(disc, shadow, 0, 0.078, 0, 0.44, 0.056)
  cylinder(disc, chrome, 0, 0.09, 0, cd ? 0.34 : 0.114, 0.055)
  cylinder(disc, cd ? rubber : nickel, 0, 0.165, 0, cd ? 0.255 : 0.076, 0.17)
  function knob(x: number, z: number, r: number) {
    plane(standard, ao, x, 0.004, z, r * 2.95, r * 2.95)
    cylinder(standard, rubber, x, 0.045, z, r + 0.05, 0.086)
    cylinder(standard, chrome, x, 0.13, z, r, 0.145)
    cylinder(standard, shadow, x, 0.207, z, r * 0.96, 0.028)
    cylinder(standard, nickel, x, 0.23, z, r * 0.84, 0.03)
    const dial = new T.Group()
    standard.add(dial)
    dial.position.set(x, 0.251, z)
    box(dial, rubber, 0, 0, -r * 0.48, 0.049, 0.017, r * 0.56, 0.003)
    return dial
  }
  const speedKnob = knob(-4.27, 2.91, 0.355)
  cylinder(standard, shadow, -3.69, 0.024, 3.16, 0.105, 0.035)
  cylinder(standard, indicator, -3.69, 0.056, 3.16, 0.068, 0.035)
  let cue: T.Mesh | undefined
  let pipe: T.Mesh | undefined, straight: T.Mesh | undefined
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
    pipe = mesh(arm, new T.TubeGeometry(curve, 68, 0.086, 20, false), chrome, 0, 0, 0)
    const wand = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(-0.28, 0, 3.96),
      new T.Vector3(-0.37, 0, 4.47),
    ])
    straight = mesh(arm, new T.TubeGeometry(wand, 32, 0.108, 20, false), lacquered, 0, 0, 0)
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
    cue = box(root, nickel, 3.56, 0.74, 0.35, 0.47, 0.13, 0.19)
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
  box(root, rubber, 4.39, 0.034, 1.38, 0.13, 0.068, 2.75)
  const slider = new T.Group()
  root.add(slider)
  box(slider, shadow, 4.39, 0.15, 0, 0.44, 0.22, 0.238)
  box(slider, bright, 4.39, 0.267, 0, 0.345, 0.019, 0.035)
  const ticks = new T.Group()
  root.add(ticks)
  for (let i = 0; i < 11; i++)
    box(ticks, markings, 4.09, 0.006, 0.17 + i * 0.245, i % 5 === 0 ? 0.208 : 0.11, 0.01, 0.023)
  const volumeKnob = knob(3.25, 2.93, 0.39)
  box(standard, shadow, 4.27, 0.032, 3.02, 0.55, 0.081, 0.36)
  const button = box(modern, orange, 4.27, 0.097, 3.02, 0.47, 0.093, 0.283)
  const rocker = box(classic, brass, 4.27, 0.114, 3.02, 0.46, 0.163, 0.262, 0.032)
  let previousFinish: Finish | undefined
  function changeFinish(finish: Finish) {
    classic.visible = finish === 'Walnut'
    cabinet.visible = finish === 'Console'
    modern.visible = !classic.visible && !cabinet.visible
    standard.visible = !cabinet.visible
    if (pipe) pipe.visible = standard.visible
    if (straight) straight.visible = cabinet.visible
    const warm = cabinet.visible
    ticks.position.y = warm ? 0.041 : 0
    key.intensity = warm ? 0.94 : 2.25
    key.color.set(warm ? 0xffcc82 : 0xfff5df)
    if (warm) key.position.set(-4, 10, 6)
    else key.position.set(-5, 19, -5)
    rim.intensity = warm ? 1 : 1.4
    rim.color.set(warm ? 0x72c5e0 : 0xffad75)
    fill.intensity = warm ? 0.22 : 0.7
    world.environment = warm ? room : env
    world.environmentIntensity = warm ? 1.28 : 1.1
    top.material = warm ? pressing : surface
    const silver = finish === 'Silver'
    plate.color.set(silver ? 0xd1ccc2 : classic.visible ? 0x393633 : 0x262c35)
    plate.roughness = silver ? 0.42 : 0.54
    ink.color.set(silver ? 0x181819 : classic.visible ? 0xe4be85 : 0xe6ebef)
    markings.color.set(silver ? 0x242426 : 0xdbd7c5)
    nickel.color.set(classic.visible ? 0xebbc77 : warm ? 0x909f9e : 0xadacac)
    nickel.roughness = warm ? 0.18 : 0.27
    chrome.envMapIntensity = warm ? 2.35 : 1
    chrome.color.set(classic.visible ? 0xffe3ba : warm ? 0xf7eee2 : 0xe6e6ec)
    chrome.roughness = warm ? 0.085 : 0.15
    previousFinish = finish
    dirty = true
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const view = { ...normalView }
  let previousSettings: Settings | undefined
  let position = 0,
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
  function draw(
    timestamp: number,
    playing: boolean,
    progress: number,
    target: View,
    finish: Finish,
    settings: Settings,
  ) {
    if (finish !== previousFinish) changeFinish(finish)
    const elapsed = first ? (timestamp - first) / 1000 : 0
    const dt = Math.min(0.35, (timestamp - last) / 1000)
    last = timestamp
    if (!first) {
      first = timestamp
      Object.assign(view, target)
    }

    const engaged = playing ? 1 : 0
    const dropping = reduced ? 0 : Math.pow(1 - Math.min(1, elapsed / 0.53), 3)
    const changed =
      dirty ||
      !settled ||
      view.tilt !== target.tilt ||
      view.yaw !== target.yaw ||
      settings !== previousSettings ||
      position !== engaged ||
      (playing && Math.abs(played - progress) > 0.012)
    if (!changed) return
    dirty = false
    settled = dropping === 0
    const move = elapsed > 0.26 || reduced ? engaged : 0
    position = reduced ? move : position + (move - position) * Math.min(1, dt * 7)
    if (Math.abs(move - position) < 0.002) position = move
    played = progress
    for (const k of ['yaw', 'tilt'] as const) {
      const diff = target[k] - view[k]
      view[k] += reduced || Math.abs(diff) < 0.08 ? diff : diff * Math.min(1, dt * 22)
    }
    previousSettings = settings
    const { pitch, yaw, zoom } = positionControls(
      control.parentElement!,
      view,
      finish,
      cd,
      position,
      progress,
      settings.pitch,
      dropping * 1.4,
    )
    const center = new T.Vector3(0, -0.175, 0)
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(23)
      .add(center)
    camera.lookAt(center)
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    dials[0].rotation.y = (0.5 - settings.volume) * 4.68
    dials[1].rotation.y = settings.speed ? -0.98 : 0.98
    switches[0].rotation.z = -settings.bass * 0.76
    switches[1].rotation.z = -settings.treble * 0.76
    switches[2].rotation.z = -settings.balance * 0.76
    switches[3].rotation.x = playing ? -0.54 : 0.54
    signal.color.set(playing ? 0xb5ff67 : 0x3a461f)
    halo.visible = playing
    speedKnob.rotation.y = settings.speed ? -0.91 : 0.91
    volumeKnob.rotation.y = (0.5 - settings.volume) * 4.68
    eq[0].rotation.z = -settings.bass * 2.34
    eq[1].rotation.z = -settings.treble * 2.34
    eq[2].rotation.z = -settings.balance * 2.34
    slider.position.z = 1.39 - settings.pitch * 1.22
    button.position.y = playing ? 0.061 : 0.115
    rocker.rotation.x = playing ? 0.31 : -0.31
    if (cue) cue.rotation.z = position * 0.39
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
      pressing.dispose()
      surface.dispose()
      room.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}
