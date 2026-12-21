# Mapa da jornada: os cinco momentos

```
Capa → Consentimento → Família (real ou exemplo) → Dificuldades e prioridade → Rotina e objetivos → MAPA DA FAMÍLIA
                                                                                                   │
        ┌──────────────────────────────────────────────────────────────────────────────────────────┘
        ▼
  1 ACOLHER ──► 2 ENTENDER ──► 3 ORIENTAR ──► 4 DESENVOLVER ──► 5 AVALIAR E CELEBRAR ──┐
        ▲                                                                              │
        └──────────────────────── novo ciclo (mesmo foco, novo foco ou pausa) ◄─────────┘
```

| Momento | O que a família vive | Onde está no app | Dados gravados |
|---|---|---|---|
| **1. Acolher** | Consentimento claro, cadastro com apelidos, dificuldades, uma prioridade, momentos de conflito, comunicação, rotina e objetivos. Recebe o **Mapa da Família**: um retrato, não um rótulo. | Capa → Primeiros passos; Perfil → Mapa da família | `familia` (consent, dificuldades, prioridade, momentos, objetivos, comunicacao, rotina), `kids[].interesses` |
| **2. Entender** | Escolhe a situação mais parecida na **Central de situações** (23 situações, filtros por idade e tema, busca com sinônimos). Se a busca tem palavras de risco, aparece o protocolo de segurança antes de tudo. | Pais → Preciso de ajuda agora | — |
| **3. Orientar** | Cada situação tem 8 blocos: acolhimento, o que pode estar acontecendo (hipóteses, nunca diagnóstico), o que a pesquisa diz, o que fazer agora, o que dizer, o que evitar, plano prático e quando procurar ajuda. Pode perguntar à orientadora com IA (se conectada) ou abrir as técnicas do Almanaque. | Central → situação; Orientadora; Almanaque | `salvos` |
| **4. Desenvolver** | Começa o plano de 14 dias com um filho: marca a ação do dia, faz os acompanhamentos dos dias 3, 7 e 14 (o que funcionou, o que não funcionou, o que ajustar). Os filhos fazem missões fora da tela no Modo filho. A rotina, o check-in e o tempo especial continuam. | Minha jornada; Modo filho; Início | `planos[]` (dias, acomp), `missoesFeitas`, `diario` |
| **5. Avaliar e celebrar** | Termômetro semanal da família (5 indicadores, de 1 a 5) comparado só com as semanas anteriores da própria família. Depois de 4 semanas, **revisão do ciclo**: o que fizeram, do que se orgulham, e a decisão sobre o próximo foco. | Evolução → Família; Minha jornada → Revisão do ciclo | `semanal`, `revisoes` |

## Regras que atravessam a jornada

- Nenhuma nota para crianças, nenhuma competição entre irmãos, nenhum ranking.
- Missões nunca são castigo e não dependem do tempo de tela.
- O app incentiva sair do app: o Modo filho diz que pode fechar depois de escolher a missão.
- Em risco, o app mostra o que fazer e quem chamar sem depender da IA.
- "Próximos passos" em Minha jornada sempre aponta uma ação concreta.
