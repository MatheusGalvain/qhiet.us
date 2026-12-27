import type { Metadata } from 'next'
import Link from 'next/link'
import Documento, { Email, type Secao } from '@/components/legal/Documento'

export const metadata: Metadata = {
  title: 'Termos de Uso',
  description: 'As regras para usar o QHIETHUS, em linguagem direta.',
}

const SECOES: Secao[] = [
  {
    id: 'portal', titulo: 'O que é o QHIETHUS',
    corpo: (
      <>
        <p>Um portal de estudo sobre hermetismo, kabbalah, gnose, alquimia, tarot e rosacruz. Ele oferece transmissões (textos), trilhas, quizzes, um caderno de anotações chamado Grimório, XP com ranking e livros digitais, conforme o plano.</p>
        <p>Ao criar uma conta, você aceita estes termos e confirma que leu a <Link href="/politica-de-privacidade">política de privacidade</Link>.</p>
      </>
    ),
  },
  {
    id: 'conta', titulo: 'Sua conta',
    corpo: (
      <ul>
        <li>Você precisa ter <strong>18 anos ou mais</strong>.</li>
        <li>Informe dados verdadeiros e mantenha o e-mail atualizado, porque é por ele que avisamos você.</li>
        <li>A conta é pessoal. Não divida sua senha.</li>
        <li>Se desconfiar que alguém entrou na sua conta, troque a senha e nos avise.</li>
      </ul>
    ),
  },
  {
    id: 'planos', titulo: 'Planos',
    corpo: (
      <>
        <p>O plano <strong>Profano</strong> é gratuito. Os planos <strong>Iniciado</strong>, <strong>Adepto</strong> e <strong>Acervo</strong> são pagos. O que cada um inclui e quanto custa está na página <Link href="/membros">Planos</Link>.</p>
        <p>Cobrança, cancelamento e reembolso seguem a <Link href="/politica-de-assinatura">política de assinatura</Link>. Se um benefício importante do seu plano mudar para pior, avisaremos antes por e-mail e você poderá cancelar sem custo.</p>
      </>
    ),
  },
  {
    id: 'conduta', titulo: 'O que não pode',
    corpo: (
      <ul>
        <li>Copiar, vender ou redistribuir as transmissões, as trilhas ou os livros.</li>
        <li>Usar robôs para baixar conteúdo ou ganhar XP.</li>
        <li>Tentar burlar pagamento, plano ou ranking.</li>
        <li>Tentar invadir, sobrecarregar ou acessar dados de outras pessoas.</li>
        <li>Usar nick ofensivo ou se passar por alguém.</li>
      </ul>
    ),
  },
  {
    id: 'conteudo', titulo: 'De quem é o conteúdo',
    corpo: (
      <>
        <p>Os textos, as trilhas, os quizzes, a marca e o código criados pelo QHIETHUS são nossos. Você pode ler, anotar e citar trechos curtos com o link da página.</p>
        <p>Obras de outros autores continuam pertencendo a eles ou a quem tem os direitos. As pinturas e gravuras com crédito no site estão em domínio público.</p>
        <p>O que você escreve no Grimório é <strong>seu</strong>. Guardamos apenas para mostrar a você.</p>
      </>
    ),
  },
  {
    id: 'direitos-autorais', titulo: 'Direitos autorais',
    corpo: (
      <>
        <p>Se você tem os direitos de uma obra e a encontrou aqui sem autorização, escreva para <Email /> com:</p>
        <ul>
          <li>o nome da obra e o endereço da página;</li>
          <li>seu nome e contato;</li>
          <li>uma prova ou explicação de que os direitos são seus.</li>
        </ul>
        <p>Analisamos o pedido com prioridade e retiramos a obra do ar quando ele proceder.</p>
      </>
    ),
  },
  {
    id: 'ia', titulo: 'Inteligência artificial',
    corpo: <p>Alguns quizzes são criados com ajuda de inteligência artificial a partir das transmissões e podem conter erros. Se encontrar um, conte para nós. Seus dados pessoais e seu Grimório não são usados para isso.</p>,
  },
  {
    id: 'limites', titulo: 'O que o portal não é',
    corpo: (
      <>
        <p>O conteúdo é histórico, filosófico e cultural. Ele não substitui médico, psicólogo, advogado ou orientação religiosa. Não faça práticas que coloquem sua saúde em risco.</p>
        <p>Trabalhamos para manter o portal no ar, mas pode haver manutenção e falhas. Nada nestes termos tira direitos que o Código de Defesa do Consumidor garante a você.</p>
      </>
    ),
  },
  {
    id: 'encerramento', titulo: 'Fim da conta',
    corpo: (
      <>
        <p>Você pode excluir a conta quando quiser em <strong>Perfil → Configurações → Excluir conta</strong>. A assinatura no cartão é cancelada junto, e o acesso termina na hora.</p>
        <p>Podemos suspender uma conta que desrespeite estes termos. Vamos explicar o motivo por e-mail e ouvir você. Em caso de fraude ou ataque ao portal, a suspensão pode ser imediata.</p>
      </>
    ),
  },
  {
    id: 'mudancas', titulo: 'Se estes termos mudarem',
    corpo: <p>Avisaremos mudanças importantes por e-mail com pelo menos 15 dias de antecedência. Se não concordar, você pode cancelar e excluir a conta sem custo.</p>,
  },
  {
    id: 'lei', titulo: 'Lei e foro',
    corpo: <p>Vale a lei brasileira. Se houver um conflito que não consigamos resolver conversando, você pode acionar a Justiça na cidade onde mora.</p>,
  },
]

export default function TermosUsoPage() {
  return (
    <Documento
      atual="/termos-de-uso"
      titulo="Termos de uso"
      intro="As regras para usar o QHIETHUS, em linguagem direta. Leia antes de criar sua conta."
      resumo={[
        <>O portal é para <strong>maiores de 18 anos</strong>.</>,
        <>Sua conta é <strong>pessoal</strong>: não divida a senha.</>,
        <>Leia e anote à vontade, mas <strong>não copie nem revenda</strong> o conteúdo.</>,
        <>O conteúdo é cultural e <strong>não substitui</strong> médico, psicólogo ou advogado.</>,
        <>Você pode <strong>sair quando quiser</strong>, sem multa.</>,
      ]}
      secoes={SECOES}
    />
  )
}
