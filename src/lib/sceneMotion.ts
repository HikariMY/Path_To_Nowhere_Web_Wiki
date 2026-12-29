// ============================================================
// ภาพตัวละครขยับได้ในส่วนหัวของแฟ้ม
// ใช้ภาพเดิมที่โหลดบนหน้าอยู่แล้ว ให้การ์ดจอบิดและส่องแสง ไม่โหลดวิดีโอเพิ่ม
// หยุดเองเมื่อสลับแท็บ เลื่อนพ้นจอ หรือผู้ใช้ตั้งค่าลดการเคลื่อนไหว
// ภาพนิ่งยังอยู่ข้างหลังเสมอ ถ้าส่วนไหนล้มเหลวผู้ใช้จะเห็นภาพนิ่ง
// ============================================================

const VERTEX = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}'

const FRAGMENT = `precision mediump float;varying vec2 u;uniform sampler2D im;uniform vec2 sz,pt,fp;uniform float t,ar;uniform vec3 co;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 fit(vec2 q){float s=sz.x/sz.y;vec2 k=s>ar?vec2(1.,ar/s):vec2(s/ar,1.);return (q-.5)*vec2(k.x,k.y)+.5;}
float em(vec2 q,float s,float v,float d){q.y-=t*v;q.x+=sin(t*.6+q.y*3.)*.04;q*=s;vec2 c=floor(q),f=fract(q)-.5;float r=h(c+d);vec2 o=vec2(h(c+d+3.),h(c+d+7.))-.5;return step(.72,r)*smoothstep(.10*r,0.,length((f-o*.7)*vec2(1.,.75)))*(.5+.5*sin(t*2.+r*40.));}
void main(){vec2 q=vec2(u.x,1.-u.y);float it=clamp(t/1.5,0.,1.);
float sl=q.x*sz.x/sz.y+q.y*.34,b=floor(sl*5.),d=h(vec2(b,2.))*.4,k=clamp((it-d)/.6,0.,1.);k=1.-pow(1.-k,4.);
float dir=mod(b,2.)*2.-1.;vec2 w=fit(q);w=(w-fp)/mix(1.32,1.05+.012*sin(t*.8),1.-pow(1.-it,3.))+fp;w.y+=dir*(1.-k)*.35;
float far=smoothstep(.10,.55,length((w-fp)*vec2(1.,.8)));
w+=pt*mix(.016,-.010,far);
w.x+=(n(w*vec2(5.,7.)+vec2(t*.45,-t*.3))-.5)*.022*far;w.y+=(n(w*vec2(6.,5.)+vec2(-t*.35,t*.4)+9.)-.5)*.016*far;w.y+=sin(t*1.5)*.0022*(1.-far);
float ca=(1.-it)*.02+.0012*far;vec3 c=vec3(texture2D(im,w+vec2(ca,0.)).r,texture2D(im,w).g,texture2D(im,w-vec2(ca,0.)).b);
float L=dot(c,vec3(.3,.6,.1)),sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
c+=c*sat*pow(L,1.3)*(.55+.55*sin(t*1.7+w.y*9.-w.x*4.))*.8;
float sw=fract(t*.11)*3.4-.7;c+=co*exp(-pow((sl-sw)*7.,2.))*(.10+L*.35);
c+=co*(n(vec2(sl*4.-t*.12,t*.15))*.16)*smoothstep(.8,0.,q.y);
vec2 e=vec2(q.x*sz.x/sz.y,-q.y);c+=(co*.7+.3)*(em(e,7.,.05,1.)*.6+em(e,4.,.09,5.)*.9+em(e+.3,2.2,.15,9.));
float ed=abs(fract(sl*5.)-.5)*2.;c+=co*smoothstep(.93,1.,ed)*(1.-it)*1.6;c+=vec3(1.)*exp(-pow((it-.62)*9.,2.))*.22;
gl_FragColor=vec4(c*step(.001,k),1.);}`

const FRAME_MS = 31              // ราว 30 เฟรมต่อวินาทีพอสำหรับภาพเคลื่อนช้า
const SLOW_FRAME_MS = 60         // ช้ากว่านี้ = ลดความละเอียดลง
const MIN_QUALITY = 0.35
const MAX_RESTARTS = 3
const FOCUS = [0.5, 0.4] as const
const FALLBACK_TONE = [0.8, 0.6, 0.6]
const VISIBLE_SHARE = 0.08

const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** สีเด่นของภาพ ใช้ย้อมแสงและละอองไฟ */
function dominantTone(img: HTMLImageElement): number[] {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 20
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return FALLBACK_TONE
  ctx.drawImage(img, 0, 0, 20, 20)
  const { data } = ctx.getImageData(0, 0, 20, 20)
  let best = FALLBACK_TONE
  let top = 0
  for (let i = 0; i < data.length; i += 4) {
    const rgb = [data[i], data[i + 1], data[i + 2]]
    const max = Math.max(...rgb)
    const score = (max - Math.min(...rgb)) * max
    if (score > top) { top = score; best = rgb.map(v => v / max) }
  }
  return best
}

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

