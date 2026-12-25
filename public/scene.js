const soundtrack = './song.m4a'
const canvas = document.querySelector('canvas')
const c = canvas.getContext('2d', {alpha: false})
const lettering = createLettering(document.querySelector('#handwriting'))
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const unwrapTime = reduced ? .35 : .86
const writingTime = 3.65
const startSpiral = writingTime+.7
const duration = 4.35
const fallDuration = 2.25
const foliageStart = duration-.25
const starDuration = .62
const {sin, cos, random, PI} = Math
const tau = 2 * PI
// Depth runs from the crown (0) to the skirt (1). Neighbouring sprays
// share a scalloped lower edge while the fabric of needles unfurls.
function blanket(elapsed) {
  const u = Math.max(0, (elapsed-foliageStart)/fallDuration)
  return u*(.68+.32*u)
}
function fold(angle) {
  return .027*sin(5*angle) + .014*cos(9*angle)
}
function lift(depth, front) {
  const gap = depth-front
  if (gap < -.32) return 0
  if (gap > 0) return gap
  return -.014*sin(-gap*33)*Math.exp(gap*18)
}
const sample = (lo, hi) => lo + random() * (hi - lo)
const points = (count, make) => Array.from({length: count}, make)
function fade(t) {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}


// The entire tree is drawn in one local plane. Its base is at y=800.
const tree = document.createElement('canvas')
tree.width = 900
tree.height = 880
const g = tree.getContext('2d', {alpha:false})
const turns = 4.65
// The cone's circumference shrinks towards the crown. Integrate its
// 3D arc length once, and use the same clock for every grain and the tip.
const radius = 303, rise = 680
const segments = 768
const arc = new Float64Array(segments+1)
for (let i=1;i<=segments;i++) {
  const r = radius*(1-(i-.5)/segments)
  arc[i] = arc[i-1]+Math.hypot(radius,rise,tau*turns*r)/segments
}
// Brake over the last part of the curve so the tight top turn stays readable.
for (let i=0;i<=segments;i++) {
  const fraction = arc[i]/arc[segments]
  arc[i] = duration*(fraction<=.9 ? fraction/1.1 : 1-Math.sqrt((1-fraction)*.4)/1.1)
}
function arrival(t) {
  const i = Math.min(segments-1,Math.floor(t*segments))
  return arc[i]+(arc[i+1]-arc[i])*(t*segments-i)
}
function spiralAt(elapsed) {
  if (elapsed<=0) return 0
  if (elapsed>=duration) return 1
  let lo=0, hi=segments
  while (hi-lo>1) {
    const mid = (lo+hi)>>1
    if (arc[mid]<elapsed) lo=mid
    else hi=mid
  }
  return (lo+(elapsed-arc[lo])/(arc[hi]-arc[lo]))/segments
}

const palette = {
  bronze:[.75,.48,.12], honey:[.93,.68,.22],
  champagne:[1,.86,.49], pearl:[1,.95,.8],
  amber:[1,.55,.06], gold:[1,.78,.17], sunlight:[1,.92,.54]
}
function tint(band) {
  const pick = random()
  if (band) return pick<.6 ? palette.gold : pick<.82 ? palette.amber : palette.sunlight
  return pick<.38 ? palette.bronze : pick<.68 ? palette.honey : pick<.86 ? palette.champagne : palette.pearl
}
const spread = () => random() + random() + random() - 1.5
function point(t, radius, angle, strength, band=false) {
  return {t, color:tint(band), ripple: fold(angle), x: radius*cos(angle), z: radius*sin(angle), strength,
    phase: random()*tau, speed: sample(1.3, 3.8)}
}

