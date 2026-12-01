interface Size {
    width: number
    height: number
}

// Random top/left (px) that keeps the whole button inside the viewport.
export const randomPosition = (viewport: Size, button: Size): { top: number; left: number } => ({
    top: Math.random() * Math.max(0, viewport.height - button.height),
    left: Math.random() * Math.max(0, viewport.width - button.width),
})
