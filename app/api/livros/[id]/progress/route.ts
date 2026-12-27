import { NextRequest, NextResponse } from 'next/server'
import { ehUuid, numeroDePagina } from '@/lib/seguranca'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const current_page = numeroDePagina(body.current_page)
  const total_pages  = numeroDePagina(body.total_pages)
  if (current_page === null || total_pages === null || !ehUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }

  await supabase.from('livro_progress').upsert(
    { user_id: user.id, book_id: params.id, current_page, total_pages, updated_at: new Date().toISOString() },
    { onConflict: 'user_id,book_id' }
  )

  return NextResponse.json({ ok: true })
}
