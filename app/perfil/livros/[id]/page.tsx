import { redirect } from 'next/navigation'
import { comConta } from '@/lib/sessao'
import { createServiceClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import PdfReader from '@/components/biblioteca/PdfReader'

export const revalidate = 0

async function getData(id: string) {
  const conta = await comConta(async (uid, supabase) => {
    const [livro, progresso] = await Promise.all([
      createServiceClient().from('monthly_books')
        .select('id, title, author, file_key, plan_access, plan, month').eq('id', id).maybeSingle(),
      supabase.from('livro_progress').select('current_page, total_pages').eq('user_id', uid).eq('book_id', id).maybeSingle(),
    ])
    return { book: livro.data, progress: progresso.data }
  })
  if (!conta) redirect('/login')

  const { perfil: profile, dados: { book, progress } } = conta
  if (!book) redirect('/perfil')

  const isFree = Array.isArray(book.plan_access)
    ? book.plan_access.includes('profano')
    : book.plan === 'profano'

  if (!isFree && !canAccessAny(resolvePlans(profile?.plans, profile?.plan), 'transmissoes_exclusivas') && !profile?.is_admin) {
    redirect('/membros?upgrade=true')
  }

  return {
    book,
    initialPage:  progress?.current_page  ?? 1,
    initialTotal: progress?.total_pages   ?? 0,
  }
}

export default async function LivroReaderPage({ params }: { params: { id: string } }) {
  const { book, initialPage, initialTotal } = await getData(params.id)

  return (
    <PdfReader
      bookId={book.id}
      title={book.title}
      author={book.author ?? ''}
      initialPage={initialPage}
      initialTotal={initialTotal}
      streamUrl={`/api/livros/${book.id}/stream`}
      progressUrl={`/api/livros/${book.id}/progress`}
      backHref="/perfil#livros"
      backLabel="← Livros"
    />
  )
}
