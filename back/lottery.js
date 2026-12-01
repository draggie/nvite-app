// @ts-check
// Picks that keep the whole draw finishable: after actor -> target, everyone who has not
// drawn yet must still be matchable to a distinct person outside their own group.

const allowed = (drawer, target) => drawer.id !== target.id && drawer.groupId !== target.groupId

// Kuhn's bipartite matching; fine for a family-sized list.
function canComplete(drawers, targets) {
    const matchOf = new Map() // target id -> drawer
    const tryAssign = (drawer, seen) => {
        for (const t of targets) {
            if (!allowed(drawer, t) || seen.has(t.id)) continue
            seen.add(t.id)
            if (!matchOf.has(t.id) || tryAssign(matchOf.get(t.id), seen)) {
                matchOf.set(t.id, drawer)
                return true
            }
        }
        return false
    }
    return drawers.every(d => tryAssign(d, new Set()))
}

/**
 * @param {{id:number,groupId:number}[]} list everyone
 * @param {({id:number}|null)[]} mapped index = drawer id, value = their target
 * @param {{id:number,groupId:number}} actor
 * @returns targets the actor may draw; prefers ones that cannot strand a later drawer
 */
function safeTargets(list, mapped, actor) {
    const taken = new Set(mapped.filter(x => x && x.id).map(x => x.id))
    const freeTargets = list.filter(p => !taken.has(p.id))
    const waiting = list.filter(p => p.id !== actor.id && !mapped[p.id])
    const candidates = freeTargets.filter(t => allowed(actor, t))
    const safe = candidates.filter(t =>
        canComplete(waiting, freeTargets.filter(p => p.id !== t.id)),
    )
    // If earlier draws already made a full draw impossible, still give this person someone.
    return safe.length ? safe : candidates
}

module.exports = { safeTargets, canComplete }