// Preserve the Python tree's cubic foliage distribution and soft outer edge.
const leaves = points(14300, () => {
  const t = 1 - (random() < .82 ? Math.cbrt(random()) : Math.sqrt(random()))
  const radius = 301 * (1-t)**.95 * (random()<.39 ? 1+.063*spread() : sample(.32,1))
  return point(t, radius, random()*tau, .14 + .85*random()**3)
})
// A spray is a stem with alternating shoots. Cache the fine needle work,
// then arrange sprays along curved boughs in the rotating tree.
function makeSpray() {
  const tile = document.createElement('canvas')
  tile.width = 154
  tile.height = 110
  const brush = tile.getContext('2d')
  brush.lineCap = 'round'
  const tones = ['#182021','#28342f','#393a27','#594d2c','#866d34','#d4a849']
  function line(x,y,X,Y,color,weight) {
    brush.strokeStyle = color
    brush.lineWidth = weight
    brush.beginPath()
    brush.moveTo(x,y)
    brush.lineTo(X,Y)
    brush.stroke()
  }
  function shoot(x,y,angle,length) {
    const dx = cos(angle), dy = sin(angle)
    line(x,y,x+dx*length,y+dy*length,'#495747',2.4)
    for (let i=0; i<length*1.7; i++) {
      const t = i/(length*1.7)
      const a = angle + (i%2 ? 1 : -1)*sample(.34,1.23)*(1-.42*t)
      const n = sample(8,21)*(1-.45*t)
      const X = x+length*t*dx, Y = y+length*t*dy
      const shade = Math.min(5, Math.floor(random()**2*3 + t*1.7 + (sin(a)<0 ? .8 : 0)))
      line(X,Y,X+n*cos(a),Y+n*sin(a),tones[shade],sample(1,2.2))
      if (random()<.085) line(X+n*cos(a)*.72,Y+n*sin(a)*.72,X+n*cos(a),Y+n*sin(a),'#ffda78',1.2)
    }
  }
  for (let i=0; i<12; i++) {
    const t = i/12
    shoot(6+t*97,55,(i%2 ? 1 : -1)*sample(.4,.92),sample(37,53)*(1-.42*t))
  }
  shoot(4,55,0,132)
  return tile
}
const sprays = points(12, makeSpray)
const tiers = points(14, (_, level) => {
  const t = .072 + level*.0685
  const count = 11-Math.floor(level*.48)
  const offset = random()*tau
  return points(count, (_,i) => ({
    t: t+sample(-.016,.016),
    angle: offset + tau*(i+sample(-.18,.18))/count,
    reach: (1-t)**.91*sample(241,274),
    drop: (1-t)**.57*sample(64,111),
    tips: points(11, (_,j) => ({
      side: (j%2 ? 1 : -1)*sample(.38,1.06),
      length: sample(.75,1.21),
      lift: sample(-.38,.18),
      tile: sprays[Math.floor(random()*sprays.length)]
    }))
  }))
})

function drawFir(elapsed,rotation) {
  c.save()
  c.globalCompositeOperation = 'source-over'
  const front = blanket(elapsed)
  if (front <= 0) { c.restore(); return }
  for (const tier of tiers) {
    for (const b of tier) b.depth = sin(b.angle-rotation)
    tier.sort((a,b) => b.depth-a.depth)
    for (const b of tier) {
      const depth = 1-b.t
      const edge = front*(1+fold(b.angle))
      const grown = fade((edge-depth+.135)/.16)*fade(front/.105)
      if (!grown) continue
      const dx = cos(b.angle-rotation), dz = b.depth
      const offset = lift(depth,edge)
      const spread = Math.max(0,1-offset/Math.max(depth,.025))
      const reach = b.reach*spread
      const base = 120+680*(depth-offset)-b.drop*.74
      const fall = b.drop-reach*dz*.065
      const size = (15+reach*.26+12*(1-b.t))*grown
      c.globalAlpha = grown*(.72-.13*dz)
      c.lineWidth = 1.4+reach*.01
      c.strokeStyle = '#504126'
      c.beginPath()
      c.moveTo(0,base)
      c.quadraticCurveTo(dx*reach*.6,base+fall*.85,dx*reach,base+fall)
      c.stroke()
      for (let j=0; j<b.tips.length; j++) {
        const tip = b.tips[j]
        const f = .09+j*.082
        const side = j===10 ? 0 : tip.side
        const x = dx*reach*f
        const y = base+fall*f*(1.65-.65*f)
        const vx = dx - dz*side
        const vy = .6-f*.66 + tip.lift - .27*(dz+dx*side)
        const len = size*tip.length
        c.save()
        c.translate(x,y)
        c.rotate(Math.atan2(vy,vx))
        const w = len*(.45+.62*Math.hypot(vx,vy))
        c.drawImage(tip.tile,0,-len*.3,w,len*.6)
        c.restore()
      }
    }
  }
  c.restore()
}

