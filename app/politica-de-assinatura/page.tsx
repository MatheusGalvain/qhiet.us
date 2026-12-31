import type { Metadata } from 'next'
import Link from 'next/link'
import Documento, { Email, type Secao } from '@/components/legal/Documento'

export const metadata: Metadata = {
  title: 'Política de Assinatura',
  description: 'Planos, cobrança no cartão e no Pix, cancelamento e reembolso do QHIETHUS.',
}

const SECOES: Secao[] = [
  {
    id: 'planos', titulo: 'Planos e preços',
    corpo: (
      <>
        <ul>
          <li><strong>Iniciado, R$ 19,99 por mês:</strong> transmissões exclusivas, trilhas, quiz, XP completo, Grimório e livros mensais.</li>
          <li><strong>Adepto, R$ 27,90 por mês:</strong> tudo do Iniciado e o acervo de livros com leitor no navegador.</li>
          <li><strong>Acervo, R$ 19,99 por mês:</strong> o acervo de livros e o Grimório. Não inclui transmissões exclusivas nem trilhas.</li>
        </ul>
        <p>Não há taxa escondida. A comparação completa está em <Link href="/membros">Planos</Link>.</p>
      </>
    ),
  },
  {
    id: 'cartao', titulo: 'Pagamento no cartão',
    corpo: (
      <ul>
        <li>A primeira cobrança acontece na hora da assinatura.</li>
        <li>Depois, a cobrança se <strong>repete todo mês</strong>, até você cancelar.</li>
        <li>O recibo chega por e-mail.</li>
        <li>Quem processa é a Stripe. Nós não vemos nem guardamos o número do cartão.</li>
      </ul>
    ),
  },
  {
    id: 'pix', titulo: 'Pagamento no Pix',
    corpo: (
      <ul>
        <li>Cada pagamento é único e libera <strong>30 dias</strong>, pelo mesmo valor do mês.</li>
        <li><strong>Não renova sozinho.</strong> No fim, a conta volta para o plano gratuito.</li>
        <li>Se renovar antes de vencer, os 30 dias são somados.</li>
      </ul>
    ),
  },
  {
    id: 'cancelar', titulo: 'Como cancelar',
    corpo: (
      <>
        <p>No cartão, vá em <strong>Perfil → Configurações → Gerenciar assinatura</strong>. Não há multa nem fidelidade, e nenhuma nova cobrança será feita.</p>
        <p>Você continua com acesso até o fim do período que já pagou. Depois disso, a conta passa para o plano gratuito, com seu histórico e seu XP guardados.</p>
        <p>No Pix, não é preciso cancelar.</p>
      </>
    ),
  },
  {
    id: 'reembolso', titulo: 'Reembolso',
    corpo: (
      <>
        <p><strong>Nos primeiros 7 dias</strong> depois de contratar, devolvemos o valor inteiro, no cartão ou no Pix. Você não precisa dizer o motivo. É o direito de arrependimento do Código de Defesa do Consumidor.</p>
        <p>Peça para <Email /> ou pelo <Link href="/fale-conosco">Fale conosco</Link>, com o e-mail da sua conta. Confirmamos o pedido e solicitamos a devolução à Stripe. No cartão, o prazo para aparecer na fatura depende do banco. Com a devolução, o acesso daquele pagamento termina.</p>
        <p><strong>Depois de 7 dias</strong>, não devolvemos o valor proporcional dos dias não usados, mas o acesso continua até o fim do período pago.</p>
        <p><strong>Cobrança errada</strong> é devolvida sempre, em qualquer prazo. Avise assim que notar.</p>
      </>
    ),
  },
  {
    id: 'falha', titulo: 'Se o cartão for recusado',
    corpo: <p>A Stripe tenta de novo automaticamente por alguns dias. Se não der certo, a assinatura é cancelada e a conta volta para o plano gratuito, com seu histórico e seu XP guardados. Você pode trocar o cartão em <strong>Gerenciar assinatura</strong>.</p>,
  },
  {
    id: 'trocar', titulo: 'Trocar de plano',
    corpo: (
      <>
        <p>Ao subir de plano no cartão, você paga só a diferença proporcional aos dias que faltam no mês. A partir da cobrança seguinte, vale o preço do novo plano.</p>
        <p>Do Adepto para o Iniciado ou o Acervo, a troca vale a partir da próxima cobrança. Até lá você continua com o Adepto, e pode desistir da troca em <Link href="/membros">Planos</Link>.</p>
      </>
    ),
  },
  {
    id: 'preco', titulo: 'Se o preço mudar',
    corpo: <p>Avisaremos por e-mail com pelo menos <strong>30 dias</strong> de antecedência. O novo preço nunca vale para um período que você já pagou, e você pode cancelar antes sem custo.</p>,
  },
]

export default function PoliticaAssinaturaPage() {
  return (
    <Documento
      atual="/politica-de-assinatura"
      titulo="Assinatura"
      intro="Quanto custa, como a cobrança funciona e o que fazer para cancelar ou pedir seu dinheiro de volta."
      resumo={[
        <>No <strong>cartão</strong>, a cobrança se repete todo mês até você cancelar.</>,
        <>No <strong>Pix</strong>, você paga 30 dias e não há renovação automática.</>,
        <>Cancele <strong>quando quiser</strong>, sem multa, pelo perfil.</>,
        <><strong>7 dias</strong> para se arrepender, com devolução do valor inteiro.</>,
      ]}
      secoes={SECOES}
    />
  )
}
