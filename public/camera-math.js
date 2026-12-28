// One implementation for the static examples, interactive controls and tests.
;(function (scope) {
  function field(angle, axis, aspect, height) {
    const half = Math.tan(angle * Math.PI / 360)
    const vertical = axis === 'diagonal' ? half / Math.hypot(1, aspect)
      : axis === 'horizontal' ? half / aspect : half
    const distance = height / (2 * vertical)
    return { distance, width: aspect * height, verticalAngle: 360 * Math.atan(vertical) / Math.PI }
  }
  function measured(testDistance, visibleHeight, targetHeight) {
    return testDistance * targetHeight / visibleHeight
  }
  // A displayed whole percent cannot generally identify a single integer count.
  // Use integer arithmetic for both boundaries, with half values rounded up.
  function countRange(total, usable, pct) {
    const candidates = []
    for (let n = 0; n <= usable; n++) {
      if (200 * n >= (2 * pct - 1) * total && 200 * n < (2 * pct + 1) * total) candidates.push(n)
    }
    if (!candidates.length) throw Error('No possible count for this percentage')
    return [candidates[0], candidates[candidates.length - 1]]
  }
  // Draw a side elevation with the same scale on both axes. Fit the complete lens cone.
  function sketch(distance,height) {
    const scale=Math.min(268/distance,124/height)
    const span=height*scale
    const length=distance*scale
    const lens=175-length/2
    const edge=lens+length
    const n=v=>Number(v.toFixed(3))
    return {
      lens:'translate('+n(lens)+' 77)',
      triangle:[n(lens)+',77',n(edge)+','+n(77-span/2),n(edge)+','+n(77+span/2)].join(' '),
      plumb:'M'+n(edge)+' '+n(77-span/2)+'V'+n(77+span/2),
      centre:'M'+n(lens)+' 77H'+n(edge),
      range:'M'+n(lens)+' 151v10m0 -5H'+n(edge)+'m0 -5v10'
    }
  }
  const api = { field, measured, countRange, sketch }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else scope.deskGeometry = api
})(globalThis)
