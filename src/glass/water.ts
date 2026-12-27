type LakeInput = { x:number; y:number; width:number; height:number; phase:number }

const maxTextureSide = 384

// Lengths use an 850px short side as the reference. The colour lag is in wavelengths.
const wave = {
  refractionDepth: 18,
  touchDepth: 27,
  initialSpacing: 60,
  spacingGrowth: .115,
  colorLag: .38,
  colorDrift: 2.1,
}

// A fixed phase makes a touch repeatable. Each draw updates the same three RGBA buffers.
export function createLake(input:LakeInput) {
  const {x,y,width,height} = input
  const reach = Math.hypot(Math.max(x,width-x),Math.max(y,height-y))
  const unit = Math.max(.54,Math.min(1.25,Math.min(width,height)/850))
  const scale = Math.min(1,maxTextureSide/Math.max(width,height))
  const w = Math.round(width*scale), h = Math.round(height*scale)
  const displacement = new Uint8ClampedArray(w*h*4).fill(128)
  for (let p=3;p<displacement.length;p+=4) displacement[p] = 255
  const mask = new Uint8ClampedArray(w*h*4).fill(255)
  const reflections = new Uint8ClampedArray(w*h*4)
  const colors = new Uint32Array(reflections.buffer)
  const foam = rgba(222,243,255,0), shade = rgba(5,35,66,0)
  const {radius,dx,dy,wind,samples} = surfaceGeometry(input,w,h,unit)
  const profile = waveProfile(reach,unit,samples)

  return {width:w,height:h,depth:wave.refractionDepth*unit,displacement,mask,reflections,draw}

  function draw(t:number) {
    // At rest both pressure and release are zero for every radius.
    if (t===0) {
      new Uint32Array(displacement.buffer).fill(rgba(128,128,128,255))
      new Uint32Array(mask.buffer).fill(rgba(255,255,255,0))
      colors.fill(shade)
      return true
    }
    const {offset,light,blend} = profile(t)
    const drift = Math.sin(4.5*t)
    const current = wave.colorDrift*Math.cos(6*t)
    const azimuth = .78+.3*Math.sin(5*t)
    const left = Math.sin(azimuth), up = Math.cos(azimuth)
    let maskChanged = false
    for (let i=0;i<radius.length;i++) {
      const r = radius[i]+drift*wind[i]
      const k = Math.floor(r), f = r-k
      const bend = offset[k]+f*(offset[k+1]-offset[k])
      const sun = light[k]+f*(light[k+1]-light[k])
      const facing = left*dx[i]-up*dy[i]
      const dir = facing*facing
      const reflection = sun*(.29+.71*dir*dir+.01*drift*wind[i]/unit)+.12*bend*facing
      const p = i*4
      displacement[p] = 128+122*bend*dx[i]
      displacement[p+1] = 128+122*bend*dy[i]
      colors[i] = reflection>0?foam:shade
      reflections[p+3] = Math.abs(reflection)*(reflection>0?89:125)
      // Round non-negative sample distances exactly, including values just below a half.
      const distance = r+current*wind[i]
      const low = Math.floor(distance)
      const alpha = blend[low+Number(distance>=low+.5)]
      maskChanged ||= mask[p+3]!==alpha
      mask[p+3] = alpha
    }
    return maskChanged
  }
}

// Viewing rays are fixed for a touch. Include both shifts and the neighbouring sample for interpolation.
function surfaceGeometry({x,y,width,height,phase}:LakeInput,w:number,h:number,unit:number) {
  const radius = new Float32Array(w*h)
  const dx = new Float32Array(w*h)
  const dy = new Float32Array(w*h)
  const wind = new Float32Array(w*h)
  let furthest = 0
  for (let i=0;i<w*h;i++) {
    const u = (i%w+.5)*width/w-x
    const v = (Math.floor(i/w)+.5)*height/h-y
    const r = Math.sqrt(u*u+v*v)
    const a = Math.atan2(v,u)+phase
    dx[i] = u/Math.max(r,1)
    dy[i] = v/Math.max(r,1)
    radius[i] = r*(1+.027*Math.sin(2*a)+.01*Math.cos(5*a)+.016*Math.sin(3*a+r*.003))
    wind[i] = Math.min(.016*r,16*unit)*(.64*Math.sin(a*7)+.26*Math.cos(13*a+r*.006)+.1*Math.sin(23*a))
    furthest = Math.max(furthest,radius[i]+(1+wave.colorDrift)*Math.abs(wind[i]))
  }
  return {radius,dx,dy,wind,samples:Math.ceil(furthest)+3}
}

function waveProfile(reach:number,unit:number,size:number) {
  const height = new Float32Array(size)
  const offset = new Float32Array(size)
  const light = new Float32Array(size)
  // Quantise once per radius, retaining Float32 rounding before byte clamping.
  const blend = new Uint8ClampedArray(size)
  return (t:number)=>{
    const front = (reach+95*unit)*1.43*(t-.075*(1-Math.exp(-t/.075)))
    const spacing = wave.initialSpacing*unit+wave.spacingGrowth*front
    const pressure = Math.sin(26*t)*Math.exp(-12*t)
    const release = smooth(t/.095)*(1-smooth((t-.74)/.26))
    const amplitude = (.38+.42*smooth((spacing/unit-wave.initialSpacing)/94))*(1-.42*smooth((t-.42)/.5))*release
    const advance = 1.45*t+.23*(1-Math.exp(-6*t))
    const color = smooth((t-.04)/.115)
    const lag = wave.colorLag*(1-smooth((t-.62)/.36))
    for (let r=0;r<size;r++) {
      // Shorter ripples lag the long front. Their spacing and height fall off across the wave train.
      const q = (front-r)/spacing
      const phase = 2*Math.PI*(q+.092*q*q+advance)
      const packet = Math.exp(-.59*q-.14*q*q-6.2*Math.min(0,q)**2)
      const dimple = -wave.touchDepth*unit*pressure*Math.exp(-((r/(28*unit))**2))
      const crest = Math.cos(phase)+.095*Math.cos(2*phase+.4)
      height[r] = dimple+amplitude*spacing/(2*Math.PI)*packet*crest*smooth(r/(44*unit))
      // The leading wave passes through the existing colours before the new palette arrives.
      const mix = Math.min(1,Math.max(0,(q-lag)/1.39))
      const refraction = .52*mix*(1-mix)*crest+.08*(1-mix)*packet*Math.max(0,crest)
      blend[r] = Math.fround(255*color*(mix*mix*(3-2*mix)+refraction*release))
      const glint = Math.max(0,Math.cos(phase-.1))**42
      const shade = Math.max(0,Math.cos(phase+.58))**6
      const rim = pressure*Math.exp(-(((r/unit-24-120*t)/6)**2))
      light[r] = rim+packet*release*(1.07*glint-.45*shade+.075*crest)
    }
    // Slope shifts the image. Curvature concentrates light at the moving crests.
    for (let i=1;i<size-1;i++) {
      offset[i] = (height[i+1]-height[i-1])*.5
      light[i] += (2*height[i]-height[i-1]-height[i+1])*Math.min(spacing,248*unit)*.018
    }
    return {offset,light,blend}
  }
}

function rgba(r:number,g:number,b:number,a:number) {
  return new Uint32Array(Uint8Array.of(r,g,b,a).buffer)[0]
}

function smooth(x:number) {
  const t = Math.min(1,Math.max(0,x))
  return t*t*t*(t*(t*6-15)+10)
}
