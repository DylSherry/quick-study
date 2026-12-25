// WebGL2 globe. The mesh lives on the graphics chip; spinning only changes one small matrix.
import { decode, buildMesh, placeAt, toSphere, type Mesh } from './mesh'

export type Place = { id: string | null; name: string; capital?: string; group?: string; flag?: string; center?: [number, number]; dot?: boolean }
export type RGB = [number, number, number]
export type Theme = { page: RGB; surface: RGB; ocean: RGB; border: RGB; tick: RGB; accent: RGB; shadow: number }
export type Frame = { x: number; y: number; r: number } // where the resting globe sits, in CSS px

const V = `#version 300 es
precision highp float; precision highp sampler2D;
uniform mat3 uRot; uniform vec2 uRes; uniform vec2 uMid; uniform float uR; uniform sampler2D uState;
vec4 clip(vec2 px){ return vec4((uMid+px)/uRes*2.-1.,0.,1.); }
`
const SRC = {
  // Full-screen shapes worked out per pixel: ocean first, then the dial and page around the globe.
  quad: [`in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`, `
uniform int uPass; uniform vec3 uPage,uSurface,uOcean,uTick,uAccent; uniform float uShadow,uProgress,uDpr;
void main(){
  vec2 p=gl_FragCoord.xy-uMid; float d=length(p);
  if(uPass==0){ o=vec4(uOcean,1.); return; }
  float a=clamp(d-uR+.5,0.,1.); if(a<=0.) discard;
  float ring=uR*1.135;
  vec2 sp=p+vec2(0.,uR*.05); float s=(length(sp)-ring)/(uR*.16);
  vec3 c=mix(uPage,vec3(0.),uShadow*exp(-max(s,0.)*2.6));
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
  vC=vec2(t,q.y*h); vL=L; vZ=q.x<0.?A.z:B.z; gl_Position=clip(s+d*t+n*q.y*h); }`, `
in float vZ; in vec2 vC; flat in float vL; uniform float uW; uniform vec3 uCol;
void main(){ if(vZ<0.) discard; float d=length(vec2(vC.x-clamp(vC.x,0.,vL),vC.y))-uW*.5; float a=clamp(.5-d,0.,1.)*smoothstep(0.,.12,vZ); if(a<=0.) discard; o=vec4(uCol,a); }`],
  dot: [`in vec2 q; in vec3 a; in vec2 b; uniform float uDpr; out vec2 vC; out float vA; flat out int vId; flat out float vR;
void main(){ vec3 p=uRot*a; float h=5.*uDpr; vId=int(b.x+.5); vR=2.9*uDpr;
  vA=smoothstep(0.,.1,p.z)*(1.-smoothstep(7.*uDpr,14.*uDpr,b.y*uR)); vC=q*h; gl_Position=clip(p.xy*uR+vC); }`, `
in vec2 vC; in float vA; flat in int vId; flat in float vR; uniform vec3 uCol; uniform float uDpr; uniform int uActive; uniform float uReveal;
void main(){ float d=length(vC); float a=clamp(vR+1.2*uDpr-d+.5,0.,1.)*vA; if(a<=0.) discard;
  vec3 c=texelFetch(uState,ivec2(vId,vId==uActive&&uReveal>0.?1:0),0).rgb; o=vec4(mix(c,uCol,clamp(d-vR+.5,0.,1.)),a); }`],
} as const

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const RAD = Math.PI / 180
const MAX_ZOOM = 9
// Flick feel. MAX_SPIN is only a sanity limit: normal swipes must stay well under it, or they all feel the same.
const CARRY = 0.8, GLIDE_MS = 520, MAX_SPIN = 0.03 // radians per ms

type M3 = number[] // column-major, like WebGL
const mul = (a: M3, b: M3): M3 => {
  const o: M3 = []
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2])
  return o
}
const turn = (x: number, y: number, z: number): M3 => {
  const t = Math.hypot(x, y, z)
  if (t < 1e-9) return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  x /= t; y /= t; z /= t
  const c = Math.cos(t), s = Math.sin(t), k = 1 - c
  return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k]
}
/** Remove rounding drift so the globe never skews. */
const tidy = (m: M3): M3 => {
  const n = (v: number[]) => { const l = Math.hypot(...v); return v.map((q) => q / l) }
  const x = n(m.slice(0, 3)), d = x[0] * m[3] + x[1] * m[4] + x[2] * m[5], y = n([m[3] - d * x[0], m[4] - d * x[1], m[5] - d * x[2]])
  return [...x, ...y, x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
}
const facing = (lon: number, lat: number): M3 => {
  const a = lon * RAD, b = lat * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b)
  return [ca, -sa * sb, sa * cb, 0, cb, sb, -sa, -ca * sb, ca * cb]
}

export class Globe {
  mesh!: Mesh
  zoom = 1
  private m: M3 = facing(18, 8) // free rotation: no fixed axis, so nothing stops at the poles
  progress = 0
  onTap: (place: number) => void = () => {}
  /** How far north leans from straight up, in degrees. Fires as it changes. */
  onLean: (deg: number) => void = () => {}
  onMotionEnd: (frames: number[]) => void = () => {}

