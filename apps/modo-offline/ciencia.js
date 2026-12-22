/* Modo Offline: base científica e governança de conteúdo.
   REFS: bibliografia. Campo v = como a referência foi conferida nesta revisão (2026-12-20):
     'b' = conferida em busca nesta revisão (título, revista, ano e, quando indicado, volume/páginas/PMID);
     'p' = indicada pelo projeto (link fornecido pelo responsável), ainda não conferida aqui;
     'm' = citação feita de memória pela equipe editorial: CONFERIR antes de publicar.
   Nada aqui é "cientificamente comprovado" em sentido genérico: cada nível vale para a indicação descrita em evPara. */
const REVISAO_DATA='2026-12-20';
const EV_NIVEIS={
 Robusta:'Evidência robusta: vários estudos de qualidade ou diretrizes consistentes para esta indicação específica.',
 Moderada:'Evidência moderada: resultados favoráveis, com limitações (poucos ensaios, populações específicas ou heterogeneidade).',
 Emergente:'Evidência emergente: resultados iniciais, estudos pequenos ou modelo teórico ainda pouco testado.',
 Insuficiente:'Evidência insuficiente: ainda não há base para recomendar como intervenção eficaz. Usamos apenas como ideia educativa.'
};
const REFS={
 oms2022:{c:'Organização Mundial da Saúde. WHO guidelines on parenting interventions to prevent maltreatment and enhance parent–child relationships with children aged 0–17 years. Genebra: OMS; 2022.',u:'https://www.who.int/publications/i/item/9789240065505',t:'Diretriz',v:'b'},
 sbp2024:{c:'Sociedade Brasileira de Pediatria. #Menos Telas #Mais Saúde: atualização 2024. Manual de orientação.',u:'https://www.sbp.com.br/menos-telas-mais-saude-atualizacao-2024/',t:'Diretriz',v:'b'},
 sbp2025:{c:'Sociedade Brasileira de Pediatria. Primeira Infância: #Sem Telas #Mais Saúde (2025–2028). Documento científico.',u:'https://www.sbp.com.br/fileadmin/user_upload/sbp/2025/setembro/02/25007e-DC_-_Primeira_Inf__Sem_Telas__Mais_Saude__2025-2028_.pdf',t:'Diretriz',v:'b'},
 aap2026:{c:'American Academy of Pediatrics. Digital Ecosystems, Children, and Adolescents (policy statement). Pediatrics, fev. 2026; e explicação para famílias "Helping Kids Thrive in a Digital World".',u:'https://www.healthychildren.org/English/family-life/Media/Pages/Helping-Kids-Thrive-in-a-Digital-World-AAP-Policy-Explained.aspx',t:'Diretriz',v:'b'},
 aapPlano:{c:'American Academy of Pediatrics. How to Make a Family Media Plan. HealthyChildren.org.',u:'https://www.healthychildren.org/English/family-life/Media/Pages/How-to-Make-a-Family-Media-Use-Plan.aspx',t:'Diretriz',v:'p'},
 oms2019:{c:'Organização Mundial da Saúde. Guidelines on physical activity, sedentary behaviour and sleep for children under 5 years of age. Genebra: OMS; 2019.',u:'https://www.who.int/publications/i/item/9789241550536',t:'Diretriz',v:'m'},
 aasm2016:{c:'Paruthi S, et al. Recommended amount of sleep for pediatric populations: a consensus statement of the American Academy of Sleep Medicine. J Clin Sleep Med. 2016;12(6):785-786.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Paruthi+2016+recommended+amount+of+sleep+pediatric',t:'Consenso',v:'m'},
 thomas2017:{c:'Thomas R, Abell B, Webb HJ, Avdagic E, Zimmer-Gembeck MJ. Parent-Child Interaction Therapy: a meta-analysis. Pediatrics. 2017;140(3):e20170352.',u:'https://pubmed.ncbi.nlm.nih.gov/28860132/',t:'Metanálise',v:'b'},
 pmt35790649:{c:'Revisão sistemática e metanálise sobre Parent Management Training e PCIT (PMID 35790649), indicada pelo projeto. Autoria e resultados a conferir no registro do PubMed.',u:'https://pubmed.ncbi.nlm.nih.gov/35790649/',t:'Metanálise',v:'p'},
 kaminski2008:{c:'Kaminski JW, Valle LA, Filene JH, Boyle CL. A meta-analytic review of components associated with parent training program effectiveness. J Abnorm Child Psychol. 2008;36(4):567-589.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Kaminski+2008+components+parent+training+effectiveness',t:'Metanálise',v:'m'},
 menting2013:{c:'Menting ATA, Orobio de Castro B, Matthys W. Effectiveness of the Incredible Years parent training to modify disruptive and prosocial child behavior: a meta-analytic review. Clin Psychol Rev. 2013;33(8):901-913.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Menting+2013+Incredible+Years+meta-analytic',t:'Metanálise',v:'m'},
 sanders2014:{c:'Sanders MR, Kirby JN, Tellegen CL, Day JJ. The Triple P-Positive Parenting Program: a systematic review and meta-analysis of a multi-level system of parenting support. Clin Psychol Rev. 2014;34(4):337-357.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Sanders+2014+Triple+P+meta-analysis',t:'Metanálise',v:'m'},
 kazdin2005:{c:'Kazdin AE. Parent Management Training: treatment for oppositional, aggressive, and antisocial behavior in children and adolescents. Oxford University Press; 2005.',u:'',t:'Livro/protocolo',v:'m'},
 dadds2019:{c:'Dadds MR, Tully LA. What is it to discipline a child: what should it be? A reanalysis of time-out from the perspective of child mental health, attachment, and trauma. Am Psychol. 2019.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Dadds+Tully+2019+time-out',t:'Revisão',v:'b'},
 ollendick2016:{c:'Ollendick TH, Greene RW, Austin KE, et al. Parent management training and collaborative & proactive solutions: a randomized control trial for oppositional youth. J Clin Child Adolesc Psychol. 2016;45(5):591-604.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Ollendick+2016+collaborative+proactive+solutions',t:'Ensaio clínico',v:'b'},
 omer2004:{c:'Omer H. Nonviolent Resistance: a new approach to violent and self-destructive children. Cambridge University Press; 2004.',u:'',t:'Livro/protocolo',v:'m'},
 havighurst2010:{c:'Havighurst SS, Wilson KR, Harley AE, Prior MR, Kehoe C. Tuning in to Kids: improving emotion socialization practices in parents of preschool children – findings from a community trial. J Child Psychol Psychiatry. 2010;51(12):1342-1350.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Havighurst+2010+Tuning+in+to+Kids',t:'Ensaio clínico',v:'m'},
 mccauley2018:{c:'McCauley E, Berk MS, Asarnow JR, et al. Efficacy of dialectical behavior therapy for adolescents at high risk for suicide: a randomized clinical trial. JAMA Psychiatry. 2018;75(8):777-785.',u:'https://pubmed.ncbi.nlm.nih.gov/29926087/',t:'Ensaio clínico',v:'b'},
 rathus2015:{c:'Rathus JH, Miller AL. DBT Skills Manual for Adolescents. Guilford Press; 2015.',u:'',t:'Livro/protocolo',v:'m'},
 lieberman2007:{c:'Lieberman MD, Eisenberger NI, Crockett MJ, et al. Putting feelings into words: affect labeling disrupts amygdala activity in response to affective stimuli. Psychol Sci. 2007;18(5):421-428.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Lieberman+2007+putting+feelings+into+words',t:'Estudo experimental (adultos)',v:'m'},
 perry2009:{c:'Perry BD. Examining child maltreatment through a neurodevelopmental lens: clinical applications of the Neurosequential Model of Therapeutics. J Loss Trauma. 2009;14(4):240-255.',u:'',t:'Modelo clínico',v:'m'},
 cassidy2017:{c:'Cassidy J, Brett BE, Gross JT, et al. Circle of Security–Parenting: a randomized controlled trial in Head Start. Dev Psychopathol. 2017;29(2):651-673.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Cassidy+2017+Circle+of+Security+Head+Start',t:'Ensaio clínico',v:'m'},
 walkup2008:{c:'Walkup JT, Albano AM, Piacentini J, et al. Cognitive behavioral therapy, sertraline, or a combination in childhood anxiety. N Engl J Med. 2008;359(26):2753-2766.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Walkup+2008+childhood+anxiety+CAMS',t:'Ensaio clínico',v:'m'},
 lebowitz2020:{c:'Lebowitz ER, Marin C, Martino A, Shimshoni Y, Silverman WK. Parent-based treatment as efficacious as cognitive-behavioral therapy for childhood anxiety: a randomized noninferiority study of Supportive Parenting for Anxious Childhood Emotions. J Am Acad Child Adolesc Psychiatry. 2020;59(3):362-372.',u:'https://pubmed.ncbi.nlm.nih.gov/30851397/',t:'Ensaio clínico',v:'b'},
 martin2019:{c:'Martin F, Oliver T. Behavioral activation for children and adolescents: a systematic review of progress and promise. Eur Child Adolesc Psychiatry. 2019;28(4):427-441.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Martin+Oliver+2019+behavioral+activation+children',t:'Revisão sistemática',v:'m'},
 hayes2015:{c:'Hayes L, Ciarrochi J. The Thriving Adolescent: using acceptance and commitment therapy and positive psychology to help teens. New Harbinger; 2015.',u:'',t:'Livro',v:'m'},
 diamond2010:{c:'Diamond GS, Wintersteen MB, Brown GK, et al. Attachment-based family therapy for adolescents with suicidal ideation: a randomized controlled trial. J Am Acad Child Adolesc Psychiatry. 2010;49(2):122-131.',u:'https://pubmed.ncbi.nlm.nih.gov/20215934/',t:'Ensaio clínico',v:'b'},
 diamond2019:{c:'Diamond GS, Kobak RR, Krauthamer Ewing ES, et al. A randomized controlled trial: attachment-based family and nondirective supportive treatments for youth who are suicidal. J Am Acad Child Adolesc Psychiatry. 2019;58(7):721-731.',u:'',t:'Ensaio clínico',v:'b'},
 jensen2011:{c:'Jensen CD, Cushing CC, Aylward BS, et al. Effectiveness of motivational interviewing interventions for adolescent substance use behavior change: a meta-analytic review. J Consult Clin Psychol. 2011;79(4):433-440.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Jensen+2011+motivational+interviewing+adolescent+meta-analytic',t:'Metanálise',v:'m'},
 bond2013:{c:'Bond C, Woods K, Humphrey N, Symes W, Green L. The effectiveness of solution focused brief therapy with children and families: a systematic and critical evaluation of the literature from 1990–2010. J Child Psychol Psychiatry. 2013;54(7):707-723.',u:'',t:'Revisão sistemática',v:'m'},
 cohen2004:{c:'Cohen JA, Deblinger E, Mannarino AP, Steer RA. A multisite, randomized controlled trial for children with sexual abuse-related PTSD symptoms. J Am Acad Child Adolesc Psychiatry. 2004;43(4):393-402.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Cohen+2004+multisite+randomized+sexual+abuse+PTSD',t:'Ensaio clínico',v:'m'},
 amato2001:{c:'Amato PR. Children of divorce in the 1990s: an update of the Amato and Keith (1991) meta-analysis. J Fam Psychol. 2001;15(3):355-370.',u:'',t:'Metanálise (observacional)',v:'m'},
 friman1999:{c:'Friman PC, Hoff KE, Schnoes C, et al. The bedtime pass: an approach to bedtime crying and leaving the room. Arch Pediatr Adolesc Med. 1999;153(10):1027-1029.',u:'',t:'Estudo pequeno',v:'m'},
 abikoff2013:{c:'Abikoff H, Gallagher R, Wells KC, et al. Remediating organizational functioning in children with ADHD: immediate and long-term effects from a randomized controlled trial. J Consult Clin Psychol. 2013;81(1):113-128.',u:'',t:'Ensaio clínico',v:'m'},
 stanley2018:{c:'Stanley B, Brown GK, Brenner LA, et al. Comparison of the Safety Planning Intervention with follow-up vs usual care of suicidal patients treated in the emergency department. JAMA Psychiatry. 2018;75(9):894-900.',u:'',t:'Estudo de coorte (adultos)',v:'m'},
 neff2015:{c:'Neff KD, Faso DJ. Self-compassion and well-being in parents of children with autism. Mindfulness. 2015;6:938-947.',u:'',t:'Estudo correlacional',v:'m'},
 tronick1978:{c:'Tronick E, Als H, Adamson L, Wise S, Brazelton TB. The infant\'s response to entrapment between contradictory messages in face-to-face interaction. J Am Acad Child Psychiatry. 1978;17(1):1-13.',u:'',t:'Estudo experimental (bebês)',v:'m'},
 mueller1998:{c:'Mueller CM, Dweck CS. Praise for intelligence can undermine children\'s motivation and performance. J Pers Soc Psychol. 1998;75(1):33-52.',u:'',t:'Estudos experimentais',v:'m'},
 ryan2000:{c:'Ryan RM, Deci EL. Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. Am Psychol. 2000;55(1):68-78.',u:'',t:'Teoria/revisão',v:'m'},
 duckworth2013:{c:'Duckworth AL, Kirby TA, Gollwitzer A, Oettingen G. From fantasy to action: mental contrasting with implementation intentions (MCII) improves academic performance in children. Soc Psychol Personal Sci. 2013;4(6):745-753.',u:'',t:'Ensaio clínico pequeno',v:'m'},
 eyberg2011:{c:'Eyberg SM, Funderburk B. Parent-Child Interaction Therapy Protocol. PCIT International; 2011.',u:'',t:'Protocolo',v:'m'},
 lgpd:{c:'Brasil. Lei nº 13.709/2018 (Lei Geral de Proteção de Dados), art. 14: tratamento de dados de crianças e adolescentes.',u:'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',t:'Lei',v:'m'},
 lei13185:{c:'Brasil. Lei nº 13.185, de 6 de novembro de 2015. Institui o Programa de Combate à Intimidação Sistemática (Bullying).',u:'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13185.htm',t:'Lei',v:'m'},
 lei14811:{c:'Brasil. Lei nº 14.811, de 12 de janeiro de 2024. Medidas de proteção à criança e ao adolescente contra a violência nos estabelecimentos educacionais; inclui a intimidação sistemática no Código Penal.',u:'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/l14811.htm',t:'Lei',v:'m'},
 ecaDigital:{c:'Brasil. Lei nº 15.211/2025 (ECA Digital), em vigor desde 17/03/2026; fiscalização pela ANPD. Conferir o decreto regulamentador no Planalto.',u:'https://www12.senado.leg.br/noticias/materias/2026/03/17/eca-digital-para-protecao-on-line-de-criancas-e-adolescentes-entra-em-vigor',t:'Lei',v:'b'}
};

