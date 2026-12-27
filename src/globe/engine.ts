// WebGL2 globe. The mesh lives on the graphics chip; spinning only changes one small matrix.
import { placeAt, toSphere, type Mesh } from './mesh'

export type Place = { id: string | null; name: string; capital?: string; group?: string; flag?: string; center?: [number, number]; dot?: boolean; wide?: number; water?: boolean }
export type Lean = 'up' | 'pole' | 'down'
export type RGB = [number, number, number]
export type Theme = { page: RGB; surface: RGB; ocean: RGB; border: RGB; tick: RGB; accent: RGB; shadow: number }
export type Frame = { x: number; y: number; r: number } // where the resting globe sits, in CSS px

const V = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform mat3 uRot; uniform vec2 uRes; uniform vec2 uMid; uniform float uR; uniform sampler2D uState;
vec4 clip(vec2 px){ return vec4((uMid+px)/uRes*2.-1.,0.,1.); }
`
const SRC = {
  // The dial and page around the globe, worked out per pixel.
  quad: [`in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`, `
uniform vec3 uPage,uSurface,uTick,uAccent; uniform float uShadow,uProgress,uDpr;
void main(){
  vec2 p=gl_FragCoord.xy-uMid; float d=length(p);
  float a=clamp(d-uR+.5,0.,1.); if(a<=0.) discard;
  float ring=uR*1.135;
  vec2 sp=p+vec2(0.,uR*.05); float s=(length(sp)-ring)/(uR*.16);
  vec3 c=mix(uPage,vec3(0.),uShadow*exp(-max(s,0.)*2.6));
  // Beyond the dial there is only page and shadow, so skip the fine work there.
  if(d>ring+.5){ o=vec4(c,a); return; }
  c=mix(uSurface,c,clamp(d-ring+.5,0.,1.));
  float n=96., t=fract(atan(p.x,p.y)/6.2831853+1.), k=(floor(t*n)+.5)/n, ang=k*6.2831853;
  vec2 dir=vec2(sin(ang),cos(ang)); float along=dot(p,dir), across=abs(dot(p,vec2(dir.y,-dir.x)));
  float w=uR*.0085, l=abs(along-uR*1.068)-uR*.024;
  float m=length(vec2(across,max(l,0.)))-w;
  c=mix(mix(uTick,uAccent,step(k,uProgress)),c,clamp(m+.5,0.,1.));
  o=vec4(c,a);
}`],
  land: [`in vec3 a; in float aId; uniform float uLift; uniform vec2 uShift; out vec3 vP; out float vZ; flat out int vId;
void main(){ vec3 p=uRot*a; vP=a; vZ=p.z; vId=int(aId+.5); gl_Position=clip(p.xy*uR*(1.+uLift)+uShift); }`, `
in vec3 vP; in float vZ; flat in int vId; uniform vec3 uTap; uniform float uReveal; uniform int uActive; uniform vec4 uFlat;
void main(){
  if(vZ<0.) discard;
  if(uFlat.a>0.){ o=uFlat; return; }
  vec3 c=texelFetch(uState,ivec2(vId,0),0).rgb;
  if(vId==uActive){ float d=distance(vP,uTap); c=mix(c,texelFetch(uState,ivec2(vId,1),0).rgb,clamp((uReveal-d)/max(fwidth(d),1e-5)+.5,0.,1.)); }
  o=vec4(c,1.);
}`],
  line: [`in vec2 q; in vec3 a,b; uniform float uW; out float vZ; out vec2 vC; flat out float vL;
void main(){ vec3 A=uRot*a,B=uRot*b; vec2 s=A.xy*uR,e=B.xy*uR,d=e-s; float L=length(d); d=L>1e-4?d/L:vec2(1.,0.);
  float h=uW*.5+1.; vec2 n=vec2(-d.y,d.x); float t=q.x<0.?-h:L+h;
  vC=vec2(t,q.y*h); vL=L; vZ=q.x<0.?A.z:B.z; gl_Position=A.z<0.&&B.z<0.?vec4(2.,2.,2.,1.):clip(s+d*t+n*q.y*h); }`, `
in float vZ; in vec2 vC; flat in float vL; uniform float uW; uniform vec3 uCol;
void main(){ if(vZ<0.) discard; float d=length(vec2(vC.x-clamp(vC.x,0.,vL),vC.y))-uW*.5; float a=clamp(.5-d,0.,1.)*smoothstep(0.,.12,vZ); if(a<=0.) discard; o=vec4(uCol,a); }`],
  dot: [`in vec2 q; in vec3 a; in vec2 b; uniform float uDpr; uniform int uActive; out vec2 vC; out float vA; flat out int vId; flat out float vR;
