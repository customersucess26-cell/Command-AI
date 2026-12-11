/* Configuração do site. Para um cliente novo, troque os valores abaixo e suba as fotos em img/pratos/.
   Este arquivo é público: só a chave "anon" do Supabase, nunca a "service_role". */
window.LOJA = {
  nome: "Estrela Gastrobar",                       // nome do restaurante (topo, abertura, rodapé, título da aba)
  letra: "E",                          // letra do monograma
  slogan: "GASTROBAR · PONTA GROSSA",          // linha pequena abaixo do nome
  tipo: "GASTROBAR",                 // linha entre os traços, no topo
  selo: "BUFFET NO ALMOÇO · À LA CARTE À NOITE · HAPPY HOUR E MÚSICA AO VIVO · ",  // frase que gira em volta do prato
  frase: "Buffet no almoço, à la carte à noite, happy hour e música ao vivo.",               // frase do rodapé
  horarioCurto: "Todos os dias · 11h às 23h30",                         // aparece no quadro do menu
  horarios: ["Todos os dias: 11h às 23h30", "Almoço: buffet por quilo", "Happy hour: terça a sexta, 17h às 19h30"],
  endereco: "Rua Osório de Almeida Taques, 400 · Estrela",
  cidade: "Ponta Grossa · PR",
  mapa: "",                            // link do Google Maps (vazio = busca pelo nome e endereço)
  telefone: "(42) 2702-0484",
  // WhatsApp que recebe as reservas: DDD + número. Na demonstração, é o WhatsApp da Bistrô Connect.
  whatsapp: "42999006578",
  instagram: "@estrelagastrobar",                       // ex.: "@ebano.restaurante" (vazio = não aparece)
  cor: "#D2A85B",                      // cor principal (dourado)
  corClara: "#F0D49A",              // tom claro da cor principal (títulos em itálico, preços)
  corSecundaria: "#8E1C22",            // cor das folhas e do botão verde
  // Supabase do restaurante (opcional). Vazio = cardápio do próprio site.
  supabaseUrl: "",
  supabaseKey: "",
  recursos: { pedidos: false }
};
