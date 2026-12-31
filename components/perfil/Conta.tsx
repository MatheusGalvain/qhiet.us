import Link from 'next/link'
import type { Plan } from '@/lib/plans'
import BillingPortalButton from './BillingPortalButton'
import CampoConta from './CampoConta'
import ChangePasswordForm from './ChangePasswordForm'
import DeleteAccountButton from './DeleteAccountButton'
import LinhaConta from './LinhaConta'
import UpgradeButton from './UpgradeButton'
import s from './conta.module.css'

/* Mesmo prazo de app/api/profile/nick/route.ts, que é quem de fato impede a troca. */
const DIAS_NICK = 20
const DIA = 86400000

interface Props {
  nome: string
  nick: string | null
  nickMudouEm: string | null
  email: string
  admin: boolean
  /** Plano pago ativo, ou null. */
  plano: Plan | null
  /** Plano pago com Pix, renovado à mão. */
  planoPix: string | null
  /** Tem assinatura no cartão. Sem ela e sem Pix, o plano foi liberado sem cobrança. */
  noCartao: boolean
}

const PLANO: Record<string, { nome: string; inclui: string }> = {
  iniciado: { nome: 'Iniciado', inclui: 'Transmissões exclusivas, trilhas e grimório.' },
  adepto: { nome: 'Adepto', inclui: 'Acesso total: transmissões, trilhas, grimório e biblioteca.' },
  acervo: { nome: 'Acervo', inclui: 'Biblioteca Oculta, com as obras do acervo.' },
}

export default function Conta({ nome, nick, nickMudouEm, email, admin, plano, planoPix, noCartao }: Props) {
  const libera = nickMudouEm ? new Date(nickMudouEm).getTime() + DIAS_NICK * DIA : 0
  const liberaEm = libera > Date.now()
    ? new Date(libera).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })
    : null

  return (
    <div className={s.painel}>
      {plano && (
        <LinhaConta
          titulo="Assinatura"
          valor={`Plano ${PLANO[plano]?.nome ?? plano}`}
          nota={planoPix || noCartao ? PLANO[plano]?.inclui : 'Liberado sem cobrança, então não há assinatura para trocar ou cancelar.'}
          acao={
            <>
              {planoPix ? (
                <form action="/api/checkout" method="POST">
                  <input type="hidden" name="plan" value={planoPix} />
                  <input type="hidden" name="method" value="pix" />
                  <button type="submit" className={`${s.botao} ${s.principal}`}>Renovar com Pix</button>
                </form>
              ) : noCartao && <BillingPortalButton />}
              {!planoPix && noCartao && (plano === 'iniciado' || plano === 'acervo') && <UpgradeButton fromPlan={plano} />}
              {!planoPix && (plano === 'adepto' || !noCartao) && (
                <Link href="/membros" className={s.botao}>{noCartao ? 'Trocar de plano' : 'Ver planos'}</Link>
              )}
            </>
          }
        />
      )}
      <CampoConta campo="name" titulo="Nome" atual={nome} maximo={60} nota="Aparece no seu perfil e no menu do site." />
      <CampoConta
        campo="nick"
        titulo="Nick"
        atual={nick ?? ''}
        vazio="Você ainda não tem"
        maximo={24}
        liberaEm={liberaEm}
        nota={nick ? 'É como os outros veem você no ranking.' : 'Sem ele, o ranking mostra o seu nome.'}
        aviso={`Até 24 letras. Depois de salvar, você só pode trocar de novo em ${DIAS_NICK} dias.`}
      />
      <LinhaConta titulo="E-mail" valor={email} nota="É com ele que você entra no portal." />
      <ChangePasswordForm email={email} />
      {!admin && <DeleteAccountButton email={email} />}
    </div>
  )
}