void main(){ vec3 p=uRot*a; float h=8.*uDpr; vId=int(b.x+.5); bool on=vId==uActive; vR=(on?5.5:2.9)*uDpr;
  vA=smoothstep(0.,.1,p.z)*(on?1.-smoothstep(40.*uDpr,60.*uDpr,b.y*uR):1.-smoothstep(7.*uDpr,14.*uDpr,b.y*uR)); vC=q*h; gl_Position=vA<=0.?vec4(2.,2.,2.,1.):clip(p.xy*uR+vC); }`, `
in vec2 vC; in float vA; flat in int vId; flat in float vR; uniform vec3 uCol; uniform float uDpr; uniform int uActive; uniform float uReveal;
void main(){ float d=length(vC); float a=clamp(vR+1.2*uDpr-d+.5,0.,1.)*vA; if(a<=0.) discard;
  vec3 c=texelFetch(uState,ivec2(vId,vId==uActive&&uReveal>0.?1:0),0).rgb; o=vec4(mix(c,uCol,clamp(d-vR+.5,0.,1.)),a); }`],
} as const

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const RAD = Math.PI / 180
const MAX_ZOOM = 14
/** Smaller than this on screen (CSS pixels) is hard to hit with a finger. */
const FINGER = 22
// Flick feel. MAX_SPIN is only a sanity limit: normal swipes must stay well under it, or they all feel the same.
const CARRY = 0.8, GLIDE_MS = 520, MAX_SPIN = 0.03 // radians per ms

type M3 = number[] // column-major, like WebGL
/** Lon/lat facing you; lat may run past 90 (over the pole). roll is 0 except while turning back upright. */
const facing = (lon: number, lat: number, roll: number): M3 => {
  const a = lon * RAD, b = lat * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b)
  const m = [ca, -sa * sb, sa * cb, 0, cb, sb, -sa, -ca * sb, ca * cb]
  if (!roll) return m
  const c = Math.cos(roll * RAD), s = Math.sin(roll * RAD), o: M3 = []
  for (let i = 0; i < 9; i += 3) o.push(c * m[i] - s * m[i + 1], s * m[i] + c * m[i + 1], m[i + 2])
  return o
}

export class Globe {
  mesh!: Mesh
  zoom = 1
  // Like a globe on a stand: sideways spins it on its own axis, up and down tips it toward you.
  // It never leans sideways, so there is nothing to straighten. Tipping can carry on over the poles.
  private lon = 18; private lat = 8; private roll = 0
  private m: M3 = facing(18, 8, 0)
  progress = 0
  onTap: (place: number) => void = () => {}
  /** Set while a tap counts as an answer. Called instead of onTap for a tap in a crowded spot; true zooms in there. */
  onCrowd: (() => boolean) | null = null
  /** 'down' when upside down, 'pole' when looking at a pole, else 'up'. Fires as it changes. */
  onLean: (l: Lean) => void = () => {}
  /** After every frame, for anything that has to follow the globe. */
  onDraw: (() => void) | null = null
  onMotionEnd: (frames: number[]) => void = () => {}

  private gl!: WebGL2RenderingContext
  private pr = {} as Record<keyof typeof SRC, Prog>
  private vao = {} as Record<keyof typeof SRC, WebGLVertexArrayObject>
  private tex!: WebGLTexture
  private ranges: [number, number][] = []
  private dots: { place: number; at: [number, number, number]; size: number }[] = []
  /** Every quiz place: its middle, and how big it is. */
  private spots: { place: number; at: [number, number, number]; size: number }[] = []
  private state: Uint8Array
  private dpr = 1; private w = 1; private h = 1
  private frame: Frame = { x: 0, y: 0, r: 100 }
  private frameTo: Frame | null = null
  private theme!: Theme
  private raf = 0; private last = 0; private dirty = true
  private active = -1; private reveal = 9; private tap: [number, number, number] = [0, 0, 1]
  private lifted = -1; private lift = 0; private liftV = 0; private falling = -1; private fall = 0
  private vel = [0, 0] // spin about the screen's x and y axes, radians per ms
  private lean: Lean = 'up'
  private fly: { t: number; dur: number; a: number[]; b: number[] } | null = null
  private wheelTo = 0
  private frames: number[] = []; private moving = false
  private cleanup: (() => void)[] = []
  private canvas: HTMLCanvasElement
  private places: Place[]

  constructor(canvas: HTMLCanvasElement, places: Place[]) {
    this.canvas = canvas; this.places = places
    this.state = new Uint8Array(places.length * 2 * 4).fill(255)
  }

  load(mesh: Mesh) {
    this.build(mesh)
    this.setup()
    this.listen()
    this.wake()
  }

  /** Show a different map on the same globe. */
  swap(places: Place[], mesh: Mesh) {
    this.places = places
    this.state = new Uint8Array(places.length * 2 * 4).fill(255)
    this.active = this.lifted = this.falling = -1; this.lift = this.fall = 0
    this.build(mesh)
    this.geometry()
  }

  private build(mesh: Mesh) {
    this.mesh = mesh
    const { index, ids, pos } = this.mesh
    this.ranges = this.places.map(() => [0, 0])
    const ext = this.places.map(() => [9, -9, 9, -9, 9, -9])
    for (let i = 0; i < index.length; i++) {
      const r = this.ranges[ids[index[i]]]
      if (!r[1]) r[0] = i
      r[1] = i - r[0] + 1
    }
    for (let i = 0; i < ids.length; i++) for (let k = 0; k < 3; k++) {
      const e = ext[ids[i]], v = pos[i * 3 + k]
      if (v < e[k * 2]) e[k * 2] = v
      if (v > e[k * 2 + 1]) e[k * 2 + 1] = v
    }
    this.spots = this.places.flatMap((p, place) => {
      if (!p.id || !p.center) return []
      const e = ext[place], span = this.ranges[place][1] ? Math.hypot(e[1] - e[0], e[3] - e[2], e[5] - e[4]) : 0
      // Go by area too, or scattered islands and long thin countries look bigger than they are to tap.
      return [{ place, at: toSphere(...p.center), size: Math.min(span, ((p.wide ?? 90) * Math.PI) / 180 * 1.5) }]
    })
    this.dots = this.spots.filter((s) => this.places[s.place].dot)
  }

  private setup() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('no-webgl')
    this.gl = gl
    // Hand every program over before asking how any of them went: asking makes the phone finish them one at a time.
    const kinds = Object.keys(SRC) as (keyof typeof SRC)[], parts: [string, WebGLShader][] = []
    for (const k of kinds) {
      const p = gl.createProgram()!
      const add = (type: number, src: string) => {
        const s = gl.createShader(type)!
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); parts.push([k, s])
      }
      add(gl.VERTEX_SHADER, V + SRC[k][0])
      add(gl.FRAGMENT_SHADER, V.replace(/vec4 clip.*\n/, '') + 'out vec4 o;' + SRC[k][1])
      gl.linkProgram(p)
      const cache = new Map<string, WebGLUniformLocation | null>()
      this.pr[k] = { p, u: (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)! } }
    }
    for (const k of kinds) if (!gl.getProgramParameter(this.pr[k].p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${k}: ${gl.getProgramInfoLog(this.pr[k].p)} ${parts.filter((x) => x[0] === k).map((x) => gl.getShaderInfoLog(x[1])).join(' ')}`)
    this.held = []
    this.geometry()
  }

  private held: WebGLBuffer[] = []
  private geometry() {
    const gl = this.gl
    // Free the previous map first.
    if (this.held.length) { this.held.forEach((b) => gl.deleteBuffer(b)); Object.values(this.vao).forEach((v) => gl.deleteVertexArray(v)); gl.deleteTexture(this.tex) }
    this.held = []
    const make = () => { const b = gl.createBuffer()!; this.held.push(b); return b }
    const attr = (k: keyof typeof SRC, name: string, data: Float32Array, size: number, div = 0, stride = 0, off = 0, buf?: WebGLBuffer) => {
      const b = buf ?? make()
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      if (!buf) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      const l = gl.getAttribLocation(this.pr[k].p, name)
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(l, div)
      return b
    }
    const vao = (k: keyof typeof SRC) => { this.vao[k] = gl.createVertexArray()!; gl.bindVertexArray(this.vao[k]) }
    const quad = Float32Array.of(-1, -1, 1, -1, -1, 1, 1, 1)
    vao('quad'); attr('quad', 'a', quad, 2)
    vao('land'); attr('land', 'a', this.mesh.pos, 3); attr('land', 'aId', this.mesh.ids, 1)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, make()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.mesh.index, gl.STATIC_DRAW)
    vao('line'); attr('line', 'q', quad, 2)
    const sb = attr('line', 'a', this.mesh.segs, 3, 1, 24, 0); attr('line', 'b', this.mesh.segs, 3, 1, 24, 12, sb)
    vao('dot'); attr('dot', 'q', quad, 2)
    attr('dot', 'a', Float32Array.from(this.dots.flatMap((d) => d.at)), 3, 1)
    attr('dot', 'b', Float32Array.from(this.dots.flatMap((d) => [d.place, d.size])), 2, 1)
    gl.bindVertexArray(null)
    this.tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.tex)
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST)
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    this.upload()
  }

  private upload() {
    if (!this.gl) return
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.tex)
    this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.places.length, 2, 0, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this.state)
  }

  setTheme(t: Theme) { this.theme = t; this.wake() }

  /** Recolour every place at once. */
  setColors(rgb: (place: number) => RGB) {
    for (let i = 0; i < this.places.length; i++) for (const row of [0, 1]) this.state.set(rgb(i), (row * this.places.length + i) * 4)
    this.active = -1
    this.upload(); this.wake()
  }

  /** Flood one country with colour, spreading out from where it was tapped. */
  paint(place: number, rgb: RGB, fromCentre = false) {
    if (fromCentre) this.tap = toSphere(...this.places[place].center!)
    const n = this.places.length
    if (this.active >= 0) this.state.copyWithin(this.active * 4, (n + this.active) * 4, (n + this.active) * 4 + 3)
    this.state.set(rgb, (n + place) * 4)
    this.active = place; this.reveal = matchMedia('(prefers-reduced-motion: reduce)').matches ? 9 : 0.001
    this.upload(); this.wake()
  }

  select(place: number) {
    if (place === this.lifted) return
    this.falling = this.lifted; this.fall = this.lift
    this.lifted = place; this.lift = 0; this.liftV = 0
    this.wake()
  }

  flyTo(place: number, zoom?: number) {
    this.tap = toSphere(...this.places[place].center!)
    this.turnTo(...this.places[place].center!, zoom ?? this.zoom)
  }

  /** Be there already, without flying. */
  jump(lon: number, lat: number, zoom: number) { this.fly = null; this.vel = [0, 0]; this.wheelTo = 0; this.set([lon, lat, zoom, 0]); this.wake() }

  look(lon: number, lat: number, zoom: number) { this.turnTo(lon, lat, zoom) }

  /** North at the top and the poles out of the way, still facing the same part of the world. */
  level(zoom = this.zoom) {
    const [lon, lat] = this.view()
    this.turnTo(lon, clamp(lat, -35, 35), zoom)
  }

  private turnTo(lon: number, lat: number, zoom: number) {
    this.vel = [0, 0]
    // Upside down is the same view as right way up, turned half a circle: describe it that way and unwind the turn.
    if (Math.cos(this.lat * RAD) < 0) {
      const [vx, vy] = this.view()
      this.lon = vx; this.lat = vy; this.roll += this.roll > 0 ? -180 : 180
    } else this.lat = this.view()[1]
    const dl = ((((lon - this.lon) % 360) + 540) % 360) - 180
    const a = [this.lon, this.lat, this.zoom, this.roll], b = [this.lon + dl, lat, zoom, 0]
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.set(b); this.wake(); return }
    this.fly = { t: 0, dur: 500 + Math.min(200, Math.hypot(dl, lat - this.lat, this.roll)) * 4, a, b }
    this.wake()
  }

  private set(v: number[]) { [this.lon, this.lat, this.zoom, this.roll] = v; this.m = facing(this.lon, this.lat, this.roll) }

  /** Lon/lat at the middle of the screen. */
  view(): [number, number] { return [Math.atan2(this.m[2], this.m[8]) / RAD, Math.asin(clamp(this.m[5], -1, 1)) / RAD] }

  /** Move or resize the resting globe. With glide, it travels there instead of jumping. */
  setFrame(f: Frame, glide: boolean) {
    if (glide && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.frameTo = f
    else { this.frame = f; this.frameTo = null }
    this.wake()
  }

  /** One slow lap, for showing off. */
  twirl() { this.level(1); const f = this.fly; if (f) { f.b[0] = f.a[0] - 360; f.dur = 5200 } }

  zoomTo(z: number) { this.wheelTo = z; this.wake() }

  resize(cssW: number, devW: number, devH: number) {
    this.w = devW; this.h = devH; this.dpr = devW / cssW
    if (this.canvas.width !== devW || this.canvas.height !== devH) { this.canvas.width = devW; this.canvas.height = devH }
    this.wake()
    if (this.gl) this.draw() // avoid a blank flash after a resize
  }

  private rot(): M3 { return this.m }

  private wake() { this.dirty = true; if (!this.raf && this.gl) { this.last = 0; this.raf = requestAnimationFrame(this.tick) } }

  private tick = (now: number) => {
    const dt = this.last ? Math.min(50, now - this.last) : 16
    if (this.moving && this.last) this.frames.push(now - this.last)
    this.last = now
    const busy = this.step(dt)
    if (busy || this.dirty) { this.dirty = false; this.draw() }
    const spinning = !!this.fly || !!this.vel[0] || !!this.vel[1] || this.touches.size > 0
    if (spinning && !this.moving) { this.moving = true; this.frames = [] }
    if (!spinning && this.moving) { this.moving = false; this.onMotionEnd(this.frames) }
    if (busy || spinning || this.dirty) this.raf = requestAnimationFrame(this.tick)
    else this.raf = 0
  }

  private step(dt: number): boolean {
    let busy = false
    // Only left over if a turn back upright was interrupted by a touch.
    if (this.roll && !this.fly) { this.roll *= Math.exp(-dt / 120); if (Math.abs(this.roll) < 0.2) this.roll = 0; this.spin(0, 0); busy = true }
    if (this.frameTo) {
      const a = this.frame, b = this.frameTo, k = 1 - Math.exp(-dt / 110)
      this.frame = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, r: a.r + (b.r - a.r) * k }
      if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) + Math.abs(b.r - a.r) < 0.3) { this.frame = b; this.frameTo = null }
      busy = true
    }
    if (this.fly) {
      const f = this.fly
      f.t = Math.min(1, f.t + dt / f.dur)
      const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2
      this.set(f.a.map((x, i) => x + (f.b[i] - x) * e))
      if (f.t === 1) this.fly = null
      busy = true
    } else if (!this.touches.size) {
      if (this.vel[0] || this.vel[1]) {
        this.spin(this.vel[0] * dt, this.vel[1] * dt)
        const k = Math.exp(-dt / GLIDE_MS)
        this.vel = [this.vel[0] * k, this.vel[1] * k]
        // Stop once it moves under a tenth of a pixel per frame.
        if (Math.hypot(...this.vel) * 16 * this.frame.r * this.zoom < 0.1) this.vel = [0, 0]
        busy = true
      }
      const target = clamp(this.wheelTo || this.zoom, 1, MAX_ZOOM)
      if (Math.abs(target - this.zoom) > 0.001) { this.zoom += (target - this.zoom) * (1 - Math.exp(-dt / 90)); busy = true } else { this.zoom = target; this.wheelTo = 0 }
    }
    if (this.active >= 0 && this.reveal < 3) { this.reveal += dt * (0.0006 + this.reveal * 0.006); busy = true }
    if (this.lifted >= 0 && (Math.abs(1 - this.lift) > 0.002 || Math.abs(this.liftV) > 0.0001)) {
      for (let i = 0; i < 4; i++) { this.liftV += ((1 - this.lift) * 0.00035 - this.liftV * 0.022) * (dt / 4); this.lift += this.liftV * (dt / 4) }
      busy = true
    }
    if (this.falling >= 0) { this.fall -= dt / 140; if (this.fall <= 0) this.falling = -1; busy = true }
    return busy
  }

  /** Tip by x and spin by y, in radians of finger travel. */
  private spin(x: number, y: number) {
    const c = Math.cos(this.lat * RAD)
    // Away from the equator the axis needs more spin to keep up with your finger. Upside down it runs the
    // other way. This curve does both and passes smoothly through zero at the pole itself.
    this.lon -= (y / RAD) * (c * 1.12) / (c * c + 0.12)
    this.lat += x / RAD
    if (Math.abs(this.lat) > 360) this.lat %= 360
    this.m = facing(this.lon, this.lat, this.roll)
  }

  draw() {
    const lean: Lean = this.m[4] < 0 ? 'down' : Math.abs(this.m[5]) > 0.95 ? 'pole' : 'up'
    if (lean !== this.lean) { this.lean = lean; this.onLean(lean) }
    const { gl, theme: t, dpr } = this
    if (!t || gl.isContextLost()) return
    const R = this.frame.r * this.zoom * dpr, mid = [this.frame.x * dpr, this.h - this.frame.y * dpr]
    const rot = this.rot()
    gl.viewport(0, 0, this.w, this.h)
    const use = (k: keyof typeof SRC) => {
      const { p, u } = this.pr[k]
      gl.useProgram(p); gl.bindVertexArray(this.vao[k])
      gl.uniformMatrix3fv(u('uRot'), false, rot); gl.uniform2f(u('uRes'), this.w, this.h); gl.uniform2f(u('uMid'), mid[0], mid[1])
      gl.uniform1f(u('uR'), R); gl.uniform1i(u('uState'), 0); gl.uniform1f(u('uDpr'), dpr)
      gl.uniform1i(u('uActive'), this.active); gl.uniform1f(u('uReveal'), this.reveal)
      return u
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex)
    gl.clearColor(t.ocean[0] / 255, t.ocean[1] / 255, t.ocean[2] / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT)
    let u = use('quad')
    for (const [n, c] of [['uPage', t.page], ['uSurface', t.surface], ['uTick', t.tick], ['uAccent', t.accent]] as const) gl.uniform3f(u(n), c[0] / 255, c[1] / 255, c[2] / 255)
    gl.uniform1f(u('uShadow'), t.shadow); gl.uniform1f(u('uProgress'), this.progress)

    const land = (range: [number, number], lift: number, shift: number, flat: [number, number, number, number]) => {
      const u = use('land')
      gl.uniform1f(u('uLift'), lift); gl.uniform2f(u('uShift'), 0, shift); gl.uniform4f(u('uFlat'), ...flat); gl.uniform3f(u('uTap'), ...this.tap)
      gl.drawElements(gl.TRIANGLES, range[1], gl.UNSIGNED_INT, range[0] * 4)
    }
    // Land on the far side faces away: leave it out before it costs anything.
    gl.enable(gl.CULL_FACE)
    land([0, this.mesh.index.length], 0, 0, [0, 0, 0, 0])
    gl.disable(gl.CULL_FACE)

    u = use('line')
    gl.uniform3f(u('uCol'), t.border[0] / 255, t.border[1] / 255, t.border[2] / 255)
    gl.uniform1f(u('uW'), dpr * Math.min(1.8, 0.7 + this.zoom * 0.2))
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.mesh.segs.length / 6)

    u = use('quad'); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    for (const [p, l] of [[this.falling, this.fall], [this.lifted, this.lift]]) {
      if (p < 0 || !this.ranges[p][1]) continue
      land(this.ranges[p], 0.012 * l, -4 * dpr * l, [0.04, 0.07, 0.14, 0.3])
      land(this.ranges[p], 0.035 * l, 0, [0, 0, 0, 0])
    }
    u = use('dot')
    gl.uniform3f(u('uCol'), t.border[0] / 255, t.border[1] / 255, t.border[2] / 255)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dots.length)
    this.onDraw?.()
  }

  /** Where a point on the globe is on the screen. front: 1 facing you, 0 at the edge, below 0 on the far side. */
  project(lon: number, lat: number): { x: number; y: number; front: number } {
    const [a, b, c] = toSphere(lon, lat), m = this.m, R = this.frame.r * this.zoom
    return { x: (m[0] * a + m[3] * b + m[6] * c) * R + this.frame.x, y: this.frame.y - (m[1] * a + m[4] * b + m[7] * c) * R, front: m[2] * a + m[5] * b + m[8] * c }
  }
  /** Where the last tap landed, in CSS pixels. */
  tapped = { x: 0, y: 0 }
  /** The closest of these to the last tap, if it was within a finger's width. */
  nearest(is: number[], reach = 18): number {
    let best = reach, at = -1
    for (const i of is) { const q = this.project(...this.places[i].center!), d = q.front > 0 ? Math.hypot(q.x - this.tapped.x, q.y - this.tapped.y) : Infinity; if (d < best) { best = d; at = i } }
    return at
  }
  /** Roughly how wide a place is on the screen, in CSS pixels. */
  sizeOf(i: number) { return (this.spots.find((s) => s.place === i)?.size ?? 0) * this.frame.r * this.zoom }
  /** Bring these into view together, as close as they allow. */
  show(is: number[], most = 7) {
    const at = is.map((i) => ({ v: toSphere(...this.places[i].center!), half: Math.min(11, (this.places[i].wide ?? 0) * 0.55) })), n = [0, 1, 2].map((k) => at.reduce((s, p) => s + p.v[k], 0)), len = Math.hypot(...n) || 1
    const far = Math.max(...at.map((p) => Math.acos(clamp((p.v[0] * n[0] + p.v[1] * n[1] + p.v[2] * n[2]) / len, -1, 1)) + p.half * RAD))
    this.turnTo(Math.atan2(n[0], n[2]) / RAD, Math.asin(clamp(n[1] / len, -1, 1)) / RAD, clamp(0.88 / Math.sin(Math.min(far, 1.4)), 1, most))
  }

  /** Lon/lat under a screen point, or null off the globe. */
  unproject(x: number, y: number): [number, number] | null {
    const R = this.frame.r * this.zoom, vx = (x - this.frame.x) / R, vy = (this.frame.y - y) / R, d = vx * vx + vy * vy
    if (d > 1) return null
    const vz = Math.sqrt(1 - d), m = this.rot()
    const p = [0, 1, 2].map((i) => m[i * 3] * vx + m[i * 3 + 1] * vy + m[i * 3 + 2] * vz)
    return [Math.atan2(p[0], p[2]) / RAD, Math.asin(clamp(p[1], -1, 1)) / RAD]
  }

  /** If a finger here could mean several places and one of them is tiny, how far to zoom in first. Otherwise 0. */
  crowd(x: number, y: number): number {
    if (this.zoom >= 7) return 0
    const R = this.frame.r * this.zoom, m = this.rot(), near = new Set<number>()
    for (const r of [0, 6, 12]) for (let a = 0; a < (r ? 8 : 1); a++) {
      const q = this.unproject(x + r * Math.cos((a * Math.PI) / 4), y + r * Math.sin((a * Math.PI) / 4)), i = q ? placeAt(this.mesh, q[0], q[1]) : -1
      if (i >= 0 && this.places[i].id) near.add(i)
    }
    for (const { place, at: [a, b, c] } of this.spots) {
      if (m[2] * a + m[5] * b + m[8] * c < 0.05) continue
      if (Math.hypot((m[0] * a + m[3] * b + m[6] * c) * R + this.frame.x - x, this.frame.y - (m[1] * a + m[4] * b + m[7] * c) * R - y) < 14) near.add(place)
    }
    if (near.size < 2) return 0
    const smallest = Math.min(...this.spots.filter((s) => near.has(s.place)).map((s) => s.size))
    return smallest * R >= FINGER ? 0 : clamp((FINGER * 1.3) / (Math.max(smallest, 1e-4) * this.frame.r), this.zoom * 2, 10)
  }

  /** Fly in on a spot on the screen. */
  zoomAt(x: number, y: number, zoom: number) { const ll = this.unproject(x, y); if (ll) this.turnTo(ll[0], ll[1], zoom) }

  pick(x: number, y: number): number {
    const ll = this.unproject(x, y)
    if (!ll) return -1
    let hit = placeAt(this.mesh, ll[0], ll[1])
    // A near miss just off a coast or small island still counts.
    for (let r = 5; hit < 0 && r <= 15; r += 5) for (let a = 0; hit < 0 && a < 8; a++) {
      const q = this.unproject(x + r * Math.cos((a * Math.PI) / 4), y + r * Math.sin((a * Math.PI) / 4))
      if (q) hit = placeAt(this.mesh, q[0], q[1])
    }
    const R = this.frame.r * this.zoom, m = this.rot()
    // Tiny countries get a bigger target: generous over sea, tighter over a neighbour's land.
    let best = hit < 0 ? 24 : this.zoom >= 6 ? 14 : 8, place = hit
    const off = ([a, b, c]: [number, number, number]) => Math.hypot((m[0] * a + m[3] * b + m[6] * c) * R + this.frame.x - x, this.frame.y - (m[1] * a + m[4] * b + m[7] * c) * R - y)
    // A tap in the middle of a small neighbour means the neighbour, not the dot beside it.
    if (hit >= 0 && this.places[hit].center) best = Math.min(best, off(toSphere(...this.places[hit].center!)))
    for (const d of this.spots) {
      if (d.size * R > (this.places[d.place].dot ? 14 : FINGER)) continue
      const [a, b, c] = d.at
      if (m[2] * a + m[5] * b + m[8] * c < 0.05) continue
      const dist = off(d.at)
      if (dist < best) { best = dist; place = d.place }
    }
    return this.places[place]?.water ? -1 : place
  }

  // ---- touch ----
  private touches = new Map<number, { x: number; y: number }>()
  private trail: { t: number; x: number; y: number }[] = []
  private path = [0, 0]
  private travel = 0; private startT = 0; private pinched = false

  private listen() {
    const c = this.canvas
    const on = <K extends keyof HTMLElementEventMap>(n: K, f: (e: HTMLElementEventMap[K]) => void) => {
      c.addEventListener(n, f as EventListener, { passive: false }); this.cleanup.push(() => c.removeEventListener(n, f as EventListener))
    }
    const centre = () => { const p = [...this.touches.values()]; return { x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length, gap: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 } }
    on('pointerdown', (e) => {
      if (this.touches.size >= 2) return
      try { c.setPointerCapture(e.pointerId) } catch { /* synthetic events */ }
      if (!this.touches.size) {
        // Touching a spinning globe catches it, and that touch isn't a tap.
        this.travel = Math.hypot(...this.vel) > 0.0002 || (this.fly && this.fly.t < 0.8) ? 99 : 0
        this.startT = e.timeStamp; this.pinched = false; this.trail = []
      } else this.pinched = true
      this.fly = null; this.vel = [0, 0]; this.wheelTo = 0
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      this.wake()
    })
    on('pointermove', (e) => {
      if (!this.touches.has(e.pointerId)) return
      const a = centre()
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const b = centre()
      if (a.gap && b.gap) this.zoom = clamp(this.zoom * (b.gap / a.gap), 0.85, MAX_ZOOM * 1.1)
      const R = this.frame.r * this.zoom, dx = b.x - a.x, dy = b.y - a.y
      this.travel += Math.hypot(dx, dy)
      this.spin(dy / R, dx / R)
      this.path = [this.path[0] + dy / R, this.path[1] + dx / R]
      this.trail.push({ t: e.timeStamp, x: this.path[0], y: this.path[1] })
      // Only the last moment counts, so the globe leaves your finger at your finger's speed.
      while (this.trail.length > 2 && e.timeStamp - this.trail[0].t > 60) this.trail.shift()
      this.wake()
    })
    const end = (e: PointerEvent) => {
      if (!this.touches.delete(e.pointerId)) return
      this.wake()
      if (this.touches.size) { this.trail = []; return }
      const a = this.trail[0], z = this.trail.at(-1)
      if (e.type === 'pointerup' && !this.pinched && this.travel < 9 && e.timeStamp - this.startT < 400) {
        const ll = this.unproject(e.clientX, e.clientY)
        if (ll) this.tap = toSphere(...ll)
        this.tapped = { x: e.clientX, y: e.clientY }
        const near = this.onCrowd ? this.crowd(e.clientX, e.clientY) : 0
        if (near) { if (this.onCrowd!()) this.zoomAt(e.clientX, e.clientY, near) } else this.onTap(this.pick(e.clientX, e.clientY))
      } else if (a && z && z.t > a.t && e.timeStamp - z.t < 60 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const dt = Math.max(8, z.t - a.t), v = [((z.x - a.x) / dt) * CARRY, ((z.y - a.y) / dt) * CARRY]
        const f = Math.min(1, MAX_SPIN / Math.max(1e-9, Math.hypot(...v)))
        // A mostly sideways (or mostly up-down) flick glides cleanly that way instead of drifting off at an angle.
        const [ax, ay] = v.map(Math.abs), keep = (a: number, b: number) => clamp((a / (b || 1e-9) - 0.25) / 0.35, 0, 1)
        this.vel = [v[0] * f * keep(ax, ay), v[1] * f * keep(ay, ax)]
      }
    }
    on('pointerup', end); on('pointercancel', end)
    on('wheel', (e) => { e.preventDefault(); this.fly = null; this.wheelTo = clamp((this.wheelTo || this.zoom) * Math.exp(-e.deltaY * 0.002), 1, MAX_ZOOM); this.wake() })
    on('webglcontextlost' as any, (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.raf); this.raf = 0 })
    on('webglcontextrestored' as any, () => { this.setup(); this.wake() })
  }

  destroy() { cancelAnimationFrame(this.raf); this.cleanup.forEach((f) => f()) }
}
