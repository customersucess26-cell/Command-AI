/* =========================================================================
   CONFIGURAÇÃO DA LOJA
   Tudo que muda de uma loja para outra fica aqui: nome, WhatsApp, regras de
   frete e desconto, e o catálogo. O resto do site lê daqui.
   ========================================================================= */
window.LOJA = {
  nome: 'Anallu Cavalcante',
  assinatura: 'Store',
  /* Marcas da curadoria (aparecem numa faixa; deixe [] para esconder) */
  marcas: ['FARM Rio'],
  /* Brinde: sacola personalizada nas compras acima deste valor (0 = sem brinde) */
  brindeAcima: 799,
  instagram: 'anallucavalcante',

  /* DEMONSTRAÇÃO: true enquanto o site é apresentado sem os dados reais da loja.
     - os botões de WhatsApp mostram, numa janela, a mensagem que chegaria para a loja
       (o pedido completo, a dúvida sobre a peça, o look montado);
     - os depoimentos de exemplo aparecem, com o aviso de que são exemplo.
     Para publicar: preencha whatsapp, email e cnpj e troque para false. */
  demonstracao: true,

  /* WhatsApp com DDI e DDD, só números. Ex.: 5581999998888
     Enquanto estiver com zeros, os botões de WhatsApp mostram a mensagem numa janela. */
  whatsapp: '5500000000000',
  email: '',               /* ex.: contato@anallucavalcante.com.br (vazio = não aparece) */
  cnpj: '',                /* ex.: 12.345.678/0001-90 (vazio = não aparece no rodapé) */
  /* Usados pelo atendimento (chat). Vazio = o chat manda a cliente perguntar no WhatsApp. */
  endereco: '',            /* ex.: 'Rua X, 123, Boa Viagem, Recife/PE' */
  horario: '',             /* ex.: 'de segunda a sábado, das 9h às 18h' */

  /* ATENDIMENTO COM IA (opcional, para o futuro). Vazio = o chat do site responde sozinho,
     com as regras e o catálogo deste arquivo, sem custo. Para ligar uma IA, cole aqui o
     endereço do Chat Trigger do n8n (ver LEIA-ME). Se a IA não responder, o chat volta
     a responder sozinho. */
  chatbot: '',

  /* Medição de visitas e anúncios. Vazio = desligado.
     Só carregam depois que a cliente aceita no aviso de cookies (LGPD). */
  metaPixel: '',           /* ID do Pixel da Meta, só números. Ex.: '123456789012345' */
  googleAnalytics: '',     /* ID do Google Analytics 4. Ex.: 'G-ABC123XYZ' */
  cidade: 'Brasil',

  freteGratisAcima: 299,   /* R$ */
  descontoPix: 5,          /* % no PIX */
  parcelasSemJuros: 6,
  parcelaMinima: 30,       /* R$ por parcela */
  cupomBoasVindas: { codigo: 'BEMVINDA10', desconto: 10 }, /* % na 1ª compra */
  descontoLook: 10,        /* % ao levar o look completo */

  /* Fotos: coloque os arquivos na pasta img/ com o nome indicado em cada item.
     Sem a foto, o site mostra uma ilustração no lugar (nunca uma imagem quebrada). */
  fotos: {
    hero: 'img/capa.jpg',   /* capa: foto deitada (16:9), a modelo à direita e o lado esquerdo livre para o texto */
    look: 'img/look.jpg',
    banner: 'img/banner.jpg',
    monte: 'img/monte.jpg',
    boasvindas: 'img/boasvindas.jpg',
    colecao: 'img/colecao.webp'
  }
};

/* forma = ilustração usada enquanto não há foto:
   vestido, vestido-longo, blazer, saia, calca, blusa, conjunto, bolsa, scarpin, colete, bota, jaqueta
   PREÇOS: valores de exemplo. Troque pelos preços reais da loja. */
window.CATEGORIAS = [
  { id: 'vestidos',  nome: 'Vestidos',          forma: 'vestido' },
  { id: 'conjuntos', nome: 'Conjuntos e calças', forma: 'conjunto' },
  { id: 'casacos',   nome: 'Casacos',           forma: 'blazer' },
  { id: 'blusas',    nome: 'Blusas e tricôs',   forma: 'blusa' },
  { id: 'calcados',  nome: 'Calçados',          forma: 'bota' },
  { id: 'bolsas',    nome: 'Bolsas',            forma: 'bolsa' }
];