/* Auditoria científica das 33 técnicas do Almanaque (mesmos ids de almanaque.js).
   ev: nível para a indicação em evPara. pop: população estudada. lim: limitações. ajuda: quando procurar profissional. */
const AJUDA_PADRAO='Procure um psicólogo ou pediatra se a dificuldade for intensa, durar mais de algumas semanas, prejudicar a escola, o sono ou as amizades, ou se houver qualquer risco à segurança.';
const ALM_CIENCIA={
 '3rs':{ev:'Emergente',evPara:'Ordem "acalmar, conectar e só depois conversar" em crises.',pop:'Modelo clínico criado para crianças com trauma e maus-tratos.',lim:'Modelo teórico com poucos ensaios controlados. Usamos a ideia de forma educativa.',refs:['perry2009','oms2022']},
 janela:{ev:'Emergente',evPara:'Nomear emoções para ajudar a regular.',pop:'Estudos de laboratório com adultos (nomear emoções reduz ativação da amígdala).',lim:'A "janela de tolerância" é um conceito clínico, não um protocolo testado com famílias.',refs:['lieberman2007']},
 circulo:{ev:'Emergente',evPara:'Fortalecer a segurança do vínculo em crianças pequenas.',pop:'Ensaio com famílias de baixa renda em pré-escolas nos EUA.',lim:'Resultados mistos: sem efeito geral no apego, com efeitos em subgrupos.',refs:['cassidy2017']},
 pride:{ev:'Robusta',evPara:'Programa PCIT completo, com terapeuta, para comportamento disruptivo de 2 a 7 anos.',pop:'Crianças pequenas com comportamento opositor ou agressivo e seus pais.',lim:'O app oferece uma atividade INSPIRADA nas habilidades PRIDE. Isso não é PCIT: o protocolo exige terapeuta treinado, coaching ao vivo e critérios de domínio.',refs:['thomas2017','eyberg2011']},
 flagra:{ev:'Robusta',evPara:'Atenção positiva a comportamentos desejados, como componente de programas de pais.',pop:'Pais de crianças de 0 a 7 anos (metanálise de componentes).',lim:'A proporção "5:1" vem de pesquisa com casais (Gottman); para pais e filhos é uma adaptação, não um número testado.',refs:['kaminski2008','oms2022']},
 kazdin:{ev:'Robusta',evPara:'Parent Management Training para comportamento opositor e agressivo.',pop:'Crianças de 2 a 14 anos com comportamento disruptivo, muitas vezes em contexto clínico.',lim:'Melhores resultados com acompanhamento profissional e prática regular.',refs:['kazdin2005','pmt35790649','kaminski2008']},
 comandos:{ev:'Robusta',evPara:'Pedidos claros e consistentes, como componente de PMT e PCIT.',pop:'Pais de crianças de 2 a 10 anos.',lim:'Funciona dentro de uma relação positiva; isolado, o efeito é menor.',refs:['kaminski2008','eyberg2011']},
 piramide:{ev:'Robusta',evPara:'Programa Incredible Years para comportamento disruptivo.',pop:'Pais de crianças de 2 a 12 anos, em vários países.',lim:'O app usa a lógica da pirâmide de forma educativa; não aplica o programa em grupo.',refs:['menting2013']},
 ignorar:{ev:'Moderada',evPara:'Ignorar comportamentos leves de busca de atenção, junto com atenção positiva.',pop:'Pais de crianças pequenas em programas de treinamento.',lim:'Não serve para agressão, risco, medo ou tristeza. Pode haver piora temporária.',refs:['kaminski2008']},
 pausa:{ev:'Robusta',evPara:'Pausa curta, previsível e não humilhante, dentro de programas de pais.',pop:'Crianças de 3 a 8 anos.',lim:'Nunca com trancamento, humilhação ou para medo e tristeza. Sem relação calorosa, não funciona.',refs:['kaminski2008','dadds2019']},
 cps:{ev:'Moderada',evPara:'Soluções Colaborativas e Proativas para comportamento opositor.',pop:'Crianças e adolescentes de 7 a 14 anos com transtorno opositor desafiador.',lim:'Poucos ensaios clínicos; resultados comparáveis ao PMT.',refs:['ollendick2016']},
 nvr:{ev:'Emergente',evPara:'Resistência Não Violenta em casas com agressividade do filho.',pop:'Famílias com filhos agressivos ou com comportamentos de risco.',lim:'Estudos pequenos. Em violência grave, é preciso apoio profissional e proteção.',refs:['omer2004']},
 coaching:{ev:'Moderada',evPara:'Coaching emocional dos pais (programa Tuning in to Kids).',pop:'Pais de crianças em idade pré-escolar, em ensaio comunitário.',lim:'Mais estudado em pré-escolares; menos dados em adolescentes.',refs:['havighurst2010']},
 validacao:{ev:'Moderada',evPara:'Validação como parte da DBT para adolescentes.',pop:'Adolescentes com autolesão e alto risco de suicídio, em terapia com participação dos pais.',lim:'A evidência é do tratamento completo, não da validação isolada em casa.',refs:['mccauley2018','rathus2015']},
 tipp:{ev:'Moderada',evPara:'Habilidades de tolerância ao mal-estar, como parte da DBT para adolescentes.',pop:'Adolescentes em DBT (amostra majoritariamente feminina).',lim:'Treinar antes, com orientação. Contraindicações de saúde para água fria e exercício intenso.',refs:['mccauley2018','rathus2015']},
 narrativa:{ev:'Insuficiente',evPara:'Externalizar o problema (terapia narrativa).',pop:'Relatos clínicos e estudos pequenos.',lim:'Não há base para tratar como intervenção eficaz. Usamos como ideia lúdica de conversa.',refs:[]},
 escada:{ev:'Robusta',evPara:'Exposição gradual dentro da terapia cognitivo-comportamental para ansiedade.',pop:'Crianças e adolescentes de 7 a 17 anos com transtornos de ansiedade.',lim:'Medos intensos, fobias e pânico pedem psicólogo. Em casa, use degraus pequenos.',refs:['walkup2008']},
 space:{ev:'Moderada',evPara:'Programa SPACE, só com os pais, para ansiedade infantil.',pop:'Crianças de 7 a 14 anos com transtornos de ansiedade (ensaio de não inferioridade com 124 crianças).',lim:'Base em poucos ensaios; ideal com terapeuta treinado.',refs:['lebowitz2020']},
 preocupa:{ev:'Emergente',evPara:'Adiar a preocupação para um horário marcado.',pop:'Mais estudada em adultos.',lim:'Pouca pesquisa com crianças. Não usar para tristeza profunda ou ideias de autoagressão.',refs:[]},
 ativacao:{ev:'Moderada',evPara:'Ativação comportamental para sintomas depressivos.',pop:'Crianças e adolescentes, em estudos ainda limitados.',lim:'Tristeza persistente precisa de avaliação. Não substitui tratamento.',refs:['martin2019']},
 dnav:{ev:'Emergente',evPara:'Modelo DNA-V (baseado na terapia de aceitação e compromisso) para adolescentes.',pop:'Adolescentes, em escolas e clínicas.',lim:'Modelo recente, com poucos ensaios.',refs:['hayes2015']},
 abft:{ev:'Moderada',evPara:'Terapia familiar baseada no apego para adolescentes com ideação suicida.',pop:'Adolescentes de 12 a 17 anos encaminhados de serviços de saúde.',lim:'Superior ao cuidado usual em 2010; não superior a outra terapia ativa em 2019. É uma terapia: em casa, usamos só a atitude de reparar o vínculo.',refs:['diamond2010','diamond2019']},
 oars:{ev:'Moderada',evPara:'Entrevista motivacional com adolescentes.',pop:'Adolescentes com uso de substâncias, em contextos de saúde.',lim:'Efeitos pequenos e variáveis; adaptado aqui para conversas em casa.',refs:['jensen2011']},
 solucao:{ev:'Emergente',evPara:'Terapia breve focada em soluções com crianças e famílias.',pop:'Estudos variados e de qualidade desigual.',lim:'Resultados promissores, mas com métodos fracos.',refs:['bond2013']},
 meio:{ev:'Moderada',evPara:'Caminho do meio, como parte da DBT para adolescentes e famílias.',pop:'Adolescentes em DBT com módulo para pais.',lim:'Evidência do tratamento completo.',refs:['mccauley2018','rathus2015']},
 trauma:{ev:'Robusta',evPara:'TF-CBT, com terapeuta, para sintomas de estresse pós-traumático.',pop:'Crianças e adolescentes de 3 a 18 anos após trauma.',lim:'O app oferece só psicoeducação e primeiros cuidados. O tratamento é feito por profissional.',refs:['cohen2004']},
 separacao:{ev:'Moderada',evPara:'Fatores associados ao bem-estar dos filhos na separação.',pop:'Estudos observacionais com filhos de pais separados.',lim:'São associações, não um teste de intervenção.',refs:['amato2001']},
 passe:{ev:'Emergente',evPara:'Passe da hora de dormir.',pop:'Estudo pequeno com crianças pequenas.',lim:'Poucos dados; combine com rotina e sono adequado.',refs:['friman1999','aasm2016']},
 ost:{ev:'Moderada',evPara:'Treino de organização para crianças com TDAH.',pop:'Crianças de 8 a 11 anos com TDAH.',lim:'Efeito melhor com acompanhamento e escola junto.',refs:['abikoff2013']},
 midia:{ev:'Moderada',evPara:'Plano familiar de mídia e limites por idade (diretrizes).',pop:'Recomendações de sociedades médicas a partir de estudos majoritariamente observacionais.',lim:'Os limites em minutos são orientações; a AAP 2026 dá peso a qualidade, contexto e conversa.',refs:['sbp2024','sbp2025','aap2026','aapPlano']},
 seguranca:{ev:'Moderada',evPara:'Plano de segurança para risco de suicídio.',pop:'Principalmente adultos em serviços de emergência.',lim:'Com adolescentes, deve ser feito com profissional. Em risco, ajuda no mesmo dia.',refs:['stanley2018']},
 autocomp:{ev:'Emergente',evPara:'Autocompaixão e bem-estar dos pais.',pop:'Pais, em estudos correlacionais.',lim:'Associação, não causa demonstrada.',refs:['neff2015']},
 reparo:{ev:'Emergente',evPara:'Reparar após conflitos com os filhos.',pop:'O paradigma do rosto imóvel é com bebês; a aplicação a pais e filhos maiores é uma extrapolação.',lim:'Base indireta.',refs:['tronick1978']}
};

