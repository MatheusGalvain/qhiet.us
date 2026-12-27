'use client'

import { visualDe, type CamposVisuais } from '@/components/categorias/visual'
import EnviarImagem from './EnviarImagem'
import s from './control.module.css'

interface Props {
  slug: string
  label: string
  valor: CamposVisuais
  onChange: (campos: CamposVisuais) => void
}

/** Imagem, frase, crédito e recorte. Campo vazio usa o padrão que vem com o site. */
export default function CategoryVisualEditor({ slug, label, valor, onChange }: Props) {
  const padrao = visualDe(slug, label)
  const v = visualDe(slug, label, valor)
  const propria = Boolean(valor.image_url) && valor.image_url !== padrao.imagem

  return (
    <div className={s.visual}>
      <p className={s.titulo}>Aparência da categoria</p>

      {v.imagem ? (
        <div className={s.previas}>
          <figure>
            <div style={{ aspectRatio: '29 / 10' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.imagem} alt="" style={{ objectPosition: `50% ${v.foco}%` }} />
            </div>
            <figcaption>Na lista de categorias</figcaption>
          </figure>
          <figure>
            <div style={{ aspectRatio: '18 / 10' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.imagem} alt="" style={{ objectPosition: `50% ${v.foco}%` }} />
            </div>
            <figcaption>No topo da página</figcaption>
          </figure>
        </div>
      ) : (
        <p className={s.ajuda}>Sem imagem: a página mostra um desenho em linha.</p>
      )}

      <div className={s.linhaBotoes}>
        <EnviarImagem
          texto={v.imagem ? 'Trocar imagem' : 'Enviar imagem'}
          onEnviada={url => onChange({ image_url: url, focus_y: 50, artwork_credit: '' })}
        />
        {propria && (
          <button type="button" className={s.botao} onClick={() => onChange({ image_url: '', focus_y: null, artwork_credit: '' })}>
            {padrao.imagem ? 'Voltar à pintura original' : 'Remover imagem'}
          </button>
        )}
      </div>

      {v.imagem && (
        <label className={s.campo}>
          <span>Altura do recorte</span>
          <input
            type="range" min={0} max={100} value={v.foco}
            onChange={e => onChange({ focus_y: Number(e.target.value) })}
          />
          <small>Arraste para escolher a parte da imagem que aparece: mais ao topo ou mais à base.</small>
        </label>
      )}

      <label className={s.campo}>
        <span>Link da imagem</span>
        <input
          type="url" value={valor.image_url ?? ''} placeholder="https://"
          onChange={e => onChange({ image_url: e.target.value.trim(), artwork_credit: valor.artwork_credit })}
        />
        <small>Preenchido sozinho quando você envia uma imagem. Também aceita um link colado.</small>
      </label>

      <label className={s.campo}>
        <span>Frase</span>
        <textarea
          rows={2} maxLength={160} value={valor.tagline ?? ''} placeholder={padrao.frase || 'Uma frase curta sobre a categoria'}
          onChange={e => onChange({ tagline: e.target.value })}
        />
      </label>

      <label className={s.campo}>
        <span>Nome da obra e autor</span>
        <input
          type="text" maxLength={120} value={valor.artwork_credit ?? ''}
          placeholder={propria ? 'Ex: O Alquimista, Joseph Wright, 1771' : padrao.obra}
          onChange={e => onChange({ artwork_credit: e.target.value })}
        />
        <small>Aparece no canto da imagem. Vazio com imagem sua: não mostra nada.</small>
      </label>
    </div>
  )
}
