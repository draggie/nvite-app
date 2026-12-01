const { safeTargets } = require('./lottery')

const family = [
    [1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [6, 3], [7, 4], [8, 4], [9, 5], [10, 5], [11, 5],
].map(([id, groupId]) => ({ id, groupId }))

const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1])

test('a full draw always finishes, in any order, with valid pairs', () => {
    for (let run = 0; run < 300; run++) {
        const mapped = []
        for (const actor of shuffle(family)) {
            const options = safeTargets(family, mapped, actor)
            expect(options.length).toBeGreaterThan(0)
            const target = options[Math.floor(Math.random() * options.length)]
            expect(target.id).not.toBe(actor.id)
            expect(target.groupId).not.toBe(actor.groupId)
            mapped[actor.id] = target
        }
        expect(new Set(mapped.filter(Boolean).map(t => t.id)).size).toBe(family.length)
    }
})

test('refuses the pick that would strand the last drawer', () => {
    const list = [{ id: 1, groupId: 1 }, { id: 2, groupId: 2 }, { id: 3, groupId: 3 }]
    // 1 already drew 2. If 2 now drew 1, person 3 would be left with only themselves.
    const mapped = [null, list[1]]
    expect(safeTargets(list, mapped, list[1]).map(t => t.id)).toEqual([3])
})