/* Atalhos de estilo: listas prontas que abrem como uma categoria
   (ex.: #loja/a-festa). Servem para links do Instagram e do WhatsApp. */
window.ATALHOS = [
  { id: 'a-florais',   nome: 'Florais e estampados', curto: 'Florais', forma: 'vestido-longo',
    ids: ['longo-amarelo', 'farm-floral', 'ai-vestido-azul', 'vestido-verde', 'longo-azul', 'conjunto-laranja', 'conjunto-vermelho', 'ai-macacao-vermelho'] },
  { id: 'a-casacos',   nome: 'Casacos', forma: 'blazer', categoria: 'casacos' },
  { id: 'a-festa',     nome: 'Para a festa', curto: 'Festa', forma: 'vestido-longo',
    ids: ['longo-vermelho', 'vestido-vermelho-curto', 'vestido-rosa', 'vestido-offwhite', 'farm-floral', 'longo-azul', 'ai-macacao-vermelho', 'macacao-lima'] },
  { id: 'a-alfaiataria', nome: 'Alfaiataria', forma: 'calca',
    ids: ['conjunto-amarelo', 'ai-camisa-laco', 'ai-pantalona-preta', 'ai-pantalona-creme', 'ai-calca-caramelo', 'ai-camisa-salvia', 'trench-caramelo'] },
  { id: 'a-longos',    nome: 'Vestidos longos', curto: 'Longos', forma: 'vestido-longo', categoria: 'vestidos', formas: ['vestido-longo'] }
];

function P(id, nome, categoria, forma, preco, extra) {
  var p = { id: id, nome: nome, categoria: categoria, forma: forma, preco: preco, img: 'img/produtos/' + id + '.jpg' };
  for (var k in extra) p[k] = extra[k];
  return p;
}
var PP_G = ['PP', 'P', 'M', 'G', 'GG'], P_G = ['P', 'M', 'G'], PES = ['34', '35', '36', '37', '38', '39'];

