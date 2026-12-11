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
  /* WhatsApp com DDI e DDD, só números. Ex.: 5581999998888 */
  whatsapp: '5500000000000',
  email: 'contato@seudominio.com.br',
  cnpj: '00.000.000/0001-00',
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
    hero: 'img/hero.jpg',
    look: 'img/look.jpg',
    editorial: 'img/editorial.jpg'
  }
};

/* forma = ilustração usada enquanto não há foto:
   vestido, vestido-longo, blazer, saia, calca, blusa, conjunto, bolsa, scarpin, colete */
window.CATEGORIAS = [
  { id: 'vestidos',    nome: 'Vestidos',    forma: 'vestido' },
  { id: 'conjuntos',   nome: 'Conjuntos',   forma: 'conjunto' },
  { id: 'alfaiataria', nome: 'Alfaiataria', forma: 'blazer' },
  { id: 'saias',       nome: 'Saias',       forma: 'saia' },
  { id: 'blusas',      nome: 'Blusas',      forma: 'blusa' },
  { id: 'acessorios',  nome: 'Acessórios',  forma: 'bolsa' }
];

window.PRODUTOS = [
  { id: 'p01', nome: 'Blazer Alfaiataria Marfim', categoria: 'alfaiataria', forma: 'blazer',
    preco: 389.9, precoDe: 459.9, selo: 'Mais vendido', img: 'img/produtos/p01.jpg',
    cores: [['Marfim', '#EFE6D8'], ['Areia', '#CDB89D'], ['Preto', '#1C1917']],
    tamanhos: ['PP', 'P', 'M', 'G', 'GG'] },
  { id: 'p02', nome: 'Saia Midi Plissada', categoria: 'saias', forma: 'saia',
    preco: 229.9, selo: 'Novo', img: 'img/produtos/p02.jpg',
    cores: [['Café', '#5B4032'], ['Off-white', '#F3EEE6']],
    tamanhos: ['P', 'M', 'G'] },
  { id: 'p03', nome: 'Vestido Envelope Cetim', categoria: 'vestidos', forma: 'vestido-longo',
    preco: 319.9, precoDe: 369.9, img: 'img/produtos/p03.jpg',
    cores: [['Chocolate', '#4A3127'], ['Vinho', '#5E1F24'], ['Preto', '#1C1917']],
    tamanhos: ['P', 'M', 'G', 'GG'] },
  { id: 'p04', nome: 'Conjunto Linho Colete e Calça', categoria: 'conjuntos', forma: 'conjunto',
    preco: 449.9, selo: 'Novo', img: 'img/produtos/p04.jpg',
    cores: [['Natural', '#E4D7C3'], ['Oliva', '#6B6A4B']],
    tamanhos: ['PP', 'P', 'M', 'G'] },
  { id: 'p05', nome: 'Trench Coat Clássico com Cinto', categoria: 'alfaiataria', forma: 'blazer',
    preco: 489.9, selo: 'News da semana', img: 'img/produtos/p05.jpg',
    cores: [['Chocolate', '#5B3A2A'], ['Camel', '#A9825F']],
    tamanhos: ['P', 'M', 'G'] },
  { id: 'p06', nome: 'Blusa Ombro a Ombro Canelada', categoria: 'blusas', forma: 'blusa',
    preco: 139.9, precoDe: 169.9, selo: 'Mais vendido', img: 'img/produtos/p06.jpg',
    cores: [['Off-white', '#F3EEE6'], ['Preto', '#1C1917'], ['Mocha', '#7A5642']],
    tamanhos: ['P', 'M', 'G'] },
  { id: 'p07', nome: 'Vestido Midi Um Ombro Só', categoria: 'vestidos', forma: 'vestido',
    preco: 299.9, img: 'img/produtos/p07.jpg',
    cores: [['Preto', '#1C1917'], ['Areia', '#CDB89D']],
    tamanhos: ['P', 'M', 'G'] },
  { id: 'p08', nome: 'Colete Alfaiataria Acinturado', categoria: 'alfaiataria', forma: 'colete',
    preco: 199.9, img: 'img/produtos/p08.jpg',
    cores: [['Marfim', '#EFE6D8'], ['Preto', '#1C1917']],
    tamanhos: ['PP', 'P', 'M', 'G'] },
  { id: 'p09', nome: 'Bolsa Estruturada Alça de Mão', categoria: 'acessorios', forma: 'bolsa',
    preco: 259.9, selo: 'Últimas peças', img: 'img/produtos/p09.jpg',
    cores: [['Off-white', '#F1EADF'], ['Caramelo', '#9A6B47'], ['Preto', '#1C1917']],
    tamanhos: ['Único'] },
  { id: 'p10', nome: 'Bota Cano Alto Bico Fino', categoria: 'acessorios', forma: 'bota',
    preco: 459.9, img: 'img/produtos/p10.jpg',
    cores: [['Caramelo', '#8A5A3C'], ['Preto', '#1C1917']],
    tamanhos: ['34', '35', '36', '37', '38', '39'] },
  { id: 'p11', nome: 'Conjunto Tweed Blazer e Saia', categoria: 'conjuntos', forma: 'conjunto',
    preco: 529.9, precoDe: 599.9, selo: 'Exclusivo', img: 'img/produtos/p11.jpg',
    cores: [['Marfim', '#EFE6D8']],
    tamanhos: ['P', 'M', 'G'] },
  { id: 'p12', nome: 'Jaqueta de Couro Ecológico', categoria: 'alfaiataria', forma: 'jaqueta',
    preco: 389.9, img: 'img/produtos/p12.jpg',
    cores: [['Preto', '#1C1917'], ['Chocolate', '#4A3127']],
    tamanhos: ['P', 'M', 'G'] },
  { id: 'p13', nome: 'Vestido Longo Estampado FARM Rio', categoria: 'vestidos', forma: 'vestido-longo',
    preco: 698, selo: 'FARM Rio', img: 'img/produtos/p13.jpg',
    cores: [['Floral amarelo', '#C99A2E'], ['Tropical', '#4E5B3A']],
    tamanhos: ['PP', 'P', 'M', 'G'] },
  { id: 'p14', nome: 'Suéter Tricô Gola Alta', categoria: 'blusas', forma: 'blusa',
    preco: 219.9, selo: 'Novo', img: 'img/produtos/p14.jpg',
    cores: [['Off-white', '#F1EADF'], ['Preto', '#1C1917']],
    tamanhos: ['P', 'M', 'G'] }
];

/* "Compre o look": peças que formam o look da vitrine */
window.LOOK = {
  titulo: '1 ocasião, 1 look',
  subtitulo: 'Trench coat chocolate, tricô off-white e bota cano alto: o look pronto para os dias frios, do trabalho ao jantar.',
  pecas: ['p05', 'p14', 'p10', 'p09']
};

window.DEPOIMENTOS = [
  { nome: 'Juliana M.', cidade: 'Recife, PE', texto: 'O blazer veste perfeitamente, tecido de qualidade e chegou super bem embalado. Já quero o próximo!' },
  { nome: 'Camila R.', cidade: 'São Paulo, SP', texto: 'Atendimento pelo WhatsApp impecável, me ajudaram com o tamanho e acertaram em cheio.' },
  { nome: 'Fernanda L.', cidade: 'Fortaleza, CE', texto: 'Peças elegantes, que eu não encontro em loja nenhuma. A troca foi rápida e sem burocracia.' },
  { nome: 'Patrícia S.', cidade: 'Brasília, DF', texto: 'Comprei o conjunto de linho para uma viagem e recebi elogios o tempo todo. Amei!' }
];
