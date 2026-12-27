import type { Metadata } from 'next'
import Documento, { Email, type Secao } from '@/components/legal/Documento'
import { MudarCookies } from '@/components/layout/Cookies'
import s from '@/components/legal/legal.module.css'

export const metadata: Metadata = {
  title: 'Política de Privacidade',
  description: 'Quais dados o QHIETHUS guarda, para quê, com quem divide e como você pode apagar tudo.',
}

const SECOES: Secao[] = [
  {
    id: 'dados', titulo: 'Quais dados guardamos',
    corpo: (
      <dl>
        <dt>Cadastro</dt>
        <dd>Nome, e-mail e senha. A senha fica embaralhada por criptografia: nem nós conseguimos lê-la.</dd>
        <dt>Perfil público</dt>
        <dd>Seu nick, se você criar um.</dd>
        <dt>Uso do portal</dt>
        <dd>Transmissões lidas, quizzes, XP, trilhas, página em que parou em cada livro e o que você escreve no Grimório.</dd>
        <dt>Assinatura</dt>
        <dd>Plano, datas e os códigos que ligam sua conta ao pagamento. O número do cartão vai direto para a Stripe e nunca passa por nós.</dd>
        <dt>Mensagens</dt>
        <dd>O que você envia pelo Fale conosco ou por e-mail.</dd>
        <dt>Registros técnicos</dt>
        <dd>Endereço IP, navegador, data e hora de acesso.</dd>
      </dl>
    ),
  },
  {
    id: 'motivos', titulo: 'Para que usamos',
    corpo: (
      <ul>
        <li><strong>Para cumprir o combinado com você:</strong> abrir sua conta, liberar o plano, guardar seu progresso e cobrar a assinatura.</li>
        <li><strong>Para cumprir a lei:</strong> guardar registros de acesso e documentos fiscais.</li>
        <li><strong>Para proteger o portal:</strong> evitar fraude e invasão. É nosso interesse legítimo, e seu também.</li>
        <li><strong>Com a sua permissão:</strong> medir a audiência com o Google Analytics. Você pode recusar.</li>
      </ul>
    ),
  },
  {
    id: 'publico', titulo: 'O que os outros veem',
    corpo: (
      <>
        <p>Quem junta mais de 30 XP pode aparecer no ranking, que é aberto a qualquer visitante. Ele mostra seu <strong>nick</strong>, seu XP e seu domínio favorito. Se você não tiver nick, mostra o <strong>nome</strong> do cadastro.</p>
        <p>Se não quiser usar seu nome ali, crie um nick no perfil. Suas anotações, leituras e seu e-mail não são públicos.</p>
      </>
    ),
  },
  {
    id: 'empresas', titulo: 'Com quem dividimos',
    corpo: (
      <>
        <p>Não vendemos nem alugamos dados. Usamos estas empresas para o portal funcionar, e cada uma recebe só o que precisa:</p>
        <ul>
          <li><strong>Supabase:</strong> banco de dados e login.</li>
          <li><strong>Vercel:</strong> hospedagem do site e contagem de visitas sem cookies.</li>
          <li><strong>Stripe:</strong> pagamentos no cartão e no Pix.</li>
          <li><strong>Cloudflare:</strong> armazenamento dos livros.</li>
          <li><strong>Resend e Google (Gmail):</strong> envio de e-mails.</li>
          <li><strong>Google Fonts:</strong> as fontes do site. O Google recebe seu IP ao entregá-las.</li>
          <li><strong>Google Analytics:</strong> só se você aceitar os cookies.</li>
        </ul>
        <p>Algumas dessas empresas guardam dados fora do Brasil. Também entregamos dados quando a Justiça ou a lei obriga.</p>
      </>
    ),
  },
  {
    id: 'prazos', titulo: 'Por quanto tempo',
    corpo: (
      <ul>
        <li><strong>Conta, progresso e Grimório:</strong> enquanto a conta existir.</li>
        <li><strong>Conta excluída:</strong> apagamos na hora. Cópias de segurança podem levar até 30 dias para sumir.</li>
        <li><strong>Registros de acesso:</strong> pelo menos 6 meses, quando o Marco Civil da Internet exige.</li>
        <li><strong>Pagamentos:</strong> pelo prazo que a lei fiscal exige, em regra 5 anos, mesmo depois da exclusão da conta.</li>
      </ul>
    ),
  },
  {
    id: 'direitos', titulo: 'Seus direitos',
    corpo: (
      <>
        <p>A Lei Geral de Proteção de Dados (LGPD) garante que você possa:</p>
        <ul>
          <li>saber se temos dados seus e receber uma cópia;</li>
          <li>corrigir o que estiver errado;</li>
          <li>apagar seus dados ou levá-los para outro serviço;</li>
          <li>saber com quem dividimos;</li>
          <li>voltar atrás em uma permissão;</li>
          <li>se opor a um uso que considere irregular.</li>
        </ul>
        <p>Para excluir a conta, vá em <strong>Perfil → Configurações → Excluir conta</strong>. Para o resto, escreva para <Email />, que é nosso canal de privacidade. Podemos pedir uma confirmação de que é você mesmo.</p>
        <p>Se não resolvermos, você pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </>
    ),
  },
  {
    id: 'cookies', titulo: 'Cookies',
    corpo: (
      <>
        <ul>
          <li><strong>Necessários:</strong> mantêm você conectado e lembram suas escolhas, como o modo claro da leitura. Sem eles o portal não funciona.</li>
          <li><strong>De audiência:</strong> do Google Analytics. Só são usados se você aceitar.</li>
        </ul>
        <p>Não usamos cookies de publicidade.</p>
        <MudarCookies className={s.botao} />
      </>
    ),
  },
  {
    id: 'seguranca', titulo: 'Como protegemos',
    corpo: (
      <>
        <p>Os dados viajam e ficam guardados com criptografia. Cada conta só acessa o que é dela, e o painel de administração é restrito.</p>
        <p>Nenhum sistema é totalmente à prova de falhas. Se um incidente puder causar risco ou dano relevante a você, avisaremos você e a ANPD, como manda a lei.</p>
      </>
    ),
  },
  {
    id: 'menores', titulo: 'Menores de idade',
    corpo: <p>O QHIETHUS é para maiores de 18 anos e não coleta dados de crianças e adolescentes de propósito. Se você souber de uma conta de menor, escreva para <Email /> e nós a removeremos.</p>,
  },
  {
    id: 'mudancas', titulo: 'Se esta política mudar',
    corpo: <p>A data no topo mostra a versão atual. Mudança importante será avisada por e-mail antes de valer. Se ela depender da sua permissão, pediremos de novo.</p>,
  },
]

export default function PoliticaPrivacidadePage() {
  return (
    <Documento
      atual="/politica-de-privacidade"
      titulo="Privacidade"
      intro="Quais dados o QHIETHUS guarda, para quê, com quem divide e como você pode apagar tudo."
      resumo={[
        <>Guardamos <strong>só o necessário</strong> para sua conta, sua leitura e sua assinatura.</>,
        <><strong>Não vendemos</strong> seus dados e não usamos publicidade.</>,
        <>Os dados do cartão ficam <strong>com a Stripe</strong>, nunca conosco.</>,
        <>O Google Analytics só funciona <strong>se você aceitar</strong>.</>,
        <>Você pode <strong>excluir sua conta</strong> pelo perfil a qualquer momento.</>,
      ]}
      secoes={SECOES}
    />
  )
}
