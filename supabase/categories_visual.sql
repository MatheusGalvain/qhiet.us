-- ══════════════════════════════════════════════════════════
-- Imagem, frase, crédito e recorte das categorias, editáveis no /control
-- Execute uma vez no Supabase SQL Editor. Pode rodar de novo sem problema.
-- Não apaga nada, e só preenche campos vazios.
-- ══════════════════════════════════════════════════════════

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS image_url      text,
  ADD COLUMN IF NOT EXISTS tagline        text,
  ADD COLUMN IF NOT EXISTS artwork_credit text,
  ADD COLUMN IF NOT EXISTS focus_y        smallint;

-- Pasta pública das imagens enviadas pelo painel.
-- Só o servidor grava nela, depois de conferir se quem envia é admin.
INSERT INTO storage.buckets (id, name, public)
  VALUES ('categorias', 'categorias', true)
  ON CONFLICT (id) DO NOTHING;

-- Faz a API enxergar as colunas novas na hora
NOTIFY pgrst, 'reload schema';

-- ── Preenche as seis categorias com as pinturas atuais ──
-- Só completa campo vazio: o que você já tiver mudado no painel fica como está.
UPDATE public.categories AS c SET
  image_url      = v.image_url,
  tagline        = COALESCE(c.tagline, v.tagline),
  artwork_credit = COALESCE(c.artwork_credit, v.artwork_credit),
  focus_y        = COALESCE(c.focus_y, v.focus_y)
FROM (VALUES
  ('hermetismo', '/assets/categorias/hermetismo.jpg', 'O universo é mental, e o que está em cima responde ao que está embaixo.', 'Hermes Trismegisto, piso da Catedral de Siena, 1488', 6),
  ('kaballah', '/assets/categorias/kaballah.jpg', 'Dez sefirot, vinte e dois caminhos e as letras que deram forma ao mundo.', 'Moisés com as Tábuas da Lei, Rembrandt, 1659', 29),
  ('gnose', '/assets/categorias/gnose.jpg', 'A centelha presa na matéria e o conhecimento que a devolve à origem.', 'O Ancião dos Dias, William Blake, 1794', 36),
  ('alquimia', '/assets/categorias/alquimia.jpg', 'Do nigredo ao rubedo: transmutar o metal era também transmutar a alma.', 'O Alquimista, Joseph Wright of Derby, 1771', 58),
  ('tarot', '/assets/categorias/tarot.jpg', 'Vinte e dois arcanos maiores para ler a jornada humana.', 'A Cartomante, Georges de La Tour, século XVII', 10),
  ('rosacruz', '/assets/categorias/rosacruz.jpg', 'A rosa que floresce sobre a cruz e a fraternidade que ninguém encontrou.', 'Templo da Rosacruz, Theophilus Schweighardt, 1618', 31)
) AS v(slug, image_url, tagline, artwork_credit, focus_y)
WHERE c.slug = v.slug AND c.image_url IS NULL;
