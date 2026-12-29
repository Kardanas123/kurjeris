const mapRegions = (() => {
  const regions = mapRegionData.map(([name, color, [x, y], points]) => {
    const path = new Path2D()
    const labelEdges = []
    path.moveTo(...points[0])
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i]
      const [bx, by] = points[(i + 1) % points.length]
      path.lineTo(bx, by)
      if ((ay > y) !== (by > y)) labelEdges.push(ax + (bx - ax) * (y - ay) / (by - ay))
    }
    path.closePath()
    // Keep the centered label inside its region on narrow screens.
    const labelWidth = 1.8 * Math.min(...labelEdges.map(edge => Math.abs(edge - x)))
    return {path, color, x, y, labelWidth, label: name.toLocaleUpperCase('lt')}
  })

  function at(ctx, x, y) {
    ctx.save()
    ctx.resetTransform()
    const region = regions.find(({path}) => ctx.isPointInPath(path, x, y))
    ctx.restore()
    return region
  }

  function paint(ctx, view, width, height, hovered) {
    const {x, y, z} = view
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.scale(z, z)
    ctx.translate(-x, -y)
    ctx.lineJoin = 'round'
    for (const region of regions) {
      ctx.globalAlpha = .14
      ctx.fillStyle = region.color
      ctx.fill(region.path)
      if (hovered && region !== hovered) {
        ctx.globalAlpha = .15
        ctx.fillStyle = '#172734'
        ctx.fill(region.path)
      }
      ctx.globalAlpha = .42
      ctx.strokeStyle = region.color
      ctx.lineWidth = 1 / z
      ctx.stroke(region.path)
    }
    if (hovered) {
      ctx.globalAlpha = .8
      ctx.strokeStyle = hovered.color
      ctx.lineWidth = 2 / z
      ctx.stroke(hovered.path)
    }
    ctx.restore()

    const fade = 1 - clip((z - .17) / .16, 0, 1)
    if (fade === 0) return
    ctx.save()
    const fontSize = clip(265 * z, 9, 29)
    const font = size => '700 ' + size + 'px system-ui, sans-serif'
    ctx.letterSpacing = '.7px'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#142c40'
    ctx.strokeStyle = '#fffdf8'
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    for (const region of regions) {
      const sx = width / 2 + (region.x - x) * z
      const sy = height / 2 + (region.y - y) * z
      const maxWidth = region.labelWidth * z
      ctx.font = font(fontSize)
      ctx.font = font(fontSize * Math.min(1, maxWidth / ctx.measureText(region.label).width))
      ctx.globalAlpha = fade * (region === hovered ? .55 : .32)
      ctx.strokeText(region.label, sx, sy)
      ctx.globalAlpha = fade * (region === hovered ? .72 : hovered ? .32 : .5)
      ctx.fillText(region.label, sx, sy)
    }
    ctx.restore()
  }

  return {at, paint}
})()
