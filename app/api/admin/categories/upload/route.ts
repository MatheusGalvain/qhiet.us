import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient, createClient } from '@/lib/supabase/server'

const TIPOS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const LIMITE = 4 * 1024 * 1024

async function checkAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
  return data?.is_admin ? user : null
}

/** POST: recebe uma imagem (campo "imagem"), salva no Storage e devolve { url }. */
export async function POST(request: NextRequest) {
  const admin = await checkAdmin()
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const form = await request.formData().catch(() => null)
  const arquivo = form?.get('imagem')
  if (!arquivo || typeof arquivo === 'string' || arquivo.size === 0) {
    return NextResponse.json({ error: 'Nenhuma imagem enviada.' }, { status: 400 })
  }
  const extensao = TIPOS[arquivo.type]
  if (!extensao) return NextResponse.json({ error: 'Use uma imagem JPG, PNG ou WebP.' }, { status: 400 })
  if (arquivo.size > LIMITE) return NextResponse.json({ error: 'A imagem passa de 4 MB.' }, { status: 400 })

  const bucket = createServiceClient().storage.from('categorias')
  const { data, error } = await bucket.upload(
    `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`,
    Buffer.from(await arquivo.arrayBuffer()),
    { contentType: arquivo.type, upsert: false },
  )
  if (error || !data) {
    console.error('[categorias/upload]', error)
    const semBucket = /bucket not found/i.test(error?.message ?? '')
    return NextResponse.json(
      { error: semBucket ? 'Falta rodar o arquivo supabase/categories_visual.sql no Supabase.' : error?.message ?? 'Erro ao salvar a imagem.' },
      { status: 500 },
    )
  }
  return NextResponse.json({ url: bucket.getPublicUrl(data.path).data.publicUrl })
}
