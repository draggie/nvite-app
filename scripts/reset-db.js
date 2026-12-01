// Yearly reset: writes back/public/list.json to Firebase /list and deletes /mapped.
// Nothing is written until you type RESET.
require('dotenv').config()

const fs = require('fs')
const path = require('path')
const readline = require('readline')
const { initializeApp, cert } = require('firebase-admin/app')
const { getDatabase } = require('firebase-admin/database')

const fail = (msg) => {
    console.error(msg)
    process.exit(1)
}

const { FIREBASE_SERVICE_ACCOUNT, FIREBASE_DATABASE_URL } = process.env
if (!FIREBASE_SERVICE_ACCOUNT || !FIREBASE_DATABASE_URL) {
    fail('Missing FIREBASE_SERVICE_ACCOUNT or FIREBASE_DATABASE_URL (set them in .env). Nothing written.')
}

// Validate list.json
let list
try {
    list = JSON.parse(fs.readFileSync(path.join(__dirname, '../back/public/list.json'), 'utf8'))
} catch (e) {
    fail(`Cannot read back/public/list.json: ${e.message}`)
}
if (!Array.isArray(list) || list.length === 0) fail('list.json must be a non-empty array.')
const ids = new Set()
for (const p of list) {
    if (!p || typeof p.id !== 'number' || typeof p.name !== 'string' || typeof p.groupId !== 'number') {
        fail(`Invalid entry in list.json (need numeric id, string name, numeric groupId): ${JSON.stringify(p)}`)
    }
    if (ids.has(p.id)) fail(`Duplicate id in list.json: ${p.id}`)
    ids.add(p.id)
}
for (const p of list) {
    if (!list.some((o) => o.groupId !== p.groupId)) {
        console.warn(`WARNING: ${p.name} has no possible target (everyone shares their groupId).`)
    }
}

let host
try {
    host = new URL(FIREBASE_DATABASE_URL).host
} catch {
    fail('FIREBASE_DATABASE_URL is not a valid URL.')
}

let serviceAccount
try {
    serviceAccount = JSON.parse(FIREBASE_SERVICE_ACCOUNT)
    if (serviceAccount.private_key) {
        serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n')
    }
    initializeApp({
        credential: cert(serviceAccount),
        databaseURL: FIREBASE_DATABASE_URL,
    })
} catch (e) {
    fail(`Failed to initialize Firebase: ${e.message}`)
}

async function main() {
    const db = getDatabase()
    const mapped = (await db.ref('/mapped').once('value')).val()
    // array with null holes or object: count truthy entries only
    const draws = Object.values(mapped || {}).filter(Boolean).length

    console.log(`Project:  ${serviceAccount.project_id}`)
    console.log(`Database: ${host}`)
    console.log(`Will write ${list.length} people to /list:`)
    list.forEach((p) => console.log(`  ${p.id}. ${p.name} (group ${p.groupId})`))
    console.log(`Will DELETE ${draws} existing draw(s) under /mapped.`)

    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    const answer = await new Promise((res) => rl.question('Type RESET to continue: ', res))
    rl.close()
    if (answer.trim() !== 'RESET') {
        console.log('Aborted, nothing written.')
        process.exit(1)
    }

    await db.ref('/list').set(list)
    await db.ref('/mapped').remove()
    console.log('Done: /list replaced, /mapped cleared.')
    process.exit(0)
}

main().catch((e) => {
    console.error(`Error: ${e.message}`)
    process.exit(1)
})
