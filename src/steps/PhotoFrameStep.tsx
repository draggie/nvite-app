import React, { FC, useCallback, useEffect, useRef, useState } from 'react'
import { Button } from 'primereact/button'
import { Card } from 'primereact/card'
import { IStep } from '../interfaces/util'
import { track } from '../utils/track'

const CAPTION = 'Wesołych Świąt! 🎄'
const FALLBACK_W = 800
const FALLBACK_H = 600

// Draws the Christmas frame. Used for the live overlay and the final composite.
// Never mirrored: callers must reset any transform before calling.
const drawFrame = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const b = Math.round(Math.min(w, h) * 0.06)

    // Red outer border, green inner stripe
    ctx.fillStyle = '#c62828'
    ctx.fillRect(0, 0, w, b)
    ctx.fillRect(0, h - b, w, b)
    ctx.fillRect(0, 0, b, h)
    ctx.fillRect(w - b, 0, b, h)
    const s = Math.round(b / 3)
    ctx.strokeStyle = '#2e7d32'
    ctx.lineWidth = s
    ctx.strokeRect(b - s / 2, b - s / 2, w - 2 * b + s, h - 2 * b + s)

    // Snow dots: deterministic pseudo-random so every draw looks the same
    let seed = 42
    const rnd = () => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    for (let i = 0; i < 60; i++) {
        ctx.beginPath()
        ctx.arc(rnd() * w, rnd() * h, 1.5 + rnd() * (b / 6), 0, Math.PI * 2)
        ctx.fill()
    }

    // Emoji corners
    const fs = Math.round(b * 1.6)
    ctx.font = `${fs}px serif`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    const o = fs * 0.6
    ctx.fillText('🎄', o, o)
    ctx.fillText('🎅', w - o, o)
    ctx.fillText('❄️', o, h - o)
    ctx.fillText('🎁', w - o, h - o)

    // Caption
    const cfs = Math.round(Math.min(w, h) * 0.07)
    ctx.font = `bold ${cfs}px sans-serif`
    ctx.lineWidth = Math.max(2, cfs / 8)
    ctx.strokeStyle = '#c62828'
    ctx.fillStyle = '#ffffff'
    ctx.strokeText(CAPTION, w / 2, h - b - cfs)
    ctx.fillText(CAPTION, w / 2, h - b - cfs)
}

type Mode = 'starting' | 'camera' | 'fallback' | 'captured'

