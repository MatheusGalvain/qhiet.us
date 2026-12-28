import { getAcervo, getCategoriasAcervo } from '@/lib/conteudo'
import { comConta } from '@/lib/sessao'
import { createServiceClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import Link from 'next/link'
import HermesBot from '@/components/layout/HermesBot'
import type { Metadata } from 'next'
import BibliotecaShell from '@/components/biblioteca/BibliotecaShell'

export const revalidate = 0
export const metadata: Metadata = { title: 'Biblioteca', description: 'Acervo de livros esotéricos em PDF — Hermetismo, Cabala, Alquimia, Tarot e mais.' }

async function getData() {
  const [allBooks, categories, conta] = await Promise.all([
    getAcervo(),
    getCategoriasAcervo(),
    comConta(async uid => {
      const { data } = await createServiceClient()
        .from('biblioteca_progress').select('book_id, current_page, total_pages').eq('user_id', uid)
      return (data ?? []) as any[]
    }),
  ])
  const hasAccess = !!conta && canAccessAny(resolvePlans(conta.perfil?.plans, conta.perfil?.plan), 'acervo')

  // Recent: last 5 by created_at
  const recentBooks = [...allBooks]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)

  const progress: Record<string, { current_page: number; total_pages: number }> = {}
  if (conta && hasAccess) {
    for (const row of conta.dados) progress[row.book_id] = { current_page: row.current_page, total_pages: row.total_pages }
  }

  return { allBooks, recentBooks, hasAccess, userId: conta?.user.id ?? null, progress, categories }
}

export default async function BibliotecaPage({
  searchParams,
}: {
  searchParams: { cat?: string }
}) {
  const category = searchParams?.cat ?? 'Todos'
  const { allBooks, recentBooks, hasAccess, userId, progress, categories } = await getData()

  const totalBooks = allBooks.length

  return (
    <>
      {/* HEADER */}
      <div style={{ padding: 'clamp(32px,5vw,56px) var(--px) 0' }}>
        <p className="eyebrow" style={{ marginBottom: 12 }}>Acervo · Biblioteca Esotérica</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(48px,7vw,80px)', letterSpacing: 3, color: 'var(--cream)', lineHeight: 1 }}>
            BIBLIOTECA
          </h1>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,4vw,48px)', color: 'var(--red)', letterSpacing: 2, lineHeight: 1 }}>
              {totalBooks}
            </p>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase' }}>
              obras disponíveis
            </p>
          </div>
        </div>

        {!hasAccess && (
          <div style={{
            padding: '16px 20px', marginBottom: 24,
            border: '1px solid var(--gold-dim)', background: 'rgba(130,111,18,.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12,
          }}>
            <div>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, color: 'var(--gold)', textTransform: 'uppercase', marginBottom: 4 }}>
                ✦ Conteúdo Bloqueado
              </p>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--muted)' }}>
                Assine o plano <strong style={{ color: 'var(--gold)' }}>Acervo</strong> ou <strong style={{ color: 'var(--gold)' }}>Adepto</strong> para acessar todos os PDFs.
              </p>
            </div>
            <Link href="/membros" style={{
              fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase',
              padding: '10px 20px', background: 'var(--gold)', color: '#000', textDecoration: 'none',
            }}>
              Consulte nossos planos →
            </Link>
          </div>
        )}
      </div>

      <BibliotecaShell
        allBooks={allBooks}
        recentBooks={recentBooks}
        hasAccess={hasAccess}
        userId={userId}
        progress={progress}
        category={category}
        categories={categories}
      />

      <HermesBot message="Parabéns por ter chegado até aqui, absorva todo conhecimento necessário com o nosso acervo! :)" />
    </>
  )
}