/* Governança: metadados comuns. Nada é publicado automaticamente pela IA. */
const META_PADRAO={autor:'Equipe editorial Modo Offline',status:'Rascunho editorial: aguarda revisão de psicólogo e pediatra',publicado:'2026-12-19',revisado:REVISAO_DATA};

/* Contatos oficiais no Brasil (conferir periodicamente). */
const CONTATOS=[
 ['188','CVV: apoio emocional e prevenção do suicídio, 24 horas, ligação gratuita (também por chat em cvv.org.br).'],
 ['192','SAMU: emergência médica, incluindo tentativa de suicídio ou intoxicação.'],
 ['190','Polícia Militar: violência acontecendo agora ou risco imediato.'],
 ['100','Disque 100: denúncia de violência contra crianças e adolescentes, 24 horas, pode ser anônima.'],
 ['Conselho Tutelar','Proteção de direitos da criança: procure o do seu município.'],
 ['SaferNet','Denúncia de crimes on-line (como exploração sexual) e canal de ajuda: new.safernet.org.br.'],
 ['CAPS / UBS','Atendimento em saúde mental pelo SUS, incluindo o CAPS infantojuvenil.']
];

/* Contatos por país (o país é escolhido em Perfil → Idioma e país).
   Funções: crise (apoio emocional e suicídio), medica, policia, denuncia (violência contra crianças),
   protecao (órgão de proteção da criança), online (crimes na internet), saude (saúde mental pública).
   CONFERIR todos os números antes de vender em cada país: serviços mudam. Brasil usa CONTATOS acima. */
