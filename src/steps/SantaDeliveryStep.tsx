import React, { useEffect, useRef, useState } from 'react'
import { Card } from 'primereact/card'
import { IStep } from '../interfaces/util'
import { Box, hits, obstacleSpeed } from './santaGame'

const W = 360
const H = 480
const SANTA = 40
const SANTA_HIT = SANTA * 0.7
const OB = 36
const OB_HIT = OB * 0.7
const START = { x: W / 2, y: 435 } // santa center
const SANTA_SPEED = 150 // px/s
const CHIMNEY: Box = { x: 150, y: 10, w: 60, h: 40 }
// safe strip y 50..100 and start zone y>370 contain no obstacles
const ROWS = [
    { y: 125, speed: 55, dir: 1, kind: 'grinch' },
    { y: 185, speed: 70, dir: -1, kind: 'ball' },
    { y: 245, speed: 60, dir: 1, kind: 'grinch' },
    { y: 305, speed: 80, dir: -1, kind: 'ball' },
] as const
const PER_ROW = 3
const SPACING = (W + OB) / PER_ROW

const TAUNTS = [
    'Grinch się śmieje. Ty nie.',
    'Śnieżka prosto w czapkę!',
    'Mikołaj płacze, renifery też.',
    'Spróbuj jeszcze raz, prezent nie ucieknie.',
    'Komin jest tam, na górze. Naprawdę.',
    'Nawet babcia by już przeszła.',
    'Ho ho... ała.',
]

const loadImg = (src: string) => {
    const img = new Image()
    img.src = src
    return img
}
const ready = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0