const ribbon = points(11500, () => {
  const t = 1 - (random() < .97 ? Math.sqrt(random()) : random())
  const width = .54 + .46*(1-t)
  const p = point(t, (radius + 30*spread())*(1-t), t*tau*turns + .105*spread(), random(), true)
  p.arrival = arrival(t)
  p.dy = spread()*width*(random() < .78 ? 15 : 42)
  return p
})
const hem = points(2100, () => point(random()**2*.065, sample(206,302), random()*tau, random()))
function curve(a,b,c,d,t) {
  const s = 1-t
  return s*s*s*a + 3*s*s*t*b + 3*s*t*t*c + t*t*t*d
}
// The star, spiral, and needles always share one angle. On release the
// angular velocity converges to the idle speed, integrated in seconds.
const idleSpeed = reduced ? 0 : .24
const spin = elapsed => .5+idleSpeed*elapsed
let gesture = null, release = null, touchedAt = -Infinity
function rotationAt(elapsed) {
  if (gesture) return gesture.angle
  if (!release) return spin(elapsed)
  const dt = Math.max(0,elapsed-release.time)
  const coast = .42*(1-Math.exp(-dt/.42))
  return release.angle+idleSpeed*dt+(release.velocity-idleSpeed)*coast
}
function sceneTime() {
  return openedAt===null ? -Infinity : (performance.now()-openedAt)/1000-unwrapTime-startSpiral
}
function hit(e) {
  const x = (e.clientX*width/innerWidth-layout.cx)/scale
  const y = (e.clientY*height/innerHeight-layout.top)/scale
  const star = Math.hypot(x,y-75)<Math.max(60,24*width/innerWidth/scale)
  return {star, tree:star || (y>105 && y<850 && Math.abs(x)<64+.37*(y-110))}
}
canvas.addEventListener('pointerdown',e=>{
  const t = sceneTime()
  if (!e.isPrimary || e.button!==0 || t<duration || gesture) return
  const target = hit(e)
  if (!target.tree) return
  canvas.setPointerCapture(e.pointerId)
  gesture = {id:e.pointerId,angle:rotationAt(t),time:t,x:e.clientX,y:e.clientY,
    last:e.clientX,velocity:0,dragging:false,star:target.star}
  canvas.style.cursor='grabbing'
})
// A swipe belongs to the tree. A browser fling can otherwise consume the
// next tap on mute or replay. Leave multi-touch zoom to the browser.
canvas.addEventListener('touchmove',e=>{
  if (gesture && e.touches.length===1 && e.cancelable) e.preventDefault()
},{passive:false})
canvas.addEventListener('pointermove',e=>{
  if (!gesture) {
    if (e.pointerType==='mouse') {
      const target = hit(e)
      canvas.style.cursor = sceneTime()<duration ? '' : target.star ? 'pointer' : target.tree ? 'grab' : ''
    }
    return
  }
  if (gesture.id!==e.pointerId) return
  const t = sceneTime()
  if (!gesture.dragging && Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<5) return
  gesture.dragging = true
  // Negative z faces the viewer. Keep that side under the finger.
  const delta = (gesture.last-e.clientX)*width/innerWidth/scale*.0065
  const dt = Math.max(.004,t-gesture.time)
  const v = Math.max(-3,Math.min(3,delta/dt))
  gesture.velocity += (v-gesture.velocity)*(1-Math.exp(-dt/.05))
  gesture.angle += delta
  gesture.time = t
  gesture.last = e.clientX
})
function endGesture(e) {
  if (!gesture || gesture.id!==e.pointerId) return
  const t = sceneTime()
  if (e.type==='pointerup' && !gesture.dragging && gesture.star && hit(e).star) touchedAt=t
  const velocity = reduced ? 0 : gesture.velocity*Math.exp(-Math.max(0,t-gesture.time)/.09)
  release = {time:t,angle:gesture.angle,velocity}
  gesture = null
  canvas.style.cursor=''
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(event,endGesture)
}
function resetInteraction() {
  const id = gesture?.id
  gesture = release = null
  touchedAt = -Infinity
  canvas.style.cursor = ''
  if (id!==undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
}

// Mount the star face-on when the last branches settle. Each rim edge
// joins two raised centers, making ten triangular facets on each side.
const starMount = -spin(foliageStart+fallDuration)
const corners = points(10, (_,i) => {
  const angle = i*PI/5
  const radius = i%2 ? 24 : 55
  return {x:radius*sin(angle), y:-radius*cos(angle)}
})
const star = points(2950, () => {
  const i = Math.floor(random()*corners.length)
  const a = corners[i], b = corners[(i+1)%corners.length]
  // Concentrate light along the silhouette and five ridges on each face.
  const pick = random()
  const rim = pick<.48, ridge = !rim && pick<.72
  const u = ridge ? i%2 : random()
  const r = rim ? 1 : ridge ? random() : Math.sqrt(random())
  const scatter = random()<.1 ? 11 : 3.5
  const x = (a.x+(b.x-a.x)*u)*r + scatter*spread()
  const y = (a.y+(b.y-a.y)*u)*r + scatter*spread()
  const z = (random()<.5 ? -26 : 26)*(1-r) + scatter*spread()
  return {
    x:x*cos(starMount)+z*sin(starMount), y, z:z*cos(starMount)-x*sin(starMount),
    t:Math.max(0,Math.min(1,(45-y)/100)), color:tint(true),
    phase:random()*tau, speed:sample(1.3,3.8), strength:random()**3,
    intensity:rim ? 1 : ridge ? .8 : .47
  }
})
function drawStar(elapsed,progress,ca,sa) {
  const age = elapsed-touchedAt
  const warmth = fade(age/.12)*(1-fade((age-.12)/.88))
  const pulse = reduced ? 1 : 1+.022*sin(elapsed*2.5)+.09*warmth
  // Ease back the glow when the two sides overlap in profile.
  const facing = Math.abs(ca*cos(starMount)-sa*sin(starMount))
  const brightness = (.6+.4*facing)*(.85+.4*warmth)
  for (const p of star) {
    const show = fade((progress*1.24-p.t)/.24)
    if (!show) continue
    const depth = p.z*ca-p.x*sa
    const x = 450+pulse*(p.x*ca+p.z*sa)
    const y = 75+pulse*(p.y-depth*.061)
    const shimmer = .7+.3*sin(elapsed*p.speed+p.phase)
    const alpha = show*shimmer*brightness*p.intensity*(1-.013*depth)
    grain(x,y,alpha*(.94+1.6*p.strength),p.color)
    if (p.phase < 3) light(x,y,alpha*(.4+.48*warmth),palette.gold)
    if (p.strength > .95) {
      grain(x+1,y,alpha*1.22,palette.pearl)
      grain(x,y+1,alpha*1.22,palette.pearl)
      light(x,y,alpha*1.25,palette.gold)
    }
  }
}

const night = createNight(duration,fade)

// Accumulate subpixel grains directly. Diffuse light needs only a quarter
// of the linear resolution, keeping thousands of small glows inexpensive.
const grains = g.createImageData(900,880)
const haze = document.createElement('canvas')
haze.width = 225
haze.height = 220
const fog = haze.getContext('2d')
const halo = fog.createImageData(225,220)
function add(data,i,value,color) {
  // Roll off overlapping grains together to preserve their hue.
  const a = Math.min(value,255)*(1-data[i]/271)
  data[i] += a*color[0]
  data[i+1] += a*color[1]
  data[i+2] += a*color[2]
}
function grain(x,y,alpha,color) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const dx = x-ix, dy = y-iy
  const i = 4*(iy*900+ix), a = alpha*236
  const data = grains.data
  add(data,i,a*(1-dx)*(1-dy),color)
  add(data,i+4,a*dx*(1-dy),color)
  add(data,i+3600,a*(1-dx)*dy,color)
  add(data,i+3604,a*dx*dy,color)
}
function light(x,y,alpha,color) {
  const index = 4*(Math.round(y/4)*225 + Math.round(x/4))
  for (let v=-2; v<=2; v++) {
    for (let u=-2; u<=2; u++) {
      const d = u*u+v*v
      if (d>5) continue
      add(halo.data,index+4*(v*225+u),alpha*16/(1+d),color)
    }
  }
}
let width, height, scale, layout
function resize() {
  const ratio = Math.min(2.5, devicePixelRatio, Math.sqrt(3200000 / (innerWidth * innerHeight)))
  width = canvas.width = Math.round(innerWidth * ratio)
  height = canvas.height = Math.round(innerHeight * ratio)
  const portrait = width/height < 1.12
  // Leave the full button targets clear, including the phone's bottom inset.
  const inset = parseFloat(getComputedStyle(document.querySelector('aside')).bottom)
  const room = Math.max(height*.25,height/2-(inset+48)*ratio)
  scale = portrait ? Math.min(height/1230,width/798,room/538) : Math.min(height/1040,width/1430)
  layout = {portrait, cx:portrait ? width/2 : width*.665,
    top:height/2-(portrait ? 307 : 464)*scale}
  night.resize(width,height)
}
resize()
addEventListener('resize', resize)