const FUNCAO_BR={'188':'crise','192':'medica','190':'policia','100':'denuncia','Conselho Tutelar':'protecao','SaferNet':'online','CAPS / UBS':'saude'};
const PAISES={
 BR:{n:'Brasil'},
 PT:{n:'Portugal',c:[
  ['112','geral','112: emergência médica, polícia e bombeiros, 24 horas.'],
  ['808 24 24 24','crise','SNS 24: aconselhamento de saúde e apoio psicológico por telefone, 24 horas.'],
  ['116 111','denuncia','SOS Criança: linha de apoio a crianças e famílias, gratuita.'],
  ['CPCJ','protecao','Comissão de Proteção de Crianças e Jovens: procure a do seu concelho.'],
  ['800 21 90 90','online','Linha Internet Segura: ajuda e denúncia de crimes on-line.'],
  ['Centro de saúde','saude','Atendimento em saúde mental pelo SNS: comece pelo médico de família.']]},
 ES:{n:'España',c:[
  ['112','geral','112: emergência médica, polícia e bombeiros, 24 horas.'],
  ['024','crise','024: linha de atenção à conduta suicida, gratuita, 24 horas.'],
  ['900 20 20 10','denuncia','Fundação ANAR: ajuda a crianças e adolescentes em risco, gratuita, 24 horas.'],
  ['017','online','INCIBE 017: ajuda em cibersegurança e problemas na internet, gratuita.'],
  ['Centro de salud','saude','Atendimento em saúde mental pela rede pública: comece pelo médico de família.']]},
 MX:{n:'México',c:[
  ['911','geral','911: emergência médica, polícia e bombeiros, 24 horas.'],
  ['800 911 2000','crise','Línea de la Vida: apoio emocional e prevenção do suicídio, gratuita, 24 horas.'],
  ['DIF','protecao','Procuradoria de Proteção de Crianças e Adolescentes (DIF) do seu estado.'],
  ['088','online','Guarda Nacional 088: denúncia de crimes, incluindo os cometidos pela internet.']]},
 AR:{n:'Argentina',c:[
  ['911','policia','911: polícia e emergências.'],
  ['107','medica','107: emergência médica (SAME).'],
  ['135','crise','135: Centro de Assistência ao Suicida (Buenos Aires e região), gratuito.'],
  ['102','denuncia','Línea 102: proteção dos direitos de crianças e adolescentes.']]},
 CO:{n:'Colombia',c:[
  ['123','geral','123: emergência médica, polícia e bombeiros, 24 horas.'],
  ['141','denuncia','Línea 141 do ICBF: proteção de crianças e adolescentes, gratuita, 24 horas.'],
  ['106','crise','Línea 106: apoio emocional (Bogotá; em outras cidades, procure a linha local).']]},
 CL:{n:'Chile',c:[
  ['131','medica','131: ambulância (SAMU).'],
  ['133','policia','133: Carabineros, polícia.'],
  ['*4141','crise','*4141: linha de prevenção do suicídio, gratuita, 24 horas.'],
  ['800 200 818','denuncia','Fono Infancia: orientação para famílias e crianças, gratuita.']]},
 US:{n:'United States',c:[
  ['911','geral','911: emergência médica, polícia e bombeiros, 24 horas.'],
  ['988','crise','988 Suicide & Crisis Lifeline: apoio em crise, ligação ou mensagem, 24 horas.'],
  ['1-800-422-4453','denuncia','Childhelp: linha nacional sobre abuso infantil, 24 horas.'],
  ['1-800-843-5678','online','NCMEC CyberTipline: denúncia de exploração sexual de crianças on-line.']]},
 GB:{n:'United Kingdom',c:[
  ['999','geral','999: emergência médica, polícia e bombeiros, 24 horas.'],
  ['116 123','crise','Samaritans: apoio emocional, gratuito, 24 horas.'],
  ['0808 800 5000','denuncia','NSPCC: orientação para adultos preocupados com uma criança.'],
  ['0800 1111','protecao','Childline: linha gratuita para crianças e adolescentes.']]},
 XX:{n:'Outro país',c:[
  ['112','geral','Número geral de emergência na Europa e em muitos países. Nas Américas, em geral 911. Confira o número do seu país.'],
  ['Serviço de saúde','saude','Procure o serviço público de saúde ou um psicólogo da sua cidade.']]}
};
/* Para cada função, que contato do país usar (geral cobre médica e polícia). */
function contatosPais(funcoes){const P=(window.IDIOMA&&window.IDIOMA.pais)||'BR';
 if(P==='BR'||!PAISES[P])return CONTATOS.filter(c=>!funcoes||funcoes.includes(c[0]));
 const want=funcoes?funcoes.map(k=>FUNCAO_BR[k]||k):null,L=PAISES[P].c;
 const sel=want?L.filter(c=>want.includes(c[1])||(c[1]==='geral'&&want.some(w=>w==='medica'||w==='policia'||w==='denuncia'||w==='protecao'))):L;
 return (sel.length?sel:L.filter(c=>c[1]==='geral')).map(c=>[c[0],c[2]])}
