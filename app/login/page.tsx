'use client'

import { Suspense, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Aviso, Campo, PaginaAcesso } from '@/components/acesso/Acesso'
import { mensagemDeErro } from '@/components/acesso/erros'
import s from '@/components/acesso/acesso.module.css'
import { destinoSeguro } from '@/lib/destino'
import { createClient } from '@/lib/supabase/client'

type Tela = 'entrar' | 'criar' | 'recuperar'
const TAB: Record<Tela, string> = { entrar: '', criar: 'register', recuperar: 'recuperar' }

const ERRO_DA_URL: Record<string, string> = {
  link_invalido: 'Esse link de confirmação venceu ou já foi usado. Tente entrar: sua conta pode já estar ativa.',
  auth_failed: 'Esse link venceu ou já foi usado. Se era para trocar a senha, peça um novo em “Esqueci a senha”.',
  schema_missing: 'Não conseguimos carregar seu perfil agora. Tente de novo em instantes.',
}

function LoginContent() {
  const router = useRouter()
  const params = useSearchParams()
  const destino = destinoSeguro(params.get('redirect'))
  const tab = params.get('tab')
  const tela: Tela = tab === 'register' ? 'criar' : tab === 'recuperar' ? 'recuperar' : 'entrar'

  const [email, setEmail] = useState('')
  const [erro, setErro] = useState(ERRO_DA_URL[params.get('error') ?? ''] ?? '')
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState<'conta' | 'senha' | null>(null)
  const [espera, setEspera] = useState(0)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera(e => e - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  // Links do rodapé e do menu trocam só o ?tab=, sem remontar a página
  useEffect(() => { setEnviado(null) }, [tela])

  function ir(para: Tela) {
    const p = new URLSearchParams(params.toString())
    p.delete('error')
    if (TAB[para]) p.set('tab', TAB[para]); else p.delete('tab')
    const q = p.toString()
    window.history.replaceState(null, '', q ? `/login?${q}` : '/login')
    setErro('')
    setEnviado(null)
  }

  /** Executa o envio com trava de duplo clique. A ação devolve true quando já está saindo da página. */
  async function enviar(acao: () => Promise<boolean | void>) {
    if (enviando) return
    setErro('')
    setEnviando(true)
    let saindo = false
    try {
      saindo = Boolean(await acao())
    } catch (e) {
      setErro(mensagemDeErro(e as Error))
    }
    if (!saindo) setEnviando(false)
  }

  function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    enviar(async () => {
      const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password: String(form.get('password')) })
      if (error) throw error
      router.push(destino)
      router.refresh()
      return true
    })
  }

  function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    enviar(async () => {
      const { data, error } = await createClient().auth.signUp({
        email: email.trim(),
        password: String(form.get('password')),
        options: { data: { name: String(form.get('name')).trim(), plan: 'profano' } },
      })
      if (error) throw error
      // Com a confirmação de e-mail ligada, conta que já existe volta sem erro e com identities vazio
      if (data.user?.identities?.length === 0) throw new Error('already registered')
      if (data.user && !data.session) {
        setEnviado('conta')
        setEspera(60)
        return
      }
      router.push(destino)
      router.refresh()
      return true
    })
  }

  const pedirLink = () => enviar(async () => {
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/api/auth/callback?redirect=/redefinir-senha`,
    })
    if (error) throw error
    setEnviado('senha')
    setEspera(60)
  })

  const reenviarConfirmacao = () => enviar(async () => {
    const { error } = await createClient().auth.resend({ type: 'signup', email: email.trim() })
    if (error) throw error
    setEspera(60)
  })

  const campoEmail = (
    <Campo
      label="E-mail" name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none"
      placeholder="voce@email.com" value={email} onChange={e => setEmail(e.target.value)}
    />
  )
  const aviso = erro && <Aviso>{erro}</Aviso>

  // ── Verifique seu e-mail ──
  if (enviado) {
    const conta = enviado === 'conta'
    return (
      <PaginaAcesso cena={conta ? 'criar' : 'recuperar'}>
        <h1>Verifique seu <span style={{ whiteSpace: 'nowrap' }}>e-mail</span></h1>
        <p className={s.intro} role="status">
          {conta
            ? <>Enviamos um link para <strong>{email}</strong>. Clique nele para ativar sua conta.</>
            : <>Se houver uma conta com <strong>{email}</strong>, o link para criar uma nova senha chega em poucos minutos.</>}
        </p>
        <p className={s.intro}>Não chegou? Olhe também na caixa de spam.</p>
        {aviso}
        <div className={s.form}>
          <button type="button" className={`${s.botao} ${s.vazado}`} disabled={enviando || espera > 0} onClick={conta ? reenviarConfirmacao : pedirLink}>
            {enviando ? 'Enviando…' : espera > 0 ? `Reenviar em ${espera}s` : 'Reenviar e-mail'}
          </button>
        </div>
        <div className={s.rodape}>
          <button type="button" className={s.link} onClick={() => ir('entrar')}>Voltar para entrar</button>
        </div>
      </PaginaAcesso>
    )
  }

  if (tela === 'recuperar') {
    return (
      <PaginaAcesso cena="recuperar">
        <h1>Esqueci a senha</h1>
        <p className={s.intro}>Digite o e-mail da sua conta. Vamos enviar um link para você criar uma senha nova.</p>
        {aviso}
        <form className={s.form} onSubmit={e => { e.preventDefault(); pedirLink() }}>
          {campoEmail}
          <button type="submit" className={s.botao} disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar link'}</button>
        </form>
        <div className={s.rodape}>
          Lembrou? <button type="button" className={s.link} onClick={() => ir('entrar')}>Voltar para entrar</button>
        </div>
      </PaginaAcesso>
    )
  }

  if (tela === 'criar') {
    return (
      <PaginaAcesso cena="criar">
        <h1>Criar conta grátis</h1>
        <ul className={s.gratis}>
          <li>Transmissões de leitura livre</li>
          <li>Perfil com XP</li>
          <li>1 livro por mês</li>
        </ul>
        {aviso}
        <form key="criar" className={s.form} onSubmit={criar}>
          <Campo label="Nome" name="name" type="text" required autoComplete="name" placeholder="Como quer ser chamado" />
          {campoEmail}
          <Campo label="Senha" name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="Crie uma senha" ajuda="Pelo menos 8 caracteres." />
          <button type="submit" className={s.botao} disabled={enviando}>{enviando ? 'Criando conta…' : 'Criar conta'}</button>
        </form>
        <p className={s.legal}>
          Ao criar a conta, você confirma que tem 18 anos ou mais e aceita os <Link href="/termos-de-uso">termos de uso</Link> e a <Link href="/politica-de-privacidade">política de privacidade</Link>.
        </p>
        <div className={s.rodape}>
          Já tem conta? <button type="button" className={s.link} onClick={() => ir('entrar')}>Entrar</button>
        </div>
      </PaginaAcesso>
    )
  }

  return (
    <PaginaAcesso cena="entrar">
      <h1>Entrar</h1>
      <p className={s.intro}>
        {destino.startsWith('/artigo/') ? 'Entre para voltar à sua leitura.' : 'Que bom ter você de volta.'}
      </p>
      {aviso}
      <form key="entrar" className={s.form} onSubmit={entrar}>
        {campoEmail}
        <Campo label="Senha" name="password" type="password" required autoComplete="current-password" placeholder="Sua senha" />
        <button type="button" className={`${s.link} ${s.esqueci}`} onClick={() => ir('recuperar')}>Esqueci a senha</button>
        <button type="submit" className={s.botao} disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <div className={s.rodape}>
        Ainda não tem conta? <button type="button" className={s.link} onClick={() => ir('criar')}>Criar conta grátis</button>
      </div>
    </PaginaAcesso>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  )
}