window.PRODUTOS = [
  /* Coleção Assinatura (fotos das modelos de IA) */
  P('ai-vestido-azul', 'Vestido Midi Floral Azul', 'vestidos', 'vestido', 349.9, { selo: 'Coleção Assinatura', cores: [['Azul royal', '#2448A8']], tamanhos: PP_G }),
  P('ai-camisa-salvia', 'Camisa Sálvia Manga Bufante', 'blusas', 'blusa', 189.9, { selo: 'Coleção Assinatura', cores: [['Sálvia', '#6F9483']], tamanhos: PP_G }),
  P('ai-macacao-vermelho', 'Macacão Pantalona Estampa Vermelha', 'conjuntos', 'conjunto', 399.9, { selo: 'Coleção Assinatura', cores: [['Vermelho e nude', '#C8202A']], tamanhos: PP_G }),
  P('ai-camisa-laco', 'Camisa Preta com Laço Off-white', 'blusas', 'blusa', 229.9, { selo: 'Coleção Assinatura', cores: [['Preto', '#1C1917']], tamanhos: PP_G }),
  P('ai-chemise', 'Vestido Chemise Chocolate com Cinto', 'vestidos', 'vestido', 359.9, { selo: 'Coleção Assinatura', cores: [['Chocolate', '#5A2E1A']], tamanhos: PP_G }),
  P('ai-pantalona-creme', 'Calça Pantalona Alfaiataria Creme', 'conjuntos', 'calca', 259.9, { selo: 'Coleção Assinatura', cores: [['Creme', '#EEE3CF']], tamanhos: PP_G }),
  P('ai-trico-preto', 'Suéter Tricô Preto Decote V', 'blusas', 'blusa', 179.9, { selo: 'Coleção Assinatura', cores: [['Preto', '#1C1917']], tamanhos: PP_G }),
  P('ai-calca-caramelo', 'Calça Alfaiataria Caramelo', 'conjuntos', 'calca', 259.9, { selo: 'Coleção Assinatura', cores: [['Caramelo', '#9A5A32']], tamanhos: PP_G }),
  P('ai-pantalona-preta', 'Calça Pantalona Preta', 'conjuntos', 'calca', 249.9, { selo: 'Coleção Assinatura', cores: [['Preto', '#1C1917']], tamanhos: PP_G }),
  P('farm-floral', 'Vestido Longo Floral FARM Rio', 'vestidos', 'vestido-longo', 798, { selo: 'FARM Rio', cores: [['Floral amarelo', '#D9A520']], tamanhos: PP_G }),
  P('trench-caramelo', 'Trench Coat Caramelo com Cinto', 'casacos', 'blazer', 489.9, { selo: 'News da semana', cores: [['Caramelo', '#7B4A2C']], tamanhos: P_G }),
  P('longo-azul', 'Vestido Longo Estampa Azul', 'vestidos', 'vestido-longo', 389.9, { selo: 'Mais vendido', cores: [['Azul e branco', '#2F5D9A']], tamanhos: PP_G }),
  P('conjunto-vermelho', 'Conjunto Estampado Cropped e Pantalona', 'conjuntos', 'conjunto', 459.9, { selo: 'Novo', cores: [['Vermelho e off', '#B3262A']], tamanhos: P_G }),
  P('casaco-pelo', 'Casaco Longo Gola de Pelo', 'casacos', 'blazer', 549.9, { precoDe: 629.9, cores: [['Bege', '#CDB48F']], tamanhos: P_G }),
  P('vestido-vermelho-curto', 'Vestido Curto Transpassado', 'vestidos', 'vestido', 249.9, { precoDe: 299.9, cores: [['Vermelho', '#D32424']], tamanhos: P_G }),
  P('jaqueta-couro', 'Jaqueta Bomber Couro Ecológico', 'casacos', 'jaqueta', 389.9, { selo: 'Mais vendido', cores: [['Preto', '#1C1917']], tamanhos: P_G }),
  P('conjunto-amarelo', 'Conjunto Alfaiataria Colete e Calça', 'conjuntos', 'conjunto', 479.9, { cores: [['Amarelo', '#EED77A']], tamanhos: PP_G }),
  P('vestido-onca', 'Vestido Longo Animal Print', 'vestidos', 'vestido-longo', 369.9, { cores: [['Onça', '#8A5A2B']], tamanhos: P_G }),
  P('bota-western', 'Bota Western com Tachas', 'calcados', 'bota', 649.9, { selo: 'Exclusivo', cores: [['Café', '#3B2A22']], tamanhos: PES }),
  P('camisa-couro', 'Camisa Couro Ecológico Caramelo', 'blusas', 'blusa', 279.9, { cores: [['Caramelo', '#8E5A2E']], tamanhos: P_G }),
  P('longo-vermelho', 'Vestido Longo Frente Única com Fenda', 'vestidos', 'vestido-longo', 359.9, { cores: [['Vermelho', '#C81E2C']], tamanhos: PP_G }),
  P('conjunto-laranja', 'Conjunto Kimono Estampado', 'conjuntos', 'conjunto', 429.9, { precoDe: 499.9, cores: [['Laranja', '#E5862F']], tamanhos: P_G }),
  P('casaco-trico', 'Cardigã Tricô Gola de Pelo', 'blusas', 'blusa', 329.9, { selo: 'Novo', cores: [['Preto e off', '#3A332D']], tamanhos: P_G }),
  P('vestido-verde', 'Vestido Midi Bordado Verde', 'vestidos', 'vestido', 339.9, { cores: [['Verde oliva', '#6C7656']], tamanhos: P_G }),
  P('bota-preta', 'Bota Cano Alto Couro', 'calcados', 'bota', 599.9, { cores: [['Preto', '#1C1917']], tamanhos: PES }),
  P('macacao-lima', 'Macacão Frente Única Lima', 'conjuntos', 'conjunto', 349.9, { cores: [['Lima', '#C9C46B']], tamanhos: P_G }),
  P('sueter-saia', 'Suéter Tricô Ombro a Ombro', 'blusas', 'blusa', 219.9, { cores: [['Off-white', '#E9E4DA']], tamanhos: P_G }),
  P('vestido-rosa', 'Vestido Assimétrico Rosa', 'vestidos', 'vestido', 289.9, { cores: [['Rosa', '#E3A9C4']], tamanhos: P_G }),
  P('bolsa-caramelo', 'Bolsa Couro Caramelo', 'bolsas', 'bolsa', 459.9, { selo: 'Últimas peças', cores: [['Caramelo', '#7A4B2A']], tamanhos: ['Único'] }),
  P('trico-menta', 'Suéter Tricô Gola Alta Menta', 'blusas', 'blusa', 199.9, { cores: [['Menta', '#86B9AD']], tamanhos: P_G }),
  P('longo-amarelo', 'Vestido Longo Floral Amarelo', 'vestidos', 'vestido-longo', 459.9, { cores: [['Amarelo', '#F0D27A']], tamanhos: P_G }),
  P('vestido-offwhite', 'Vestido Curto Off-white Texturizado', 'vestidos', 'vestido', 259.9, { cores: [['Off-white', '#EFE9DD']], tamanhos: P_G }),
  P('sandalia', 'Papete Couro com Fivelas', 'calcados', 'scarpin', 299.9, { cores: [['Caramelo', '#7A4A2A']], tamanhos: PES })
];