  private gl!: WebGL2RenderingContext
  private pr = {} as Record<keyof typeof SRC, Prog>
  private vao = {} as Record<keyof typeof SRC, WebGLVertexArrayObject>
  private tex!: WebGLTexture
  private ranges: [number, number][] = []
  private dots: { place: number; at: [number, number, number]; size: number }[] = []
  private state: Uint8Array
  private dpr = 1; private w = 1; private h = 1
  private frame: Frame = { x: 0, y: 0, r: 100 }
  private frameTo: Frame | null = null
  private theme!: Theme
  private raf = 0; private last = 0; private dirty = true
  private active = -1; private reveal = 9; private tap: [number, number, number] = [0, 0, 1]
  private lifted = -1; private lift = 0; private liftV = 0; private falling = -1; private fall = 0
  private vel = [0, 0] // spin about the screen's x and y axes, radians per ms
  private lean = 0
  private fly: { t: number; dur: number; from: M3; axis: number[]; z0: number; z1: number } | null = null
  private wheelTo = 0
  private frames: number[] = []; private moving = false
  private cleanup: (() => void)[] = []
  private canvas: HTMLCanvasElement
  private places: Place[]

  constructor(canvas: HTMLCanvasElement, places: Place[]) {
    this.canvas = canvas; this.places = places
    this.state = new Uint8Array(places.length * 2 * 4).fill(255)
  }

  load(data: Int16Array) {
    this.mesh = buildMesh(decode(data))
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
    this.dots = this.places.flatMap((p, place) => {
      if (!p.dot) return []
      const e = ext[place], size = this.ranges[place][1] ? Math.hypot(e[1] - e[0], e[3] - e[2], e[5] - e[4]) : 0
      return [{ place, at: toSphere(...p.center!), size }]
    })
    this.setup()
    this.listen()
    this.wake()
  }