/** เตรียมโปรแกรม ภาพ และค่าคงที่ — โยน error ถ้าเบราว์เซอร์ไม่ให้ใช้ภาพข้ามโดเมน */
function prepare(gl: WebGLRenderingContext, img: HTMLImageElement) {
  const program = buildProgram(gl)
  if (!program) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [key, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ]) gl.texParameteri(gl.TEXTURE_2D, key, value)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  gl.uniform1f(uniform('ar'), img.naturalWidth / img.naturalHeight)
  gl.uniform2f(uniform('fp'), ...FOCUS)
  gl.uniform3fv(uniform('co'), dominantTone(img))
  return { size: uniform('sz'), pointer: uniform('pt'), time: uniform('t') }
}

/** วางผืนภาพขยับทับ img แล้วเล่นเอง — คืนฟังก์ชันหยุดและเก็บกวาด */
export function startScene(img: HTMLImageElement, canvasClass: string): () => void {
  if (prefersStill()) return () => {}

  let dispose = () => {}
  let stopped = false
  let restarts = 0

  const boot = () => {
    if (stopped || !img.naturalWidth) return
    const canvas = document.createElement('canvas')
    canvas.className = canvasClass
    canvas.setAttribute('aria-hidden', 'true')
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
    if (!gl) return
    const release = () => gl.getExtension('WEBGL_lose_context')?.loseContext()

    let uniforms: ReturnType<typeof prepare>
    try {
      uniforms = prepare(gl, img)
    } catch {
      uniforms = null      // ภาพไม่ยอมให้อ่านข้ามโดเมน — ใช้ภาพนิ่ง
    }
    if (!uniforms) { release(); return }
    const { size, pointer, time } = uniforms

    let raf = 0
    let last = 0
    let clock = restarts > 0 ? 2 : 0   // เริ่มใหม่หลังการ์ดจอหลุด ไม่ต้องเล่นฉากเปิดซ้ำ
    let quality = 1
    let lag = FRAME_MS
    let frames = 0
    let visible = true
    let lost = false
    let target = [0, 0]
    let eased = [0, 0]

    const draw = (now: number) => {
      raf = 0
      if (stopped || lost || !visible || document.hidden) return
      raf = requestAnimationFrame(draw)
      if (now - last < FRAME_MS) return
      const step = now - last
      last = now

      lag = lag * 0.95 + step * 0.05
      if (frames > 40 && lag > SLOW_FRAME_MS && quality > MIN_QUALITY) { quality *= 0.7; frames = 0; lag = FRAME_MS }
      clock += Math.min(step / 1000, 0.05)

      // วาดเล็กกว่าจอจริงเล็กน้อย ภาพขยับอยู่แล้วจึงมองไม่ออก
      const ratio = Math.min(devicePixelRatio, 1.25) * (innerWidth < 900 ? 1 : 0.8) * quality
      const w = Math.round(canvas.clientWidth * ratio)
      const h = Math.round(canvas.clientHeight * ratio)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
      eased = eased.map((v, i) => v + (target[i] - v) * 0.08)
      gl.uniform2f(size, w, h)
      gl.uniform2f(pointer, eased[0], eased[1])
      gl.uniform1f(time, clock)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      canvas.dataset.live = ''
      frames++
    }

    const wake = () => {
      if (document.hidden || stopped) return
      if (lost) {
        if (restarts >= MAX_RESTARTS) return
        restarts++
        dispose()
        boot()
        return
      }
      if (raf || !visible) return
      last = performance.now()
      raf = requestAnimationFrame(draw)
    }
    const follow = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') target = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]
    }
    const watcher = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting
      wake()
    }, { threshold: VISIBLE_SHARE })

    canvas.addEventListener('webglcontextlost', () => {
      if (stopped || lost) return
      lost = true
      canvas.remove()
      wake()
    })
    addEventListener('pointermove', follow, { passive: true })
    document.addEventListener('visibilitychange', wake)
    img.after(canvas)
    watcher.observe(canvas)

    dispose = () => {
      cancelAnimationFrame(raf)
      watcher.disconnect()
      removeEventListener('pointermove', follow)
      document.removeEventListener('visibilitychange', wake)
      canvas.remove()
      if (!lost) { lost = true; release() }
    }
    wake()
  }

  if (img.complete && img.src) boot()
  else img.addEventListener('load', boot, { once: true })

  return () => {
    stopped = true
    img.removeEventListener('load', boot)
    dispose()
  }
}
