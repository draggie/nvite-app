import { expect, test } from 'vitest'
import { randomPosition } from './teleport'
test('button stays fully inside the viewport', () => {
    for (let i = 0; i < 500; i++) {
        const { top, left } = randomPosition({ width: 375, height: 667 }, { width: 80, height: 40 })
        expect(top).toBeGreaterThanOrEqual(0)
        expect(left).toBeGreaterThanOrEqual(0)
        expect(top + 40).toBeLessThanOrEqual(667)
        expect(left + 80).toBeLessThanOrEqual(375)
    }
})