function drawTree(elapsed,rotation) {
  new Uint32Array(grains.data.buffer).fill(0xff000000)
  new Uint32Array(halo.data.buffer).fill(0xff000000)
  const ca = cos(rotation), sa = sin(rotation)
  const drop = blanket(elapsed)
  for (const group of [leaves, hem, ribbon]) {
    const band = group === ribbon
    const glow = band ? palette.gold : palette.bronze
    const edge = group === hem
    if (!band && !drop) continue
    for (let i=0; i<group.length; i++) {
      const p = group[i]
      const age = band ? elapsed-p.arrival : 0
      const depth = 1-p.t
      const frontEdge = drop*(1+p.ripple)
      const offset = band ? 0 : lift(depth,frontEdge)
      const appear = band ? fade(age/.025)
        : fade(drop/.12)*(edge ? fade((drop-.81)/.21) : fade((frontEdge-depth+.085)/.12))
      if (appear === 0) continue
      const stretch = band ? 1 : Math.max(0,1-offset/Math.max(depth,.025))
      const z = (p.z*ca - p.x*sa)*stretch
      const x = 450 + (p.x*ca + p.z*sa)*stretch
      const y = 120 + (depth-offset)*680 - z*.061 + (band ? p.dy : 0)
      const shimmer = .78 + .22*sin(elapsed*p.speed + p.phase)
      const front = band ? fade(.5-z/(65+220*(1-p.t))) : 1
      // The ends of a projected loop pack more points into each pixel.
      const density = .66+.34*Math.min(1,Math.abs(z)/(32+120*depth))
      const near = 1 - (.42+.34*fade((drop-depth+.1)/.2))*(1-front)
      const alpha = appear*shimmer*(band ? density*(near*1.14+.19*(1-fade(age/.21))) : edge ? .65 : .66)
      const energy = alpha*((band ? .62 : .44) + 1.96*p.strength)
      grain(x,y,energy,p.color)
      if (i%2 === 0) light(x,y,alpha*(band ? .88 : edge ? .58 : .47),glow)
      if (p.strength > .94) {
        if (p.strength > .983) {
          const flash = alpha*shimmer**4
          for(let d=-6; d<=6; d++) {
            const a = flash*1.42/(1+.46*d*d)
            grain(x+d,y,a,palette.pearl)
            grain(x,y+d,a,palette.pearl)
          }
          light(x,y,flash*3.2,glow)
        }
        grain(x+1,y,alpha*1.02,p.color)
        grain(x,y+1,alpha*1.02,p.color)
        grain(x+1,y+1,alpha*1.02,p.color)
        light(x,y,alpha*1.15,glow)
      }
    }
  }
  const show = Math.min(1,(elapsed-duration)/starDuration)
  if (show>0) drawStar(elapsed,show,ca,sa)
  g.putImageData(grains,0,0)
  fog.putImageData(halo,0,0)
  g.globalCompositeOperation = 'lighter'
  g.drawImage(haze,0,0,900,880)
}

