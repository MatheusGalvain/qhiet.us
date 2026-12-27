import { redirect } from 'next/navigation'
import { createClient, createServiceClient } from '@/lib/supabase/server'

/** Usuário logado, se for admin. A consulta passa pelo servidor, não pelo que o navegador diz. */
export async function adminAtual() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await createServiceClient().from('profiles').select('is_admin').eq('id', user.id).single()
  return data?.is_admin === true ? user : null
}

/** Primeira linha de toda página do /control. O layout sozinho não basta:
 *  o Next pode gerar a página sem passar por ele numa navegação interna. */
export async function exigirAdmin() {
  const user = await adminAtual()
  if (!user) redirect('/control/login')
  return user
}
