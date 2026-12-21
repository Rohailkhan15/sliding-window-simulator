import { CanvasTexture, SRGBColorSpace } from 'three'

/**
 * Text drawn onto a canvas, then used as a sprite texture. This avoids drei's
 * <Text>, which fetches a font from a CDN at runtime and would leave every
 * label blank on an offline lab machine.
 */

interface LabelStyle {
  color: string
  /** Pill background; omit for bare text. */
  bg?: string
  border?: string
  weight?: number
}

interface LabelTexture {
  texture: CanvasTexture
  aspect: number
}

const PX = 96 // canvas text size; sprites are scaled in world units, so this only sets sharpness
const cache = new Map<string, LabelTexture>()

function makeTexture(text: string, style: LabelStyle): LabelTexture {
  const font = `${style.weight ?? 800} ${PX}px system-ui, "Segoe UI", Roboto, sans-serif`
  const measure = document.createElement('canvas').getContext('2d')
  if (!measure) throw new Error('2D canvas unavailable')
  measure.font = font
  const padX = style.bg ? PX * 0.45 : PX * 0.1
  const w = Math.ceil(measure.measureText(text).width + padX * 2)
  const h = Math.ceil(PX * 1.35)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  if (style.bg) {
    const r = h / 2
    ctx.beginPath()
    ctx.roundRect(4, 4, w - 8, h - 8, r - 4)
    ctx.fillStyle = style.bg
    ctx.fill()
    if (style.border) {
      ctx.lineWidth = 8
      ctx.strokeStyle = style.border
      ctx.stroke()
    }
  }
  ctx.font = font
  ctx.fillStyle = style.color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, h / 2 + PX * 0.04)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return { texture, aspect: w / h }
}

function labelTexture(text: string, style: LabelStyle): LabelTexture {
  const key = `${text}|${style.color}|${style.bg ?? ''}|${style.border ?? ''}|${style.weight ?? 800}`
  let hit = cache.get(key)
  if (!hit) {
    hit = makeTexture(text, style)
    cache.set(key, hit)
  }
  return hit
}

interface LabelProps extends LabelStyle {
  text: string
  /** Height in world units. */
  height: number
  position?: [number, number, number]
  opacity?: number
  /** Draw over geometry, so a number is never hidden behind its own packet. */
  onTop?: boolean
}

export function Label({ text, height, position, opacity = 1, onTop = true, ...style }: LabelProps) {
  const { texture, aspect } = labelTexture(text, style)
  return (
    <sprite position={position} scale={[height * aspect, height, 1]} renderOrder={onTop ? 10 : 0}>
      <spriteMaterial map={texture} transparent opacity={opacity} depthTest={!onTop} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}