function placeLetter(time) {
  const {portrait} = layout
  const move = fade((time-writingTime-.08)/1.4)
  const initial = Math.min(width*.66,height*.45)
  const final = portrait ? Math.min(width*.48,height*.245) : Math.min(width*.29,height*.37)
  const size = initial+(final-initial)*move
  const center = width*(.5 + (portrait ? 0 : -.215)*move)
  const middle = height*.5 + (portrait ? -438*scale : -height*.04)*move
  const x = center-size/2, y = middle-size*147/460
  c.save()
  c.translate(x,y)
  c.scale(size/460,size/460)
  c.globalAlpha = fade(time/.23)
  c.lineCap = c.lineJoin = 'round'
  const tip = lettering(c,reduced ? 1 : time/writingTime,portrait ? 1.4*move : 0)
  c.restore()
  return {x:x+size*tip.x/460,y:y+size*tip.y/460,center,middle}
}

function spark(x,y,power,r) {
  const glow = c.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,'#fff')
  glow.addColorStop(.105,'#fff3d6')
  glow.addColorStop(.27,'#ffcf4888')
  glow.addColorStop(1,'#ffad1600')
  c.fillStyle = glow
  c.globalAlpha = power
  c.fillRect(x-r,y-r,r*2,r*2)
}

function spiralPosition(elapsed,rotation) {
  const t = spiralAt(elapsed)
  const angle = t*tau*turns-rotation
  const r = radius*(1-t)
  return {
    x:layout.cx+scale*r*cos(angle),
    y:layout.top+scale*(800-t*rise-r*sin(angle)*.061)
  }
}