  private setup() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('no-webgl')
    this.gl = gl
    for (const k of Object.keys(SRC) as (keyof typeof SRC)[]) {
      const p = gl.createProgram()!
      const add = (type: number, src: string) => {
        const s = gl.createShader(type)!
        gl.shaderSource(s, src); gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${k}: ${gl.getShaderInfoLog(s)}`)
        gl.attachShader(p, s)
      }
      add(gl.VERTEX_SHADER, V + SRC[k][0])
      add(gl.FRAGMENT_SHADER, V.replace(/vec4 clip.*\n/, '') + 'out vec4 o;' + SRC[k][1])
      gl.linkProgram(p)
      const cache = new Map<string, WebGLUniformLocation | null>()
      this.pr[k] = { p, u: (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)! } }
    }
    const attr = (k: keyof typeof SRC, name: string, data: Float32Array, size: number, div = 0, stride = 0, off = 0, buf?: WebGLBuffer) => {
      const b = buf ?? gl.createBuffer()!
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
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.mesh.index, gl.STATIC_DRAW)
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
    this.turnTo(facing(...this.places[place].center!), zoom ?? this.zoom)
  }

  look(lon: number, lat: number, zoom: number) { this.turnTo(facing(lon, lat), zoom) }

  /** Put north back at the top without losing your place. */
  level() {
    const [lon, lat] = this.view()
    this.turnTo(facing(lon, lat), this.zoom)
  }

  private turnTo(to: M3, zoom: number) {
    this.vel = [0, 0]
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.m = to; this.zoom = zoom; this.wake(); return }
    // Shortest single turn from here to there.
    const f = this.m, d = mul(to, [f[0], f[3], f[6], f[1], f[4], f[7], f[2], f[5], f[8]])
    const ang = Math.acos(clamp((d[0] + d[4] + d[8] - 1) / 2, -1, 1))
    let v = [d[5] - d[7], d[6] - d[2], d[1] - d[3]], l = Math.hypot(...v)
    if (l < 1e-4) {
      // Exactly half a turn (or none): read the axis off the diagonal instead.
      v = [Math.sqrt(Math.max(0, d[0] + 1)), Math.sqrt(Math.max(0, d[4] + 1)), Math.sqrt(Math.max(0, d[8] + 1))]
      if (d[1] < 0) v[1] = -v[1]
      if (d[2] < 0 || (v[0] < 1e-4 && d[5] < 0)) v[2] = -v[2]
      l = Math.hypot(...v)
    }
    this.fly = { t: 0, dur: 500 + ang * 260, from: f, axis: v.map((q) => (q / l) * ang), z0: this.zoom, z1: zoom }
    this.wake()
  }

  /** Lon/lat at the middle of the screen. */
  view(): [number, number] { return [Math.atan2(this.m[2], this.m[8]) / RAD, Math.asin(clamp(this.m[5], -1, 1)) / RAD] }

  /** Move or resize the resting globe. With glide, it travels there instead of jumping. */
  setFrame(f: Frame, glide: boolean) {
    if (glide && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.frameTo = f
    else { this.frame = f; this.frameTo = null }
    this.wake()
  }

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
      this.m = tidy(mul(turn(f.axis[0] * e, f.axis[1] * e, f.axis[2] * e), f.from))
      this.zoom = f.z0 + (f.z1 - f.z0) * e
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
      // Small tilts ease back to north-up. Past the poles it stays however you left it.
      const lean = this.leanNow()
      if (Math.abs(lean) > 0.004 && Math.abs(lean) < 0.7 && Math.abs(this.m[5]) < 0.95) {
        this.m = tidy(mul(turn(0, 0, lean * (1 - Math.exp(-dt / 260))), this.m)); busy = true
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

  private spin(x: number, y: number) { this.m = tidy(mul(turn(x, y, 0), this.m)) }
  private leanNow() { return Math.atan2(this.m[3], this.m[4]) }

  draw() {
    const lean = Math.round(this.leanNow() / RAD)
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
    let u = use('quad')
    for (const [n, c] of [['uPage', t.page], ['uSurface', t.surface], ['uOcean', t.ocean], ['uTick', t.tick], ['uAccent', t.accent]] as const) gl.uniform3f(u(n), c[0] / 255, c[1] / 255, c[2] / 255)
    gl.uniform1f(u('uShadow'), t.shadow); gl.uniform1f(u('uProgress'), this.progress)
    gl.uniform1i(u('uPass'), 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    const land = (range: [number, number], lift: number, shift: number, flat: [number, number, number, number]) => {
      const u = use('land')
      gl.uniform1f(u('uLift'), lift); gl.uniform2f(u('uShift'), 0, shift); gl.uniform4f(u('uFlat'), ...flat); gl.uniform3f(u('uTap'), ...this.tap)
      gl.drawElements(gl.TRIANGLES, range[1], gl.UNSIGNED_INT, range[0] * 4)
    }
    land([0, this.mesh.index.length], 0, 0, [0, 0, 0, 0])

    u = use('line')
    gl.uniform3f(u('uCol'), t.border[0] / 255, t.border[1] / 255, t.border[2] / 255)
    gl.uniform1f(u('uW'), dpr * Math.min(1.8, 0.7 + this.zoom * 0.2))
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.mesh.segs.length / 6)

    u = use('quad'); gl.uniform1i(u('uPass'), 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    for (const [p, l] of [[this.falling, this.fall], [this.lifted, this.lift]]) {
      if (p < 0 || !this.ranges[p][1]) continue
      land(this.ranges[p], 0.012 * l, -4 * dpr * l, [0.04, 0.07, 0.14, 0.3])
      land(this.ranges[p], 0.035 * l, 0, [0, 0, 0, 0])
    }
    u = use('dot')
    gl.uniform3f(u('uCol'), t.border[0] / 255, t.border[1] / 255, t.border[2] / 255)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dots.length)
  }

  /** Lon/lat under a screen point, or null off the globe. */
  unproject(x: number, y: number): [number, number] | null {
    const R = this.frame.r * this.zoom, vx = (x - this.frame.x) / R, vy = (this.frame.y - y) / R, d = vx * vx + vy * vy
    if (d > 1) return null
    const vz = Math.sqrt(1 - d), m = this.rot()
    const p = [0, 1, 2].map((i) => m[i * 3] * vx + m[i * 3 + 1] * vy + m[i * 3 + 2] * vz)
    return [Math.atan2(p[0], p[2]) / RAD, Math.asin(clamp(p[1], -1, 1)) / RAD]
  }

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
    let best = hit >= 0 ? 8 : 24, place = hit
    for (const d of this.dots) {
      if (d.size * R > 14) continue
      const [a, b, c] = d.at
      if (m[2] * a + m[5] * b + m[8] * c < 0.05) continue
      const dist = Math.hypot((m[0] * a + m[3] * b + m[6] * c) * R + this.frame.x - x, this.frame.y - (m[1] * a + m[4] * b + m[7] * c) * R - y)
      if (dist < best) { best = dist; place = d.place }
    }
    return place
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
        this.travel = Math.hypot(...this.vel) > 0.0002 || this.fly ? 99 : 0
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
        this.onTap(this.pick(e.clientX, e.clientY))
      } else if (a && z && z.t > a.t && e.timeStamp - z.t < 60 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const dt = Math.max(8, z.t - a.t), v = [((z.x - a.x) / dt) * CARRY, ((z.y - a.y) / dt) * CARRY]
        const f = Math.min(1, MAX_SPIN / Math.max(1e-9, Math.hypot(...v)))
        this.vel = [v[0] * f, v[1] * f]
      }
    }
    on('pointerup', end); on('pointercancel', end)
    on('wheel', (e) => { e.preventDefault(); this.fly = null; this.wheelTo = clamp((this.wheelTo || this.zoom) * Math.exp(-e.deltaY * 0.002), 1, MAX_ZOOM); this.wake() })
    on('webglcontextlost' as any, (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.raf); this.raf = 0 })
    on('webglcontextrestored' as any, () => { this.setup(); this.wake() })
  }

  destroy() { cancelAnimationFrame(this.raf); this.cleanup.forEach((f) => f()) }
}
