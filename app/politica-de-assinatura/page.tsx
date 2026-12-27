import type { Metadata } from 'next'
import LegalLayout, { LegalH2, LegalP, LegalUL, LegalLI, LegalHighlight, S } from '@/components/legal/LegalLayout'

export const metadata: Metadata = {
  title: 'Política de Assinatura',
  description: 'Tudo sobre o Plano Iniciado do QHIETHUS — cobrança, cancelamento, reembolso e garantias.',
}

export default function PoliticaAssinaturaPage() {
  return (
    <LegalLayout
      label="Política de Assinatura"
      title="POLÍTICA DE ASSINATURA"
      date="Última atualização: Março de 2026"
      intro="Esta política descreve como funcionam os planos pagos do QHIETHUS — cobrança, cancelamento, reembolso e tudo que você precisa saber antes de assinar."
    >

      <LegalH2>Planos disponíveis</LegalH2>
      <LegalUL>
        <LegalLI><S>Plano Iniciado — R$19,99/mês:</S> acesso completo à plataforma, transmissões exclusivas, trilhas, XP e rank global, grimório pessoal e badges.</LegalLI>
        <LegalLI><S>Plano Adepto — R$27,90/mês:</S> tudo do Iniciado mais acesso completo à Biblioteca de livros com leitor PDF integrado e grimório na biblioteca.</LegalLI>
        <LegalLI><S>Plano Acervo — R$19,99/mês:</S> acesso à Biblioteca completa de livros com leitor integrado e grimório. Não inclui transmissões exclusivas nem trilhas.</LegalLI>
      </LegalUL>
      <LegalP>No cartão, os planos são cobrados mensalmente de forma recorrente. No Pix, cada pagamento é único e libera 30 dias de acesso. As regras de cobrança, cancelamento e reembolso abaixo aplicam-se a todos os planos pagos.</LegalP>

      <LegalH2>Cobrança</LegalH2>
      <LegalP>No cartão, a assinatura é cobrada mensalmente de forma recorrente:</LegalP>
      <LegalUL>
        <LegalLI>A primeira cobrança ocorre no momento da assinatura.</LegalLI>
        <LegalLI>As cobranças seguintes ocorrem no mesmo dia do mês a cada 30 dias.</LegalLI>
        <LegalLI>O processamento é realizado pelo Stripe, plataforma segura e certificada.</LegalLI>
        <LegalLI>Você receberá um recibo por e-mail a cada cobrança.</LegalLI>
      </LegalUL>

      <LegalH2>Pagamento com Pix</LegalH2>
      <LegalUL>
        <LegalLI>Cada pagamento é único e libera <S>30 dias de acesso</S> ao plano escolhido, pelo mesmo valor mensal.</LegalLI>
        <LegalLI>Não há renovação automática. Ao fim do período, a conta volta ao Plano Profano, com histórico, XP e badges mantidos.</LegalLI>
        <LegalLI>Você pode renovar antes do vencimento: os 30 dias são somados ao período atual.</LegalLI>
        <LegalLI>As regras de reembolso abaixo também valem para o Pix. Com o reembolso integral, o acesso daquele pagamento é encerrado.</LegalLI>
      </LegalUL>

      <LegalHighlight>
        Não armazenamos dados do seu cartão. Todo o processamento é feito diretamente pelo
        Stripe em ambiente seguro e criptografado.
      </LegalHighlight>

      <LegalH2>Cancelamento</LegalH2>
      <LegalP>Você pode cancelar sua assinatura a qualquer momento, sem multa ou fidelidade mínima:</LegalP>
      <LegalUL>
        <LegalLI>Acesse <S>Perfil → Configurações → Gerenciar assinatura</S>.</LegalLI>
        <LegalLI>O cancelamento é imediato — nenhuma cobrança futura será realizada.</LegalLI>
        <LegalLI>O acesso ao Plano Iniciado continua ativo até o fim do período já pago.</LegalLI>
        <LegalLI>Após o término do período, sua conta passa automaticamente para o Plano Profano (gratuito).</LegalLI>
      </LegalUL>

      <LegalH2>Reembolso</LegalH2>
      <LegalP>Nossa política de reembolso é:</LegalP>
      <LegalUL>
        <LegalLI><S>Primeiros 7 dias:</S> reembolso integral garantido, sem perguntas. Basta solicitar em suporteqhiethus@gmail.com.</LegalLI>
        <LegalLI><S>Após 7 dias:</S> não oferecemos reembolso proporcional por período não utilizado. O acesso continua até o fim do período pago.</LegalLI>
        <LegalLI><S>Cobranças indevidas:</S> se identificar uma cobrança incorreta, entre em contato imediatamente. Reembolsos por erro são processados em até 5 dias úteis.</LegalLI>
      </LegalUL>

      <LegalH2>Falha de pagamento</LegalH2>
      <LegalP>Em caso de falha na cobrança mensal:</LegalP>
      <LegalUL>
        <LegalLI>O Stripe tentará a cobrança novamente automaticamente por até 3 vezes.</LegalLI>
        <LegalLI>Você receberá um e-mail notificando a falha com instruções para atualizar o cartão.</LegalLI>
        <LegalLI>Após as tentativas sem sucesso, a assinatura é cancelada e a conta passa para o Plano Profano.</LegalLI>
        <LegalLI>Seu histórico de leitura, XP e badges são mantidos.</LegalLI>
      </LegalUL>

      <LegalH2>Alteração de preço</LegalH2>
      <LegalP>O QHIETHUS pode ajustar o valor da assinatura:</LegalP>
      <LegalUL>
        <LegalLI>Qualquer alteração de preço será comunicada por e-mail com <S>30 dias de antecedência</S>.</LegalLI>
        <LegalLI>O novo valor só passa a valer após o aviso prévio.</LegalLI>
        <LegalLI>Você pode cancelar sem custo se não concordar com o novo valor.</LegalLI>
      </LegalUL>

      <LegalH2>Atualizar método de pagamento</LegalH2>
      <LegalP>
        Para atualizar seu cartão acesse{' '}
        <S>Perfil → Configurações → Gerenciar assinatura</S>.
        Você será redirecionado para o portal seguro do Stripe.
      </LegalP>

      <LegalH2>Dúvidas sobre cobrança</LegalH2>
      <LegalP>
        Para qualquer questão relacionada à sua assinatura, entre em contato:{' '}
        <S>suporteqhiethus@gmail.com</S>
      </LegalP>
      <LegalP>Responderemos em até 48 horas úteis.</LegalP>

    </LegalLayout>
  )
}
