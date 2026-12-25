// Each pen stroke has matching SVG geometry and a canvas path. Only the
// stroke currently being written needs a point lookup during a frame.
function createLettering(svg) {
  const strokes = []
  let cursor = 0
  function collect(node,parent,lineStart) {
    const transform = node.transform?.baseVal.consolidate()?.matrix
    const matrix = transform ? parent.multiply(transform) : parent
    if (node.localName === 'use') {
      collect(svg.querySelector(node.getAttribute('href')),matrix,lineStart)
    } else if (node.localName === 'path') {
      // A new absolute M starts a new pen stroke, including inside a path.
      for (const d of node.getAttribute('d').trim().split(/(?=M)/)) {
        const geometry = document.createElementNS(svg.namespaceURI,'path')
        geometry.setAttribute('d',d)
        const length = geometry.getTotalLength()
        if (!length) continue
        const pointAt = distance => matrix.transformPoint(geometry.getPointAtLength(distance))
        const first = pointAt(0), last = pointAt(length)
        const previous = strokes[strokes.length-1]
        // Lift the pen briefly between strokes, with a longer crossing between lines.
        const gap = previous ? Math.hypot(first.x-previous.last.x,first.y-previous.last.y) : 0
        const lift = strokes.length===lineStart ? gap*.55 : gap*.17
        const start = cursor+lift
        const distance = length*Math.hypot(matrix.a,matrix.b)
        cursor = start+distance
        strokes.push({path:new Path2D(d),matrix,pointAt,first,last,length,start,end:cursor})
      }
    } else {
      for (const child of node.children) collect(child,matrix,lineStart)
    }
  }
  for (const group of svg.querySelectorAll('[data-line]')) {
    const lineStart = strokes.length
    const before = cursor
    collect(group,new DOMMatrix(),lineStart)
    if (lineStart===strokes.length) continue

    // Allow more time per stroke on shorter lines. Within a line
    // keep a uniform pen speed, including across transformed characters.
    const span = Math.sqrt(cursor-before)
    for (const stroke of strokes.slice(lineStart)) {
      stroke.start = before+(stroke.start-before)/span
      stroke.end = before+(stroke.end-before)/span
    }
    cursor = strokes[strokes.length-1].end
  }

  return function draw(ctx,progress,weight) {
    const time = Math.max(0,progress)*cursor
    let tip = strokes[0].first, from = 0
    for (const stroke of strokes) {
      const {matrix:m,path,first,length,start,end} = stroke
      if (time<start) {
        const t = (time-from)/(start-from)
        return {x:tip.x+(first.x-tip.x)*t,y:tip.y+(first.y-tip.y)*t}
      }
      // The tip and dash use the same distance in the stroke's local coordinates.
      const written = length*(time-start)/(end-start)
      ctx.save()
      ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f)
      ctx.strokeStyle = '#fff8f0'
      ctx.lineWidth = 4.5+weight
      if (time<end) ctx.setLineDash([written,length+1])
      ctx.stroke(path)
      ctx.restore()
      if (time<end) return stroke.pointAt(written)
      tip = stroke.last
      from = end
    }
    return tip
  }
}
