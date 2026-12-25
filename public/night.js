// The distant sky is painted once per viewport size.
// The aurora, meteors, nearby flakes and twinkling stars move independently.
function createNight(duration,fade) {
  const sky = document.createElement('canvas')
  const bg = sky.getContext('2d', {alpha:false})
  let stars, flakes, unit, w, h, portrait
  const tau = Math.PI*2

  function glow(color, rays=false) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 96
    const g = tile.getContext('2d')
    const gradient = g.createRadialGradient(48,48,0,48,48,48)
    gradient.addColorStop(0,color)
    gradient.addColorStop(.2,color+'96')
    gradient.addColorStop(.54,color+'32')
    gradient.addColorStop(1,color+'00')
    g.fillStyle = gradient
    g.fillRect(0,0,96,96)
    if (rays) {
      g.translate(48,48)
      g.fillStyle = '#fffaf1'
      for (let i=0;i<4;i++) {
        g.rotate(Math.PI/2)
        g.beginPath()
        g.moveTo(-6,0)
        g.quadraticCurveTo(-1,-5,0,i%2 ? -46 : -30)
        g.quadraticCurveTo(1,-5,6,0)
        g.fill()
      }
    }
    return tile
  }
  const silver = glow('#acccff',true), honey = glow('#ffcca6',true)
  const indigo = glow('#435888'), lilac = glow('#a5678d')
  const flurry = glow('#e6edff'), rose = glow('#ff92ad'), gold = glow('#ffce45')

  // Paint the folds once. Overlapping rays brighten the places where the
  // curtain doubles back. The two layers drift independently in the sky.
  function curtain(low,high,phase) {
    const sheet = document.createElement('canvas')
    sheet.width = 960
    sheet.height = 340
    const brush = sheet.getContext('2d')
    const ray = document.createElement('canvas')
    ray.width = 2
    ray.height = 160
    const pen = ray.getContext('2d')
    const band = pen.createLinearGradient(0,0,0,160)
    band.addColorStop(0,high+'00')
    band.addColorStop(.44,high+'2a')
    band.addColorStop(.69,high+'85')
    band.addColorStop(.84,low+'ef')
    band.addColorStop(.94,low+'24')
    band.addColorStop(1,low+'00')
    pen.fillStyle = band
    pen.fillRect(0,0,2,160)
    brush.globalCompositeOperation = 'lighter'
    const {sin,cos} = Math
    for (let i=0;i<2400;i++) {
      const t = i/2400
      const u = tau*t+phase
      const x = 960*t+12*sin(5*u)+3*sin(12*u)
      const y = 163+59*cos(u)+24*sin(3*u)+14*sin(5*u+.7)+4*cos(12*u)
      const height = 164+42*sin(2*u)+20*cos(7*u)+13*sin(31*u)
      const shimmer = .74+.11*cos(43*u)+.09*sin(129*u)+.06*sin(293*u)
      brush.globalAlpha = (.11+.045*sin(3*u))*shimmer
      brush.setTransform(1,0,(x-480)/1140,1,x,y)
      brush.drawImage(ray,-1.5,-height*.84,3,height)
    }
    // Let the rays disappear before the top edge of the moving layer.
    brush.resetTransform()
    brush.globalAlpha = 1
    brush.globalCompositeOperation = 'destination-in'
    const edge = brush.createLinearGradient(0,0,0,60)
    edge.addColorStop(0,'#0000')
    edge.addColorStop(1,'#000')
    brush.fillStyle = edge
    brush.fillRect(0,0,sheet.width,sheet.height)
    return sheet
  }
  const northernLights = curtain('#68bba7','#8471c6',.35)
  const afterglow = curtain('#cc89b8','#756eae',-.24)

  // Start in the open sky after the foliage settles. Vary the intervals,
  // direction and length without changing the sequence on replay.
  const meteors = [
    {at:0,  seconds:1.22, x:.55, mobile:.29, y:.06,  dx:-222, dy:110, light:honey},
    {at:7,  seconds:1.04, x:.79, mobile:.74, y:.24,  dx:156,  dy:102, light:silver},
    {at:18, seconds:1.32, x:.18, mobile:.28, y:.31,  dx:-234, dy:95,  light:silver},
    {at:27, seconds:.96,  x:.95, mobile:.98, y:.055, dx:-162, dy:92,  light:honey}
  ]
  function shootingStars(ctx,age) {
    if (age<0) return
    const time = age%40
    for (const star of meteors) {
      const t = (time-star.at)/star.seconds
      if (t<=0 || t>=1) continue
      const distance = Math.min(unit,w*(portrait ? .00145 : .00108))
      const dx = star.dx*distance, dy = star.dy*distance
      const x = (portrait ? star.mobile : star.x)*w+dx*t
      const y = star.y*h+dy*t
      const alpha = .65*fade(t/.32)*fade((1-t)/.58)
      const length = .42*fade(t/.42)*fade((1-t)/.35)
      const tail = ctx.createLinearGradient(x,y,x-dx*length,y-dy*length)
      tail.addColorStop(0,'#fff6ea')
      tail.addColorStop(.35,'#ffdfdf88')
      tail.addColorStop(1,'#ffc6dc00')
      ctx.globalAlpha = alpha
      ctx.strokeStyle = tail
      ctx.lineWidth = Math.max(1,unit*1.2)
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x-dx*length,y-dy*length)
      ctx.stroke()
      paint(ctx,star.light,x,y,unit*7,alpha)
    }
  }

  function resize(width,height) {
    w = width
    h = height
    portrait = w/h<1.12
    unit = Math.min(h/760,w/435)
    // Stable coordinates keep the sky from jumping when Safari's toolbar moves.
    let seed = 241225
    const rand = () => (seed=seed*16807%2147483647)/2147483647
    const scatter = () => rand()+rand()+rand()-1.5
    const area = Math.min(1.6,Math.max(.55,w/h))
    const arc = x => .09 + .55*(x-.68)**2 + .11*(1-x)
    stars = Array.from({length:Math.round(210*area)},(_,i)=>{
      const x = rand()
      // Spread the brightest points along both margins on narrow screens.
      const sx = portrait && i%32===16 && x>.38 ? .64+x*.42 : x
      return {x:sx, y: i%3 ? rand()*.81 : arc(x)+scatter()*.15,
        phase:rand()*tau, rate:.45+rand()*1.2,
        size: .6+rand()**4*1.7, sprite:i%16 ? null : rand()<.5 ? silver : honey}
    })
    flakes = Array.from({length:Math.round(134*area)},()=>{
      const z = rand()**2
      return {x:rand(),y:rand(),z,phase:rand()*tau,speed:(.52+rand()*.6)*(.016+.05*z)}
    })

    sky.width = w
    sky.height = h
    bg.fillStyle = '#010106'
    bg.fillRect(0,0,w,h)
    bg.globalCompositeOperation = 'lighter'
    function mist(x,y,rx,ry,color,alpha) {
      bg.save()
      bg.translate(x*w,y*h)
      bg.scale(rx*w,ry*h)
      bg.globalAlpha = alpha
      const gradient = bg.createRadialGradient(0,0,0,0,0,1)
      gradient.addColorStop(0,color)
      gradient.addColorStop(1,color+'00')
      bg.fillStyle = gradient
      bg.fillRect(-1,-1,2,2)
      bg.restore()
    }
    mist(.25,.78,.76,.55,'#283454',.39)
    mist(.84,.77,.65,.46,'#45243f',.39)
    for (let i=0;i<65;i++) {
      const x = rand(), y = arc(x)+scatter()*.11
      const rx = (.045+rand()*.13)*w, ry = (.04+rand()*.13)*h
      bg.globalAlpha = .032
      bg.drawImage(i%3 ? indigo : lilac,x*w-rx,y*h-ry,2*rx,2*ry)
    }
    for (let i=0;i<2200*area;i++) {
      const x=rand(), y=i%3 ? arc(x)+scatter()*(.05+rand()*.23) : rand()*.83
      const r = Math.max(.75,unit*(.34+rand()**5*.95))
      bg.globalAlpha = .08+rand()**2*.45
      bg.fillStyle = i%4 ? '#d1dfff' : '#ffe2cf'
      bg.fillRect(x*w,y*h,r,r)
    }

    // Let the sky fade softly to black below the tree.
    bg.globalCompositeOperation = 'source-over'
    bg.globalAlpha = 1
    const nightfall = bg.createLinearGradient(0,h*.68,0,h*.965)
    nightfall.addColorStop(0,'#0000')
    nightfall.addColorStop(.8,'#000e')
    nightfall.addColorStop(1,'#000')
    bg.fillStyle = nightfall
    bg.fillRect(0,0,w,h)
  }

  function paint(ctx,image,x,y,r,opacity) {
    ctx.globalAlpha = opacity
    ctx.drawImage(image,x-r,y-r,2*r,2*r)
  }
  function draw(ctx,time,elapsed,cx,top,scale,reduced,letter) {
    const rise = fade(elapsed/duration)
    const visibility = fade(time/2)*(.32+.68*rise)
    const t = reduced ? 0 : time
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = visibility
    ctx.drawImage(sky,0,0)
    const aurora = fade(elapsed/(duration+1.7))
    if (aurora>0) {
      ctx.globalAlpha = .155*aurora
      ctx.drawImage(northernLights,w*(-.08+.038*Math.sin(t*.13)),h*(.043+.018*Math.sin(t*.21)),w*1.16,h*.49)
      ctx.globalAlpha = .16*aurora
      ctx.drawImage(afterglow,w*(-.08+.048*Math.cos(t*.11)),h*(.018+.024*Math.cos(t*.16)),w*1.16,h*.48)
    }
    if (!reduced) shootingStars(ctx,elapsed-duration-2.7)
    for (const s of stars) {
      // Reserve a quiet area around the handwritten lines.
      const dim = fade((Math.hypot(s.x*w-letter.center,(s.y*h-letter.middle)*1.4)/scale-160)/240)
      const sparkle = .5+.5*Math.sin(s.phase+t*s.rate)
      const a = visibility*dim*(.24+.65*sparkle)
      const x = w*s.x, y = h*s.y
      const r = Math.max(1,unit*s.size)
      if (s.sprite) paint(ctx,s.sprite,x,y,unit*(4.5+sparkle*6.5),a*.89)
      ctx.globalAlpha = a
      ctx.fillStyle = '#fff5eb'
      ctx.fillRect(x-r/2,y-r/2,r,r)
    }
    paint(ctx,rose,cx,top+480*scale,510*scale,rise*.067)
    paint(ctx,gold,cx,top+75*scale,112*scale,fade((elapsed-duration)/.85)*(.145+.022*Math.sin(t*2.5)))
    ctx.restore()
  }

  function snow(ctx,time,elapsed,reduced,foreground) {
    const visibility = fade(time/2)*(.14+.86*fade(elapsed/4))
    const t = reduced ? 0 : time
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = '#fbf5ff'
    for (const f of flakes) {
      if ((f.z>.72) !== foreground) continue
      const sway = Math.sin(t*.46+f.phase)+.6*Math.sin(t*.2+f.y*5)
      const x = f.x*w+unit*(6+21*f.z)*sway
      const y = ((f.y+t*f.speed)%1.08-.04)*h
      const alpha = visibility*(.43+.19*Math.sin(t+f.phase))*(foreground ? fade(elapsed/2) : 1)
      const r = Math.max(1,unit*(.92+f.z*1.94))
      if (f.z>.84) paint(ctx,flurry,x,y,3.4*r,alpha*.54)
      else {
        ctx.globalAlpha = alpha
        ctx.fillRect(x,y,r,r)
      }
    }
    ctx.restore()
  }
  return {resize,draw,snow}
}
