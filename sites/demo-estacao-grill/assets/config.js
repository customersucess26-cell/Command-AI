/* Configuração do site. Para um cliente novo, troque os valores abaixo e suba as fotos em img/pratos/.
   Este arquivo é público: só a chave "anon" do Supabase, nunca a "service_role". */
window.LOJA = {
  nome: "Estação Grill",                       // nome do restaurante (topo, abertura, rodapé, título da aba)
  letra: "E",                          // letra do monograma
  slogan: "SUSHI · POKE · ORIENTAL",          // linha pequena abaixo do nome
  tipo: "RESTAURANTE",                 // linha entre os traços, no topo
  selo: "SALMÃO CORTADO NA HORA · CENTRO DE PONTA GROSSA · DESDE A PRIMEIRA PEÇA · ",  // frase que gira em volta do prato
  frase: "Sushi, pokes e cozinha oriental no Centro de Ponta Grossa.",               // frase do rodapé
  horarioCurto: "Todos os dias · 11h às 14h e 18h30 às 22h",                         // aparece no quadro do menu
  horarios: ["Almoço: todos os dias, 11h às 14h", "Jantar: todos os dias, 18h30 às 22h"],
  endereco: "Rua Doutor Paula Xavier, 854 · Centro",
  cidade: "Ponta Grossa · PR",
  mapa: "https://www.google.com/maps/search/?api=1&query=-25.102335602721837,-50.16112198722511",                            // link do Google Maps (vazio = busca pelo nome e endereço)
  telefone: "(42) 9850-9460",
  // WhatsApp que recebe as reservas: DDD + número. Na demonstração, é o WhatsApp da Bistrô Connect.
  cardapioDigital: "https://bistroconnect.com.br/l/estacao-grill",  // botões "Pedir agora" e "Pedir pelo cardápio digital"
  whatsapp: "42999006578",
  instagram: "@estacaogrillpg",                       // ex.: "@ebano.restaurante" (vazio = não aparece)
  cor: "#BDBDBD",                      // cor principal (dourado)
  corClara: "#FFFFFF",              // tom claro da cor principal (títulos em itálico, preços)
  corSecundaria: "#6F6F6F",            // cor das folhas e do botão verde
  // Supabase do restaurante (opcional). Vazio = cardápio do próprio site.
  supabaseUrl: "",
  supabaseKey: "",
  recursos: { pedidos: false }
};
