'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Aviso, Campo, PaginaAcesso } from '@/components/acesso/Acesso'
import { mensagemDeErro } from '@/components/acesso/erros'
import s from '@/components/acesso/acesso.module.css'
import { createClient } from '@/lib/supabase/client'

export default function RedefinirSenhaPage() {
  const router = useRouter()
  const [estado, setEstado] = useState<'verificando' | 'pronto' | 'sem-link' | 'salvo'>('verificando')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  // O link do e-mail já abriu uma sessão de recuperação antes de chegar aqui
  useEffect(() => {
    createClient().auth.getSession()
      .then(({ data }) => setEstado(data.session ? 'pronto' : 'sem-link'))
      .catch(() => setEstado('sem-link'))
  }, [])

  useEffect(() => {
    if (estado !== 'salvo') return
    const t = setTimeout(() => router.push('/perfil'), 2500)
    return () => clearTimeout(t)
  }, [estado, router])

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (salvando) return
    const form = new FormData(e.currentTarget)
    const senha = String(form.get('password'))
    setErro('')
    if (senha !== form.get('confirm')) { setErro('As duas senhas não são iguais. Confira e tente de novo.'); return }
    setSalvando(true)
    try {
      const { error } = await createClient().auth.updateUser({ password: senha })
      if (error) throw error
      setEstado('salvo')
    } catch (e) {
      setErro(mensagemDeErro(e as Error))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <PaginaAcesso cena="recuperar">
      {estado === 'verificando' && <p className={s.intro} role="status">Conferindo seu link…</p>}

      {estado === 'sem-link' && (
        <>
          <h1>Esse link venceu</h1>
          <p className={s.intro}>Ele só funciona por um tempo e uma única vez. Peça outro, leva menos de um minuto.</p>
          <div className={s.form}>
            <button type="button" className={s.botao} onClick={() => router.push('/login?tab=recuperar')}>Pedir um novo link</button>
          </div>
          <div className={s.rodape}><Link href="/login" className={s.link}>Voltar para entrar</Link></div>
        </>
      )}

      {estado === 'pronto' && (
        <>
          <h1>Nova senha</h1>
          <p className={s.intro}>Escolha uma senha que você ainda não usou aqui.</p>
          {erro && <Aviso>{erro}</Aviso>}
          <form className={s.form} onSubmit={salvar}>
            <Campo label="Nova senha" name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="Crie uma senha nova" ajuda="Pelo menos 8 caracteres." />
            <Campo label="Repita a nova senha" name="confirm" type="password" required minLength={8} autoComplete="new-password" placeholder="Digite a mesma senha" />
            <button type="submit" className={s.botao} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar nova senha'}</button>
          </form>
        </>
      )}

      {estado === 'salvo' && (
        <>
          <h1>Senha trocada</h1>
          <Aviso tipo="ok">Tudo certo. Estamos levando você para o seu perfil.</Aviso>
          <div className={s.rodape}><Link href="/perfil" className={s.link}>Ir agora</Link></div>
        </>
      )}
    </PaginaAcesso>
  )
}