// One light moves from the gift to the ink, then follows the helix.
function leadingLight(time,letter,rotation) {
  const elapsed = time-startSpiral
  if (reduced || elapsed>duration+.18) return
  const travel = fade((time+.43)/.43)
  let x = giftOrigin.x+(letter.x-giftOrigin.x)*travel
  let y = giftOrigin.y+(letter.y-giftOrigin.y)*travel-55*scale*sin(PI*travel)
  let power = fade((time+.46)/.2)*(.95-.2*fade(time/.2))
  let size = 20-6*fade(time/.2)
  c.save()
  c.globalCompositeOperation = 'lighter'
  if (time>writingTime) {
    const t = Math.min(1,(time-writingTime)/(startSpiral-writingTime))
    const p = spiralPosition(Math.max(0,elapsed),rotation)
    x = curve(x,x+110*scale,p.x+92*scale,p.x,t)
    y = curve(y,y+20*scale,p.y-125*scale,p.y,t)
    power = (.75+.25*t)*(1-fade((elapsed-duration)/.18))
    size += 10*t
    if (elapsed>0) {
      // A short, time-sampled tail bridges frames on slower displays.
      for (let j=1;j<=12;j++) {
        const ago = j*.004
        if (elapsed<ago || elapsed-ago>duration) continue
        const q = spiralPosition(elapsed-ago,rotation)
        spark(q.x,q.y,.21*(1-j/13),scale*13)
      }
    }
  }
  spark(x,y,power,scale*size)
  c.restore()
}

function draw(time) {
  c.globalAlpha = 1
  c.fillStyle = '#000'
  c.fillRect(0,0,width,height)
  const elapsed = time-startSpiral
  const {cx,top} = layout
  const rotation = rotationAt(Math.max(0,elapsed))
  const letter = placeLetter(time)
  night.draw(c,time,elapsed,cx,top,scale,reduced,letter)
  night.snow(c,time,elapsed,reduced,false)
  if (elapsed>0) {
    drawTree(elapsed,rotation)
    c.save()
    c.translate(cx,top)
    c.scale(scale,scale)
    drawFir(elapsed,rotation)
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = 1
    c.drawImage(tree,-450,0)
    c.restore()
    night.snow(c,time,elapsed,reduced,true)
  }
  leadingLight(time,letter,rotation)
}

