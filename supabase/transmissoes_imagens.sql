-- Imagens das transmissões: troca 6 sem qualidade e preenche 19 cards vazios.
-- Mexe só na coluna image_url destas 25. Não toca em usuários, textos nem datas.
-- Se você já trocou a imagem de alguma no painel, ela fica como está. Pode rodar de novo sem problema.
-- Para voltar atrás: transmissoes_imagens_desfazer.sql

UPDATE transmissoes AS t
SET image_url = v.nova
FROM (VALUES
  -- 62: Abulafia no manuscrito Luz do Intelecto, 1285
  ('abraham-abulafia-o-cabalista-que-queria-transformar-letras-em-profecia', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Abulafia.png/1280px-Abulafia.png', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQZcY06Y3zv_AuwZGw76M1gCYDB_qgc8TzVAhOVcUpNXA&s=10'),
  -- 59: Rembrandt, velho, possivelmente um rabino, c. 1645
  ('o-zohar-a-anatomia-do-livro-do-esplendor', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Portrait_of_an_Old_Man_%28Possibly_a_Rabbi%29%2C_Rembrandt_van_Rijn%2C_c._1645%2C_The_Leiden_Collection%2C_New_York_City.jpg/1280px-Portrait_of_an_Old_Man_%28Possibly_a_Rabbi%29%2C_Rembrandt_van_Rijn%2C_c._1645%2C_The_Leiden_Collection%2C_New_York_City.jpg', 'https://bibliot3ca.com/wp-content/uploads/2021/12/image-13.png'),
  -- 58: Paracelso, ateliê de Rubens
  ('paracelso-e-a-alquimia-medica-a-revolucao-do-medico-filosofo', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Paracelsus_%28Theophrastus_Bombastus_von_Hohenheim%29_by_Peter_Paul_Rubens_workshop.jpg/1280px-Paracelsus_%28Theophrastus_Bombastus_von_Hohenheim%29_by_Peter_Paul_Rubens_workshop.jpg', 'https://bibliot3ca.com/wp-content/uploads/2021/12/image-13.png'),
  -- 57: A Tábua na gravura de Khunrath
  ('a-tabua-de-esmeralda-comentario-verso-a-verso-do-texto-mais-influente-do-hermetismo', 'https://upload.wikimedia.org/wikipedia/commons/2/29/Smaragdtafel_-_Amphitheatrum_sapientiae_aeternae.jpg', 'https://ozigurate.com.br/wp-content/uploads/2021/04/khunrath-tabula_smaragdina.jpg'),
  -- 45: O sol negro do Splendor Solis
  ('o-nigredo-e-a-grande-obra-os-dois-mapas-que-todo-alquimista-precisa-conhecer', 'https://upload.wikimedia.org/wikipedia/commons/1/10/Splendor_Solis_19_dark_sun.jpg', 'https://static.wixstatic.com/media/a034dc_a9ff1f24194b42e0874335ee60235b83~mv2.jpg/v1/fill/w_476,h_404,al_c,q_80,enc_avif,quality_auto/a034dc_a9ff1f24194b42e0874335ee60235b83~mv2.jpg'),
  -- 37: Joseph Wright, O Alquimista
  ('mercurio-enxofre-e-sal-a-trindade-alquimica-que-explica-tudo', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Hennig_Brand_%28Joseph_Wright%29.jpeg/1280px-Hennig_Brand_%28Joseph_Wright%29.jpeg', 'https://opontodentrodocirculo.wordpress.com/wp-content/uploads/2015/09/319405_449819788384860_612650735_n.jpg?w=840'),
  -- 61: Glindoni, John Dee diante de Elizabeth I
  ('a-monada-hieroglifica-o-simbolo-em-que-john-dee-quis-guardar-o-universo', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Henry_Gillard_Glindoni_-_John_Dee_performing_an_experiment_before_Queen_Elizabeth_I.jpg/1280px-Henry_Gillard_Glindoni_-_John_Dee_performing_an_experiment_before_Queen_Elizabeth_I.jpg', ''),
  -- 60: Códice II de Nag Hammadi
  ('os-evangelhos-gnosticos-de-nag-hammadi-o-que-os-textos-redescobertos-revelam', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Nag_Hammadi_Codex_II.jpg/1280px-Nag_Hammadi_Codex_II.jpg', ''),
  -- 42: Philippe de Champaigne, Vanitas
  ('putrefactio-a-decomposicao-que-nenhum-alquimista-pode-pular', 'https://upload.wikimedia.org/wikipedia/commons/2/24/Philippe_de_Champaigne_Still-Life_with_a_Skull.JPG', ''),
  -- 41: Joseph Wright, Vesúvio em erupção
  ('calcinatio-o-fogo-que-nao-purifica-mas-sim-destroi', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Joseph_Wright_of_Derby_-_Vesuvius_in_Eruption%2C_with_a_View_over_the_Islands_in_the_Bay_of_Naples_-_Google_Art_Project.jpg/1280px-Joseph_Wright_of_Derby_-_Vesuvius_in_Eruption%2C_with_a_View_over_the_Islands_in_the_Bay_of_Naples_-_Google_Art_Project.jpg', ''),
  -- 38: Doré, o Empíreo de Dante
  ('os-eons-e-o-pleroma-a-anatomia-do-divino-na-cosmologia-gnostica', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Paradiso_Canto_31_%28148200393%29.jpg/1280px-Paradiso_Canto_31_%28148200393%29.jpg', ''),
  -- 34: William Blake, O Ancião dos Dias
  ('o-demiurgo-o-criador-que-nao-e-o-deus-supremo', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Europe_a_Prophecy%2C_copy_D%2C_object_1_%28Bentley_1%2C_Erdman_i%2C_Keynes_i%29_British_Museum.jpg/1280px-Europe_a_Prophecy%2C_copy_D%2C_object_1_%28Bentley_1%2C_Erdman_i%2C_Keynes_i%29_British_Museum.jpg', ''),
  -- 31: Robert Fludd, o espelho da natureza, 1617
  ('o-principio-da-correspondencia-como-ler-o-invisivel-no-visivel', 'https://upload.wikimedia.org/wikipedia/commons/a/ac/Anima_Mundi_%28by_Robert_Fludd%2C_Utriusque_Cosmi_Historia%2C_1617%29.png', ''),
  -- 28: O sol nascente do Splendor Solis
  ('citrinitas-a-aurora-que-precede-o-ouro', 'https://upload.wikimedia.org/wikipedia/commons/3/3a/Splendor_Solis_22_sun_rising_over_city.jpg', ''),
  -- 22: Bruegel, A Queda dos Anjos Rebeldes
  ('os-arcontes-as-forcas-que-mantem-a-alma-adormecida', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Pieter_Bruegel_the_Elder_-_The_Fall_of_the_Rebel_Angels_-_Google_Art_ProjectFXD.jpg/1280px-Pieter_Bruegel_the_Elder_-_The_Fall_of_the_Rebel_Angels_-_Google_Art_ProjectFXD.jpg', ''),
  -- 19: Bruegel, A Torre de Babel
  ('a-torre-e-o-mundo-os-dois-arcanos-que-toda-vida-encontra', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project_-_edited.jpg/1280px-Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project_-_edited.jpg', ''),
  -- 12: Gravura do Musaeum Hermeticum
  ('a-tabua-de-esmeralda-o-segredo-que-atravessou-os-milenios', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Musaeum_hermeticum-Emblem_A050.jpg/1280px-Musaeum_hermeticum-Emblem_A050.jpg', ''),
  -- 9: Saenredam, A Caverna de Platão, 1604
  ('a-gnose-como-conhecimento-libertador-alem-da-ilusao-material', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Jan_Pietersz_Saenredam_after_Cornelis_Cornelisz_van_Haarlem%2C_Plato%27s_Cave%2C_1604%2C_NGA_62542.jpg/1280px-Jan_Pietersz_Saenredam_after_Cornelis_Cornelisz_van_Haarlem%2C_Plato%27s_Cave%2C_1604%2C_NGA_62542.jpg', ''),
  -- 5: Caspar David Friedrich, costa ao luar
  ('albedo-o-alvorecer-da-alma-e-o-espelhamento-da-consciencia', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Caspar_David_Friedrich_-_K%C3%BCste_bei_Mondschein.jpg/1280px-Caspar_David_Friedrich_-_K%C3%BCste_bei_Mondschein.jpg', ''),
  -- 56: O rei e a rainha do Splendor Solis
  ('as-bodas-quimicas-de-christian-rosenkreuz-uma-leitura-do-grande-texto-rosacruz', 'https://upload.wikimedia.org/wikipedia/commons/8/87/Splendor_Solis_04_solar_king_and_lunar_queen_meet.jpg', ''),
  -- 50: O Templo da Rosa-Cruz, Schweighardt
  ('os-manifestos-rosacruzes-a-fraternidade-que-apareceu-e-desapareceu', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/27/Templeofrosycross_highres.png/1280px-Templeofrosycross_highres.png', ''),
  -- 48: A Bíblia Kennicott
  ('o-alfabeto-sagrado-as-letras-hebraicas-como-estrutura-da-criacao', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Kennicott_Bible.jpg/1280px-Kennicott_Bible.jpg', ''),
  -- 47: Os mineiros do Splendor Solis
  ('a-materia-prima-o-que-os-alquimistas-realmente-buscavam', 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Splendor_Solis_05_miners_excavating_hill.jpg', ''),
  -- 24: Caravaggio, A Incredulidade de São Tomé
  ('o-evangelho-de-tome-114-ditos-que-contradizem-tudo-que-voce-aprendeu', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/The_Incredulity_of_Saint_Thomas-Caravaggio_%281601-2%29.jpg/1280px-The_Incredulity_of_Saint_Thomas-Caravaggio_%281601-2%29.jpg', ''),
  -- 14: Doré, Paraíso Perdido
  ('os-arcontes-e-o-labirinto-da-materia-a-cosmologia-gnostica-e-o-caminho-da-libertacao', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Paradise_Lost_12.jpg/1280px-Paradise_Lost_12.jpg', '')
) AS v(slug, nova, antiga)
WHERE t.slug = v.slug
  AND COALESCE(t.image_url, '') = v.antiga
RETURNING t.number, t.title;
