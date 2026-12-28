import { redirect, notFound } from 'next/navigation'
import { cache } from 'react'
import { comConta } from '@/lib/sessao'
import { createServiceClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import PdfReader from '@/components/biblioteca/PdfReader'
import type { Metadata } from 'next'

export const revalidate = 0

// Sem file_url: o arquivo só sai pelo endereço assinado
const getLivro = cache(async (id: string) => {
  const { data } = await createServiceClient()
    .from('biblioteca')
    .select('id, title, author, year, category, cover_url, is_published')
    .eq('id', id)
    .maybeSingle()
  return data as any
})

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const book = await getLivro(params.id)
  return { title: book ? `${book.title} — Biblioteca` : 'Livro não encontrado' }
}

export default async function BookPage({ params }: { params: { id: string } }) {
  const conta = await comConta(async uid => {
    const [book, progresso] = await Promise.all([
      getLivro(params.id),
      createServiceClient().from('biblioteca_progress').select('current_page, total_pages')
        .eq('user_id', uid).eq('book_id', params.id).maybeSingle(),
    ])
    return { book, prog: progresso.data }
  })
  if (!conta) redirect(`/login?redirect=/biblioteca/${params.id}`)

  const { perfil: profile, dados: { book, prog } } = conta
  const isAdmin = profile?.is_admin ?? false
  if (!canAccessAny(resolvePlans(profile?.plans, profile?.plan), 'acervo') && !isAdmin) {
    redirect('/membros?upgrade=acervo')
  }

  if (!book || (!book.is_published && !isAdmin)) notFound()

  return (
    <PdfReader
      bookId={params.id}
      title={(book as any).title}
      author={(book as any).author}
      initialPage={(prog as any)?.current_page ?? 1}
      initialTotal={(prog as any)?.total_pages ?? 0}
    />
  )
}