export const SantaDeliveryStep: React.FC<IStep> = ({ onNext }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const doneRef = useRef(false)
    const [failures, setFailures] = useState(0)
    const [taunt, setTaunt] = useState('Zanieś prezent do komina. Przeciągnij Mikołaja palcem lub użyj strzałek.')

    useEffect(() => {
        const canvas = canvasRef.current!
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const dpr = window.devicePixelRatio || 1
        canvas.width = W * dpr
        canvas.height = H * dpr
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        const imgs = {
            santa: loadImg('/santa.png'),
            gift: loadImg('/gift.png'),
            grinch: loadImg('/grinch.jpg'),
            ball: loadImg('/ball.png'),
        }
        const pos = { ...START }
        let target: { x: number; y: number } | null = null
        const keys = new Set<string>()
        let invuln = 0.8
        let fails = 0
        let won = false
        let winTimer: ReturnType<typeof setTimeout> | undefined
        let raf = 0
        let last = performance.now()
        let t = 0
        const offsets = ROWS.map((_, i) => i * 40)

        const toLogical = (e: PointerEvent) => {
            const r = canvas.getBoundingClientRect()
            return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }
        }
        const onDown = (e: PointerEvent) => {
            canvas.setPointerCapture(e.pointerId)
            target = toLogical(e)
        }
        const onMove = (e: PointerEvent) => {
            if (canvas.hasPointerCapture(e.pointerId)) target = toLogical(e)
        }
        const onKey = (e: KeyboardEvent) => {
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            if (e.type === 'keydown') keys.add(e.key)
            else keys.delete(e.key)
        }
        canvas.addEventListener('pointerdown', onDown)
        canvas.addEventListener('pointermove', onMove)
        window.addEventListener('keydown', onKey)
        window.addEventListener('keyup', onKey)

        const sprite = (img: HTMLImageElement, cx: number, cy: number, w: number, h: number, fallback: string, round = false) => {
            ctx.save()
            if (ready(img)) {
                if (round) {
                    ctx.beginPath()
                    ctx.arc(cx, cy, w / 2, 0, Math.PI * 2)
                    ctx.clip()
                }
                ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h)
            } else {
                ctx.fillStyle = fallback
                ctx.beginPath()
                ctx.arc(cx, cy, w / 2, 0, Math.PI * 2)
                ctx.fill()
            }
            ctx.restore()
            if (round && ready(img)) {
                ctx.strokeStyle = '#2e7d32'
                ctx.lineWidth = 2
                ctx.beginPath()
                ctx.arc(cx, cy, w / 2, 0, Math.PI * 2)
                ctx.stroke()
            }
        }

        const obstacleX = (row: number, i: number) => {
            const r = ROWS[row]
            const span = W + OB
            let x = (offsets[row] + i * SPACING) % span
            if (x < 0) x += span
            return (r.dir === 1 ? x : span - x) - OB // left edge, wraps off-screen
        }

        const frame = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.05)
            last = now
            t += dt
            const mult = obstacleSpeed(fails)
            ROWS.forEach((r, i) => (offsets[i] += r.speed * mult * dt))

            if (!won) {
                let dx = 0
                let dy = 0
                if (keys.size) {
                    target = null
                    dx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)
                    dy = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)
                    const len = Math.hypot(dx, dy) || 1
                    pos.x += (dx / len) * SANTA_SPEED * dt
                    pos.y += (dy / len) * SANTA_SPEED * dt
                } else if (target) {
                    dx = target.x - pos.x
                    dy = target.y - pos.y
                    const dist = Math.hypot(dx, dy)
                    const step = SANTA_SPEED * dt
                    if (dist <= step) {
                        pos.x = target.x
                        pos.y = target.y
                        target = null
                    } else {
                        pos.x += (dx / dist) * step
                        pos.y += (dy / dist) * step
                    }
                }
                pos.x = Math.min(W - SANTA / 2, Math.max(SANTA / 2, pos.x))
                pos.y = Math.min(H - SANTA / 2, Math.max(SANTA / 2, pos.y))
                invuln = Math.max(0, invuln - dt)

                const sb: Box = { x: pos.x - SANTA_HIT / 2, y: pos.y - SANTA_HIT / 2, w: SANTA_HIT, h: SANTA_HIT }
                if (hits(sb, CHIMNEY)) {
                    won = true
                    if (!doneRef.current) {
                        doneRef.current = true
                        setTaunt('Prezent dostarczony! Ho ho ho!')
                        winTimer = setTimeout(onNext, 1200)
                    }
                } else if (invuln === 0) {
                    const hit = ROWS.some((r, ri) => {
                        const oy = r.y - OB_HIT / 2
                        for (let i = 0; i < PER_ROW; i++) {
                            const ox = obstacleX(ri, i) + (OB - OB_HIT) / 2
                            if (hits(sb, { x: ox, y: oy, w: OB_HIT, h: OB_HIT })) return true
                        }
                        return false
                    })
                    if (hit) {
                        fails += 1
                        pos.x = START.x
                        pos.y = START.y
                        target = null
                        invuln = 1
                        setFailures(fails)
                        setTaunt(TAUNTS[Math.floor(Math.random() * TAUNTS.length)])
                    }
                }
            }

            // draw
            const sky = ctx.createLinearGradient(0, 0, 0, H)
            sky.addColorStop(0, '#0b1d3a')
            sky.addColorStop(1, '#2b4a78')
            ctx.fillStyle = sky
            ctx.fillRect(0, 0, W, H)
            ctx.fillStyle = 'rgba(255,255,255,0.8)'
            for (let i = 0; i < 30; i++) {
                const sx = (i * 97) % W
                const sy = (i * 53 + t * (15 + (i % 4) * 6)) % H
                ctx.fillRect(sx, sy, 2, 2)
            }
            // roof + chimney
            ctx.fillStyle = '#5d4037'
            ctx.fillRect(0, 0, W, 54)
            ctx.fillStyle = '#eceff1'
            ctx.fillRect(0, 0, W, 8)
            ctx.fillStyle = '#b23a2e'
            ctx.fillRect(CHIMNEY.x, CHIMNEY.y, CHIMNEY.w, CHIMNEY.h)
            ctx.fillStyle = '#111'
            ctx.fillRect(CHIMNEY.x + 8, CHIMNEY.y + 4, CHIMNEY.w - 16, 10)
            // ground
            ctx.fillStyle = '#eceff1'
            ctx.fillRect(0, 375, W, H - 375)
            ROWS.forEach((r, ri) => {
                ctx.fillStyle = 'rgba(255,255,255,0.08)'
                ctx.fillRect(0, r.y - 28, W, 56)
                for (let i = 0; i < PER_ROW; i++) {
                    const cx = obstacleX(ri, i) + OB / 2
                    if (r.kind === 'grinch') sprite(imgs.grinch, cx, r.y, OB, OB, '#43a047', true)
                    else sprite(imgs.ball, cx, r.y, OB, OB, '#cfd8dc', true) // clipped: ball.png has a white box around it
                }
            })
            // santa (blinks while invulnerable)
            if (invuln === 0 || Math.floor(t * 10) % 2 === 0) {
                sprite(imgs.santa, pos.x, pos.y, SANTA, SANTA, '#d32f2f')
                sprite(imgs.gift, pos.x + 12, pos.y + 10, 20, 20, '#ffca28')
            }
            raf = requestAnimationFrame(frame)
        }
        raf = requestAnimationFrame(frame)

        return () => {
            cancelAnimationFrame(raf)
            if (winTimer) clearTimeout(winTimer)
            canvas.removeEventListener('pointerdown', onDown)
            canvas.removeEventListener('pointermove', onMove)
            window.removeEventListener('keydown', onKey)
            window.removeEventListener('keyup', onKey)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <Card className='p-mb-3' style={{ textAlign: 'center', width: '90%' }}>
            <h2>Dostawa prezentu</h2>
            <canvas
                ref={canvasRef}
                style={{ width: '100%', maxWidth: 480, height: 'auto', aspectRatio: `${W} / ${H}`, touchAction: 'none', borderRadius: 8 }}
            />
            <p style={{ marginTop: 10 }}>{taunt}</p>
            <p>Wpadki: {failures}</p>
        </Card>
    )
}
