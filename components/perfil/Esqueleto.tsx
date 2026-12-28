import ProfileSidebar from './ProfileSidebar'

/** O menu do perfil aparece na hora; só o conteúdo espera. */
export default function Esqueleto() {
  const bloco = (largura: string, altura: number, abaixo: number) =>
    <div className="esqueleto" style={{ width: largura, height: altura, marginBottom: abaixo }} />
  return (
    <div className="profile-layout">
      <ProfileSidebar name="" email="" plan="profano" isSubscriber={false} rankName="" rankSymbol="" />
      <div role="status" aria-label="Carregando" style={{ padding: 'clamp(28px,4vw,48px) var(--px)', maxWidth: 1080 }}>
        {bloco('160px', 12, 20)}
        {bloco('min(420px, 80%)', 64, 18)}
        {bloco('min(260px, 60%)', 14, 48)}
        {bloco('100%', 180, 18)}
        {bloco('100%', 120, 18)}
        {bloco('100%', 120, 0)}
      </div>
    </div>
  )
}
