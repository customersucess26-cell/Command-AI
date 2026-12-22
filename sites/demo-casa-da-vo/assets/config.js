/* Configuração do site. Para um cliente novo, troque os valores abaixo e suba as fotos em img/pratos/.
   Este arquivo é público: só a chave "anon" do Supabase, nunca a "service_role". */
window.LOJA = {
  nome: "Casa da Vó",                       // nome do restaurante (topo, abertura, rodapé, título da aba)
  letra: "V",                          // letra do monograma
  slogan: "GASTRONOMIA · PONTA GROSSA",          // linha pequena abaixo do nome
  tipo: "COMIDA CASEIRA",                 // linha entre os traços, no topo
  selo: "COMIDA CASEIRA · FEITA COM CARINHO · NA CASA DA VÓ · ",  // frase que gira em volta do prato
  frase: "Comida caseira, feita com carinho de vó.",               // frase do rodapé
  horarioCurto: "Segunda a sábado · almoço",                         // aparece no quadro do menu
  horarios: ["Segunda a sexta: 11h às 14h", "Sábado: 11h30 às 15h", "(horários a confirmar)"],
  endereco: "R. Xavier da Silva, 485 · Centro",
  cidade: "Ponta Grossa · PR",
  mapa: "",                            // link do Google Maps (vazio = busca pelo nome e endereço)
  telefone: "(42) 99994-0102",
  // WhatsApp que recebe as reservas: DDD + número. Na demonstração, é o WhatsApp da Bistrô Connect.
  whatsapp: "42999006578",
  instagram: "@casadavopg",                       // ex.: "@ebano.restaurante" (vazio = não aparece)
  cor: "#D9A55A",                      // cor principal (dourado)
  corClara: "#F0CF96",              // tom claro da cor principal (títulos em itálico, preços)
  corSecundaria: "#9A4A26",            // cor das folhas e do botão verde
  // Supabase do restaurante (opcional). Vazio = cardápio do próprio site.
  supabaseUrl: "",
  supabaseKey: "",
  recursos: { pedidos: false }
};
