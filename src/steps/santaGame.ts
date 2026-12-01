export type Box = { x: number; y: number; w: number; h: number }

export const hits = (a: Box, b: Box): boolean =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Obstacle speed multiplier: 1 for the first 4 failures, then slower, never below 0.3. */
export const obstacleSpeed = (failures: number): number =>
    failures < 5 ? 1 : Math.max(0.3, 1 - (failures - 4) * 0.12)
