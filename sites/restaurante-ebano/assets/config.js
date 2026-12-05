/* Configuração do site. Para um cliente novo, troque os valores abaixo e suba as fotos em img/pratos/.
   Este arquivo é público: só a chave "anon" do Supabase, nunca a "service_role". */
window.LOJA = {
  nome: "Ébano",                       // nome do restaurante (topo, abertura, rodapé, título da aba)
  letra: "É",                          // letra do monograma
  slogan: "ALTA GASTRONOMIA",          // linha pequena abaixo do nome
  tipo: "RESTAURANTE",                 // linha entre os traços, no topo
  selo: "UMA JORNADA GASTRONÔMICA · À LUZ BAIXA · DESDE O PRIMEIRO GARFO · ",  // frase que gira em volta do prato
  frase: "Uma jornada gastronômica em um ambiente requintado.",               // frase do rodapé
  horarioCurto: "Terça a domingo · a partir das 19h",                         // aparece no quadro do menu
  horarios: ["Ter a qui: 19h às 23h", "Sex e sáb: 19h à 0h", "Dom: 12h às 16h"],
  endereco: "Rua das Oliveiras, 120 · Centro",
  cidade: "Ponta Grossa · PR",
  mapa: "",                            // link do Google Maps (vazio = busca pelo nome e endereço)
  telefone: "(42) 99900-6578",
  // WhatsApp que recebe as reservas: DDD + número. Na demonstração, é o WhatsApp da Bistrô Connect.
  whatsapp: "42999006578",
  instagram: "",                       // ex.: "@ebano.restaurante" (vazio = não aparece)
  cor: "#C9B07A",                      // cor principal (dourado)
  corSecundaria: "#6F7D52",            // cor das folhas e do botão verde
  // Supabase do restaurante (opcional). Vazio = cardápio do próprio site.
  supabaseUrl: "",
  supabaseKey: "",
  recursos: { pedidos: false }
};
