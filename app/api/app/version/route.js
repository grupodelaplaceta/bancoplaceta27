// Versiones de la app Android. La app lo consulta al abrir: ANDROID_MIN_CODE obliga a actualizar; ANDROID_LATEST_CODE lo sugiere.
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
const num = (v) => (/^\d{1,9}$/.test(v || '') ? Number(v) : 0)

export function GET() {
  return NextResponse.json({ minimo: num(process.env.ANDROID_MIN_CODE), ultima: num(process.env.ANDROID_LATEST_CODE) }, { headers: { 'cache-control': 'no-store' } })
}
