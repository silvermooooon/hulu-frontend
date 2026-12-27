import { createLake } from './water'

type WaterTargets = {
  surface: HTMLCanvasElement
  map: SVGFEImageElement
  mask: SVGImageElement
  lens: SVGFEDisplacementMapElement
}

export function prepareWater(origin:{x:number; y:number}, {surface,map,mask,lens}:WaterTargets) {
  const width = window.innerWidth, height = window.innerHeight
  const lake = createLake({...origin,width,height,phase:Math.random()*Math.PI*2})
  const displacement = texture(lake.displacement)
  const wash = texture(lake.mask)
  const highlights = texture(lake.reflections,surface)
  lens.scale.baseVal = lake.depth
  for (const image of [map,mask]) {
    image.setAttribute('width',String(width))
    image.setAttribute('height',String(height))
  }

  return {paint,revealed}

  function revealed(x:number,y:number) {
    const col = Math.floor(x*lake.width/width)
    const row = Math.floor(y*lake.height/height)
    return lake.mask[(row*lake.width+col)*4+3]===255
  }

  function paint(progress:number) {
    const maskChanged = lake.draw(progress)
    // Highlights stay visible even when a browser cannot refract the backdrop.
    highlights.paint()
    map.setAttribute('href',displacement.url())
    if (maskChanged) mask.setAttribute('href',wash.url())
  }

  function texture(pixels:Uint8ClampedArray<ArrayBuffer>,canvas=document.createElement('canvas')) {
    canvas.width = lake.width
    canvas.height = lake.height
    const context = canvas.getContext('2d',{willReadFrequently:true})!
    const image = new ImageData(pixels,lake.width,lake.height)
    const paint = ()=>context.putImageData(image,0,0)
    return {
      paint,
      url() {
        paint()
        return canvas.toDataURL()
      },
    }
  }
}