const byId = id => document.getElementById(id)
const gift = byId('gift'), openGift = byId('openGift')
const controls = document.querySelector('aside'), sound = byId('sound')
let openedAt = null
let giftOrigin = {x:0,y:0}
const music = soundtrack ? new Audio() : null
let volumeChange
function fadeVolume(target) {
  cancelAnimationFrame(volumeChange)
  const from = music.volume, then = performance.now()
  function change(now) {
    const t = fade((now-then)/(target ? 950 : 240))
    music.volume = from+(target-from)*t
    if (t<1) volumeChange = requestAnimationFrame(change)
    else if (!target) music.pause()
  }
  volumeChange = requestAnimationFrame(change)
}

function soundState(on) {
  sound.setAttribute('aria-pressed',String(on))
  byId('waves').setAttribute('d',on ? 'M16 9q3 3 0 6M19 6q6 6 0 12' : 'M16 10l5 5m0-5-5 5')
}
function startMusic() {
  // Keep play() inside the tap handler for mobile autoplay policies.
  cancelAnimationFrame(volumeChange)
  const offset = (performance.now()-openedAt)/1000
  music.currentTime = music.duration ? offset%music.duration : 0
  music.volume = 0
  soundState(true)
  music.play().then(() => {
    if (openedAt !== null && sound.getAttribute('aria-pressed') === 'true') fadeVolume(.86)
  }).catch(() => soundState(false))
}

function ready() {
  byId('invitation').textContent = '轻触开启'
  openGift.disabled = false
}
if (music) {
  music.loop = true
  music.preload = 'auto'
  // Some phones defer media loading until a gesture. Never trap the gift.
  const fallback = setTimeout(ready,4500)
  function loaded() {
    clearTimeout(fallback)
    ready()
  }
  music.addEventListener('canplay',loaded,{once:true})
  music.addEventListener('error',() => {
    sound.hidden = true
    loaded()
  },{once:true})
  music.src = soundtrack
  sound.hidden = false
  soundState(true)
  sound.onclick = () => {
    if (sound.getAttribute('aria-pressed') === 'true') {
      soundState(false)
      fadeVolume(0)
    } else startMusic()
  }
} else ready()

// Positions are in the parcel's 440 x 410 drawing coordinates.
function pose(id,transform,opacity) {
  const part = byId(id)
  part.setAttribute('transform',transform)
  part.style.opacity = opacity
}
function unwrap(t) {
  // The original ribbon and lid poses are expressed on a 2.1-second clock.
  if (!reduced) t *= 2.1/unwrapTime
  const part = (start,length) => fade((t-start)/length)
  byId('invitation').style.opacity = 1-part(0,.25)
  if (reduced) {
    gift.style.opacity = 1-part(0,unwrapTime)
    return
  }
  const pull = part(.08,.7), lift = part(.48,.94)
  const fold = part(.93,.85), vanish = part(1.23,.71)
  const squeeze = sin(PI*part(0,.34))
  pose('knot',`translate(0 ${-32*pull}) rotate(${48*pull} 218 140)`,1-part(.1,.35))
  for (const side of [-1,1]) {
    const reach = 1+pull*.42
    const flatten = 1-pull*.86
    const x = 218+side*(130*pull-7*squeeze), y = 140-55*sin(pull*PI)+38*pull
    pose(side<0?'leftBow':'rightBow',
      `translate(${x} ${y}) rotate(${side*pull*17}) scale(${reach} ${flatten}) translate(-218 -140)`,1-part(.37,.4))
  }
  pose('lid',`translate(${lift*84} ${-lift*192+5*squeeze}) rotate(${lift*19} 220 172)`,1-part(.84,.55))
  pose('light',`translate(0 ${-lift*42})`,part(.46,.65)*(1-part(1.12,1)))
  pose('base',`translate(0 ${36*vanish})`,1-vanish)
  pose('interior',`translate(0 ${fold*138})`,1-part(.96,.44))
  // Each lower edge stays put as its panel folds outward.
  const turn = PI*.67*fold
  const compress = cos(turn), swing = .91*sin(turn)
  const front = `translate(70 313) skewY(13) matrix(1 0 ${swing} ${compress} 0 0) skewY(-13) translate(-70 -313)`
  const side = `translate(370 303) skewY(-22.7) matrix(1 0 ${-swing} ${compress} 0 0) skewY(22.7) translate(-370 -303)`
  pose('frontPanel',front,1)
  pose('sidePanel',side,1)
  pose('tag',front+` rotate(${-24*sin(lift*PI)} 149 207)`,1-fold)
}

