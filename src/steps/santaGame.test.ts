import { expect, test } from 'vitest'
import { hits, obstacleSpeed } from './santaGame'
test('overlapping boxes collide, separate ones do not', () => {
    expect(hits({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true)
    expect(hits({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false)
})
test('obstacles slow down after 5 failures and never stop', () => {
    expect(obstacleSpeed(5)).toBeLessThan(obstacleSpeed(4))
    expect(obstacleSpeed(4)).toBe(obstacleSpeed(0))
    expect(obstacleSpeed(100)).toBeGreaterThan(0)
})
