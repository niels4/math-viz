export type PlotFunc = {
  xOffset: number
  xScale: number
  yOffset: number
  yScale: number
  func: (x: number) => number
}

export type XExtent = {
  minX: number
  maxX: number
}

export type ViewState = {
  zoom: number
  panX: number
  panY: number
}

export type DragSample = {
  x: number
  y: number
  t: number
}

export type DragState = {
  lastX: number
  lastY: number
  samples: DragSample[]
}

export type PointerPoint = {
  x: number
  y: number
}

export type PinchState = {
  lastDist: number
  lastMidX: number
  lastMidY: number
}

export type Velocity = {
  vx: number
  vy: number
}