const motes = points(245, () => ({
  x: spread(), y: random(), phase: random()*tau, size: sample(.45,1.8)
}))
function drawGift(now,t) {
  const opening = openedAt !== null
  const progress = fade(t/unwrapTime)
  const glow = reduced ? 0 : fade((t-.27)/.32)*(1-fade((t-.58)/.85))
  const unit = Math.min(width*.76,height*.46,390*width/innerWidth)
  const cx = width/2, cy = height/2-unit*.12-24*height/innerHeight
  c.save()
  c.globalCompositeOperation = 'lighter'
  const haze = c.createRadialGradient(cx,cy,0,cx,cy,unit*.8)
  haze.addColorStop(0,'#682131')
  haze.addColorStop(.5,'#250b16')
  haze.addColorStop(1,'#000000')
  c.globalAlpha = .55*(1-progress)
  c.fillStyle = haze
  c.fillRect(0,0,width,height)
  c.fillStyle = '#ffe0d1'
  for (const p of motes) {
    const phase = p.phase+(reduced ? 0 : now*.001)
    const x = cx+unit*p.x*.92
    const y = cy+unit*((p.y-.5)*1.76+.025*sin(phase))
    const r = p.size*unit/360
    c.globalAlpha = (.29+.24*cos(phase))*(1-progress)
    c.fillRect(x,y,r,r)
    if (glow && p.size>1) {
      const travel = (t-.27)/1.45
      const px = cx+unit*(p.x*(.17+travel*.9)+.04*sin(phase*3))
      const py = cy-unit*travel*(.12+p.y*.97)
      c.globalAlpha = glow
      c.fillRect(px,py,r*1.5,r*1.5)
      if (p.size>1.54) {
        c.globalAlpha = .16*glow
        c.fillRect(px-r,py-r,r*3.5,r*3.5)
        c.globalAlpha = .45*glow
        c.fillRect(px-2*r,py,r*5,r*.48)
        c.fillRect(px,py-2*r,r*.48,r*5)
      }
    }
  }
  c.restore()
  if (opening && t<unwrapTime) unwrap(t)
}

openGift.onclick = () => {
  if (openedAt !== null) return
  const box = byId('parcel').getBoundingClientRect()
  giftOrigin = {x:(box.left+box.width/2)*width/innerWidth,
    y:(box.top+box.height*172/410)*height/innerHeight}
  openedAt = performance.now()
  gift.classList.add('opening')
  openGift.disabled = true
  if (music && !sound.hidden && sound.getAttribute('aria-pressed')==='true') startMusic()
}
byId('replay').onclick = () => {
  if (music) fadeVolume(0)
  openedAt = null
  resetInteraction()
  controls.hidden = true
  gift.hidden = false
  gift.classList.remove('opening')
  unwrap(0)
  ready()
  openGift.focus({preventScroll:true})
}

function frame(now) {
  const t = openedAt===null ? 0 : Math.max(0,(now-openedAt)/1000)
  if (t>=unwrapTime && !gift.hidden) {
    gift.hidden = true
    controls.hidden = false
  }
  if (openedAt!==null && t>=unwrapTime-.46) {
    draw(t-unwrapTime)
  } else {
    c.globalAlpha = 1
    c.fillStyle = '#000'
    c.fillRect(0,0,width,height)
  }
  if (t<unwrapTime+.58) drawGift(now,t)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
