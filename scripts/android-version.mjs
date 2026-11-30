// Sube la versión de la app Android:  node scripts/android-version.mjs patch|minor|major|code
import { readFileSync, writeFileSync } from 'node:fs'
const file = new URL('../android/version.properties', import.meta.url)
const part = process.argv[2]
if (!['patch', 'minor', 'major', 'code'].includes(part)) { console.error('Uso: node scripts/android-version.mjs patch|minor|major|code'); process.exit(1) }
let text = readFileSync(file, 'utf8')
const name = /^VERSION_NAME=(\d+)\.(\d+)\.(\d+)$/m.exec(text), code = /^VERSION_CODE=(\d+)$/m.exec(text)
if (!name || !code) { console.error('android/version.properties no tiene el formato esperado.'); process.exit(1) }
let [a, b, c] = name.slice(1).map(Number)
if (part === 'major') [a, b, c] = [a + 1, 0, 0]
if (part === 'minor') [b, c] = [b + 1, 0]
if (part === 'patch') c += 1
const next = Number(code[1]) + 1
text = text.replace(name[0], `VERSION_NAME=${a}.${b}.${c}`).replace(code[0], `VERSION_CODE=${next}`)
writeFileSync(file, text)
console.log(`Versión ${a}.${b}.${c} (código ${next}). Etiqueta para publicar: android-v${a}.${b}.${c}`)
