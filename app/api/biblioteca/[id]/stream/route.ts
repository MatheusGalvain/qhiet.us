import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import { enviarPdf } from '@/lib/r2'
import { ehUuid } from '@/lib/seguranca'

/**
 * Proxy endpoint: streams a book PDF directly from R2 through Next.js.
 * Avoids CORS issues that arise when passing signed R2 URLs to the browser.
 * Auth check is the same as /url route.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!ehUuid(params.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const supabase = await createClient()
  const service  = createServiceClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Check plan access
  const { data: profile } = await supabase
    .from('profiles')
    .select('plan, plans, is_admin')
    .eq('id', user.id)
    .single()

  const isAdmin     = (profile as any)?.is_admin ?? false
  const activePlans = resolvePlans((profile as any)?.plans, (profile as any)?.plan)

  if (!canAccessAny(activePlans, 'acervo') && !isAdmin) {
    return NextResponse.json({ error: 'Plan upgrade required' }, { status: 403 })
  }

  // Fetch book record
  const { data: book } = await service
    .from('biblioteca')
    .select('id, file_url, is_published')
    .eq('id', params.id)
    .single()

  if (!book || (!book.is_published && !isAdmin)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return enviarPdf(book.file_url, request.headers.get('range'))
}