export const PhotoFrameStep: FC<IStep> = ({ onNext }) => {
    const [mode, setMode] = useState<Mode>('starting')
    const [dims, setDims] = useState({ w: 640, h: 480 })
    const [photo, setPhoto] = useState<string | null>(null)
    const videoRef = useRef<HTMLVideoElement>(null)
    const overlayRef = useRef<HTMLCanvasElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const aliveRef = useRef(true)
    const cameraFailedRef = useRef(false)

    const stopStream = useCallback(() => {
        streamRef.current?.getTracks().forEach(t => t.stop())
        streamRef.current = null
    }, [])

    const startCamera = useCallback(async () => {
        setMode('starting')
        setPhoto(null)
        if (!navigator.mediaDevices?.getUserMedia) {
            cameraFailedRef.current = true
            setMode('fallback')
            return
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
            if (!aliveRef.current) {
                stream.getTracks().forEach(t => t.stop())
                return
            }
            stopStream()
            streamRef.current = stream
            const video = videoRef.current
            if (!video) {
                stopStream()
                return
            }
            video.srcObject = stream
            video.play().catch(() => undefined) // autoPlay covers it; ignore autoplay rejections
            // Show the video right away: some phones never load a hidden video, so waiting
            // for its metadata before showing it can wait forever.
            setMode('camera')
        } catch (e) {
            track('PHOTO_CAMERA_FAILED', String(e))
            if (!aliveRef.current) return
            cameraFailedRef.current = true
            setMode('fallback')
        }
    }, [stopStream])

    useEffect(() => {
        aliveRef.current = true
        startCamera()
        return () => {
            aliveRef.current = false
            stopStream()
        }
    }, [startCamera, stopStream])

    // Live overlay
    useEffect(() => {
        const canvas = overlayRef.current
        const ctx = canvas?.getContext('2d')
        if (mode === 'camera' && canvas && ctx) drawFrame(ctx, canvas.width, canvas.height)
    }, [mode, dims])

    const handleMetadata = () => {
        const v = videoRef.current
        if (!v || !v.videoWidth || !v.videoHeight) return
        setDims({ w: v.videoWidth, h: v.videoHeight })
    }

    const capture = () => {
        const v = videoRef.current
        if (!v || !v.videoWidth) return
        const w = v.videoWidth
        const h = v.videoHeight
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.save()
        ctx.translate(w, 0)
        ctx.scale(-1, 1) // mirror like the preview
        ctx.drawImage(v, 0, 0, w, h)
        ctx.restore()
        drawFrame(ctx, w, h)
        stopStream()
        setPhoto(canvas.toDataURL('image/png'))
        setMode('captured')
    }

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        const url = URL.createObjectURL(file)
        const img = new Image()
        img.onload = () => {
            URL.revokeObjectURL(url)
            if (!aliveRef.current) return
            const canvas = document.createElement('canvas')
            canvas.width = FALLBACK_W
            canvas.height = FALLBACK_H
            const ctx = canvas.getContext('2d')
            if (!ctx) return
            // cover-fit
            const scale = Math.max(FALLBACK_W / img.width, FALLBACK_H / img.height)
            const dw = img.width * scale
            const dh = img.height * scale
            ctx.drawImage(img, (FALLBACK_W - dw) / 2, (FALLBACK_H - dh) / 2, dw, dh)
            drawFrame(ctx, FALLBACK_W, FALLBACK_H)
            stopStream()
            setPhoto(canvas.toDataURL('image/png'))
            setMode('captured')
        }
        img.onerror = () => {
            URL.revokeObjectURL(url)
            track('PHOTO_FILE_FAILED', file.type)
            cameraFailedRef.current = true
            stopStream()
            setMode('fallback')
        }
        img.src = url
    }

    const retry = () => {
        if (cameraFailedRef.current) {
            setPhoto(null)
            setMode('fallback')
        } else {
            startCamera()
        }
    }

    const fileInput = (
        <input ref={fileRef} type='file' accept='image/*' capture='user' onChange={handleFile} style={{ display: 'none' }} />
    )
    const pickButton = (label: string, primary: boolean) => (
        <Button
            label={label}
            icon='pi pi-image'
            severity={primary ? undefined : 'secondary'}
            outlined={!primary}
            onClick={() => fileRef.current?.click()}
        />
    )
    const buttonRow: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center', marginTop: '1rem' }
    const media: React.CSSProperties = { width: '100%', height: 'auto', display: 'block' }

    const showVideo = mode === 'starting' || mode === 'camera'

    return (
        <Card title='Świąteczne zdjęcie' style={{ textAlign: 'center', width: '90%' }}>
            {fileInput}
            {showVideo && (
                <>
                    {mode === 'starting' && (
                        <>
                            <p>Włączam kamerę... (zezwól na dostęp, nie gryzie)</p>
                            {/* never a dead end if the camera prompt hangs or metadata never arrives */}
                            <div style={buttonRow}>{pickButton('albo wybierz plik', false)}</div>
                        </>
                    )}
                    <div
                        style={{
                            position: 'relative',
                            width: '100%',
                            aspectRatio: `${dims.w} / ${dims.h}`,
                            display: mode === 'camera' ? 'block' : 'none',
                        }}
                    >
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            onLoadedMetadata={handleMetadata}
                            style={{ ...media, transform: 'scaleX(-1)' }}
                        />
                        <canvas
                            ref={overlayRef}
                            width={dims.w}
                            height={dims.h}
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                        />
                    </div>
                    {mode === 'camera' && (
                        <div style={buttonRow}>
                            <Button label='Zrób zdjęcie' icon='pi pi-camera' onClick={capture} />
                            {pickButton('albo wybierz plik', false)}
                        </div>
                    )}
                </>
            )}
            {mode === 'fallback' && (
                <>
                    <p>Kamera nie chce współpracować, więc wybierz zdjęcie z galerii albo zrób je aparatem.</p>
                    <div style={buttonRow}>{pickButton('Wybierz zdjęcie', true)}</div>
                </>
            )}
            {mode === 'captured' && photo && (
                <>
                    <img src={photo} alt='Świąteczne zdjęcie w ramce' style={media} />
                    <div style={buttonRow}>
                        <a href={photo} download='swiateczne-zdjecie.png' style={{ textDecoration: 'none' }}>
                            <Button label='Pobierz' icon='pi pi-download' outlined />
                        </a>
                        <Button label='Jeszcze raz' icon='pi pi-refresh' severity='secondary' outlined onClick={retry} />
                        <Button label='Dalej' icon='pi pi-arrow-right' onClick={onNext} />
                    </div>
                </>
            )}
            {/* Always a way out: nobody may lose their result because a camera or file picker misbehaves */}
            {mode !== 'captured' && (
                <div style={buttonRow}>
                    <Button
                        label='Nie dziś, pomiń zdjęcie'
                        text
                        onClick={() => {
                            track('PHOTO_SKIPPED', mode)
                            onNext()
                        }}
                    />
                </div>
            )}
        </Card>
    )
}