/* Vitrine da página inicial: só três seleções, uma fileira cada.
   O resto do catálogo abre pelo menu ou pelas categorias.
   Na vitrine só entram peças com foto no fundo bege de estúdio. Ainda sem essa foto (precisam
   de foto nova): trench-caramelo, vestido-onca, bota-western, sandalia. */
window.VITRINE = [
  { id: 'destaques',   nome: 'Destaques',     ids: ['ai-vestido-azul', 'longo-azul', 'ai-macacao-vermelho', 'conjunto-vermelho', 'ai-chemise', 'vestido-verde', 'ai-camisa-laco', 'vestido-vermelho-curto'] },
  { id: 'lancamentos', nome: 'Lançamentos',   ids: ['jaqueta-couro', 'ai-calca-caramelo', 'trico-menta', 'camisa-couro', 'casaco-trico', 'conjunto-laranja', 'sueter-saia', 'bota-preta'] },
  { id: 'vendidos',    nome: 'Mais vendidos', ids: ['longo-vermelho', 'ai-pantalona-preta', 'bolsa-caramelo', 'camisa-marrom', 'vestido-rosa', 'ai-trico-preto', 'macacao-lima', 'bota-preta'] }
];

window.LOOK = {
  titulo: 'O look já vem montado',
  subtitulo: 'Camisa sálvia, pantalona creme e bolsa caramelo. Serve do escritório ao happy hour.',
  pecas: ['ai-camisa-salvia', 'ai-pantalona-creme', 'bolsa-caramelo']
};

/* "Monte seu look": cada parte do quadro e as categorias que ela aceita.
   A primeira parte aparece grande, à esquerda. */
window.MONTE = {
  minimoDesconto: 3, /* peças para ganhar o desconto (usa descontoLook) */
  /* look que já aparece montado na primeira visita (o botão Limpar esvazia) */
  sugestao: { principal: { id: 'ai-vestido-azul' }, calcado: { id: 'sandalia' }, bolsa: { id: 'bolsa-caramelo' } },
  partes: [
    { id: 'principal', nome: 'Peça principal', dica: 'Vestido, conjunto ou macacão', categorias: ['vestidos', 'conjuntos'], forma: 'vestido-longo' },
    { id: 'cima',      nome: 'Blusa ou tricô', dica: 'Para compor ou sobrepor', categorias: ['blusas'], forma: 'blusa' },
    { id: 'casaco',    nome: 'Casaco',         dica: 'Trench, jaqueta ou casaco', categorias: ['casacos'], forma: 'jaqueta' },
    { id: 'calcado',   nome: 'Calçado',        dica: 'Bota, papete ou salto', categorias: ['calcados'], forma: 'bota' },
    { id: 'bolsa',     nome: 'Bolsa',          dica: 'Para fechar o look', categorias: ['bolsas'], forma: 'bolsa' }
  ]
};

/* DEPOIMENTOS
   Os 3 abaixo são EXEMPLOS para a apresentação (exemplo: true): só aparecem com
   demonstracao: true, e com o aviso de que são exemplo. Antes de publicar, troque por
   depoimentos reais de clientes (com autorização delas) e apague o exemplo: true.
   Depoimento inventado é propaganda enganosa (CDC, art. 37).
   peca: id da peça que a cliente comprou (aparece com foto e link). */
window.DEPOIMENTOS = [
  { exemplo: true, nome: 'Juliana M.', cidade: 'Recife, PE', peca: 'ai-vestido-azul',
    texto: 'Usei no batizado da minha sobrinha e não parei de receber elogio. O tamanho veio certinho, do jeito que me indicaram pelo WhatsApp.' },
  { exemplo: true, nome: 'Camila R.', cidade: 'Caruaru, PE', peca: 'ai-calca-caramelo',
    texto: 'A calça tem um caimento lindo e quase não amassa. Uso no trabalho e no fim de semana. Já pedi a preta também.' },
  { exemplo: true, nome: 'Fernanda L.', cidade: 'João Pessoa, PB', peca: 'bolsa-caramelo',
    texto: 'Chegou rápido e numa embalagem caprichada, parecia presente. A bolsa é ainda mais bonita pessoalmente.' }
];
