import { FC, PointerEvent, useRef, useState } from 'react'
import { Button } from 'primereact/button'
import { randomPosition } from './teleport'

interface ITeleportingButtonProps {
    maxTeleports: number
    onPress: () => void
}
export const TeleportingButton: FC<ITeleportingButtonProps> = ({ maxTeleports, onPress }) => {
    const [teleportsRemaining, setTeleportsRemaining] = useState(maxTeleports)
    const [position, setPosition] = useState<{ top: number | string; left: number | string }>({
        top: '18%',
        left: '49%',
    })
    const ref = useRef<Button>(null)
    // PrimeReact types the ref as the Button class, but at runtime it is the <button> element.
    const jumpedOnDown = useRef(false)

    const jump = (): boolean => {
        if (teleportsRemaining <= 0) return false
        const rect = (ref.current as unknown as HTMLElement | null)?.getBoundingClientRect()
        setPosition(
            randomPosition(
                { width: window.innerWidth, height: window.innerHeight },
                { width: rect?.width ?? 0, height: rect?.height ?? 0 }
            )
        )
        setTeleportsRemaining(teleportsRemaining - 1)
        return true
    }

    // Mouse hover only: touch also emits pointerenter/mouseenter right before click, which would double-count.
    const onPointerEnter = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') jump()
    }
    // Touch/pen tap (and mouse click on a stationary button) jumps; the click that follows must not press.
    const onPointerDown = () => {
        jumpedOnDown.current = jump()
    }
    const onClick = () => {
        if (jumpedOnDown.current) {
            jumpedOnDown.current = false
            return
        }
        if (teleportsRemaining === 0) onPress()
    }

    return (
        <Button
            ref={ref}
            style={{ position: 'fixed', top: position.top, left: position.left }}
            onPointerEnter={onPointerEnter}
            onPointerDown={onPointerDown}
            label='Tak'
            onClick={onClick}
        />
    )
}