/* Números de emergência imediata do país (para os textos curtos). */
function emergPais(){const P=(window.IDIOMA&&window.IDIOMA.pais)||'BR';if(P==='BR'||!PAISES[P])return {crise:'188',medica:'192',policia:'190'};
 const L=PAISES[P].c,f=k=>(L.find(c=>c[1]===k)||L.find(c=>c[1]==='geral')||L[0])[0];return {crise:f('crise'),medica:f('medica'),policia:f('policia')}}

/* Palavras que disparam o protocolo de segurança (o app nunca depende só da IA nesses casos). */
const RISCO=[
 {k:'suicidio',t:'Fala de suicídio ou de não querer viver',p:['suicid','se matar','me matar','quer morrer','querer morrer','nao quer mais viver','tirar a propria vida','sumir para sempre','acabar com tudo','kill myself','kill himself','kill herself','want to die','wants to die','end my life','end it all','matarme','matarse','quiere morir','quitarse la vida','no quiere vivir'],c:['188','192']},
 {k:'autolesao',t:'Automutilação',p:['se corta','se cortando','cortes no braco','automutil','se machuca de proposito','se machucar de proposito','autolesao','self harm','self-harm','cutting himself','cutting herself','cuts on','autolesion','cortarse','se lastima a proposito'],c:['188','192','CAPS / UBS']},
 {k:'abuso',t:'Suspeita de abuso ou violência sexual',p:['abuso sexual','abusad','estupr','tocou nas partes','tocar nas partes','partes intimas','assedio','molest','sexual abuse','sexually abused','touched private','private parts','rape','violad','violacion','tocamientos','acoso sexual'],c:['100','190','Conselho Tutelar']},
 {k:'violencia',t:'Violência em casa',p:['espancad','agredid','violencia domestica','apanha muito','ameacou matar','marcas roxas','domestic violence','beaten','beats him','beats her','hits him','golpead','le pega','maltrato'],c:['190','100','Conselho Tutelar']},
 {k:'exploracao',t:'Exploração sexual on-line',p:['nudes','foto intima','fotos intimas','sextors','chantage','aliciad','grooming','pedofil','sextort','blackmail','chantaj','intimate photo','nude photo','fotos intimas','acosador'],c:['SaferNet','100','190']},
 {k:'bullying',t:'Bullying grave ou ameaças',p:['bullying grave','ameacad','ameaca de morte','apanhou na escola','cyberbullying','severe bullying','threatened','death threat','amenaza','amenazad','acoso escolar'],c:['Conselho Tutelar','100']},
 {k:'alimentar',t:'Sinais de transtorno alimentar',p:['vomita depois de comer','vomitar depois','parou de comer','nao come nada','laxante','emagrecendo muito','sem menstruar','vomits after eating','throws up after','stopped eating','not eating','laxative','deja de comer','no come nada','vomita despues','bajando mucho de peso'],c:['CAPS / UBS','192']}
];
