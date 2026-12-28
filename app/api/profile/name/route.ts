import { NextRequest, NextResponse } from 'next/server'
import { erroInterno } from '@/lib/seguranca'
import { limparRanking } from '@/lib/conteudo'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const trimmed = typeof body.name === 'string' ? body.name.trim() : ''

  if (trimmed.length < 2)
    return NextResponse.json({ error: 'Nome deve ter ao menos 2 caracteres.' }, { status: 400 })
  if (trimmed.length > 60)
    return NextResponse.json({ error: 'Nome muito longo.' }, { status: 400 })

  // Use service client to bypass RLS WITH CHECK
  const service = createServiceClient()
  const { error: dbError } = await service
    .from('profiles')
    .update({ name: trimmed })
    .eq('id', user.id)

  if (dbError) return erroInterno('profile/name', dbError)

  limparRanking()
  return NextResponse.json({ ok: true, name: trimmed })
}
