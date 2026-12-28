import 'server-only'
import { cache } from 'react'
import { createClient as criarBanco, type User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

/* Quem está vendo a página. Com cache(), várias partes da mesma página dividem uma só consulta. */

/** Lê o id do token do cookie. NÃO prova quem é a pessoa: serve só para adiantar consultas. */
const sessao = cache(async () => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  let uid: string | null = null
  try {
    if (token) uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub ?? null
  } catch {}
  // Consultas com o token da pessoa, valendo as mesmas regras do banco (RLS). É um cliente à parte porque
  // o de login trava as consultas enquanto confirma o usuário, e elas voltariam a andar em fila.
  const banco = criarBanco<any>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` } },
  })
  return { supabase, banco, uid }
})

/** Usuário confirmado pelo Supabase, ou null. */
export const getUsuario = cache(async (): Promise<User | null> => {
  const { supabase, uid } = await sessao()
  if (!uid) return null
  const { data: { user } } = await supabase.auth.getUser()
  return user && user.id === uid ? user : null
})

/** Usuário confirmado e o perfil dele, buscados ao mesmo tempo. */
export const getConta = cache(async (): Promise<{ user: User; perfil: any | null } | null> => {
  const { banco, uid } = await sessao()
  if (!uid) return null
  const [user, { data: perfil }] = await Promise.all([
    getUsuario(),
    banco.from('profiles').select('*').eq('id', uid).maybeSingle(),
  ])
  return user ? { user, perfil } : null
})

/**
 * Faz as consultas da página junto com a confirmação do login, em vez de uma depois da outra.
 * O resultado só é entregue se o login for confirmado; senão é descartado e volta null.
 */
export async function comConta<T>(
  busca: (uid: string, banco: Awaited<ReturnType<typeof sessao>>['banco']) => Promise<T>,
): Promise<{ user: User; perfil: any | null; dados: T } | null> {
  const { banco, uid } = await sessao()
  if (!uid) return null
  const [conta, resultado] = await Promise.all([
    getConta(),
    busca(uid, banco).then(dados => ({ dados }), erro => ({ erro })),
  ])
  if (!conta) return null
  if ('erro' in resultado) throw resultado.erro
  return { ...conta, dados: resultado.dados }
}
