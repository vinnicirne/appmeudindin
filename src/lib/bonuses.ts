export interface BonusSection {
  title: string
  items: string[]
}

export interface Bonus {
  id: string
  title: string
  summary: string
  outcome: string
  sections: BonusSection[]
}

export const BONUSES: Bonus[] = [
  {
    id: 'plano-7-dias-salario',
    title: 'Plano de 7 dias para organizar o salário',
    summary: 'Um roteiro dia a dia para sair do mês no escuro e enxergar para onde o salário vai.',
    outcome: 'Ao final, você terá receitas, contas fixas, vencimentos, categorias e uma primeira meta registrados no Meu Din Din.',
    sections: [
      {
        title: 'Dia 1 — Fotografe o mês atual',
        items: [
          'Registre o salário e outras receitas previstas em Extrato, separando o que já foi recebido do que ainda está a receber.',
          'Anote o saldo real disponível hoje, sem somar valores guardados em caixinhas.',
          'Abra Saúde Financeira e observe a nota inicial apenas como ponto de partida, não como julgamento.',
        ],
      },
      {
        title: 'Dia 2 — Liste as contas que não podem falhar',
        items: [
          'Cadastre moradia, contas de consumo, transporte, alimentação básica, saúde e compromissos já assumidos.',
          'Informe o vencimento de cada conta e marque como pendente o que ainda não foi pago.',
          'Confira em Pendências se alguma data ficou para trás ou vence antes da próxima receita.',
        ],
      },
      {
        title: 'Dia 3 — Separe fixo, variável e ocasional',
        items: [
          'Revise as categorias e junte lançamentos parecidos para não espalhar o mesmo gasto em vários nomes.',
          'Marque mentalmente o que se repete todo mês, o que muda conforme o uso e o que foi uma exceção.',
          'Escolha uma categoria variável para acompanhar de perto durante o restante do plano.',
        ],
      },
      {
        title: 'Dia 4 — Defina um teto possível',
        items: [
          'Em Teto de Gastos, escolha uma ou duas categorias que costumam escapar e defina um limite compatível com sua renda.',
          'Não tente cortar tudo de uma vez: o teto serve para avisar antes de o mês sair do controle.',
          'Se o limite já nasceu estourado, ajuste para um valor realista e reduza aos poucos nos próximos meses.',
        ],
      },
      {
        title: 'Dia 5 — Organize os vencimentos',
        items: [
          'Abra Pendências e ordene mentalmente o que vence primeiro.',
          'Veja se há concentração de contas logo depois do salário ou no fim do mês.',
          'Quando uma conta for paga, dê baixa no lançamento para o saldo e o diagnóstico refletirem a realidade.',
        ],
      },
      {
        title: 'Dia 6 — Crie a primeira caixinha',
        items: [
          'Em Caixinhas, crie um objetivo simples, como reserva inicial, conta anual ou um imprevisto comum.',
          'Defina um valor de partida que caiba no mês, mesmo que pequeno, e registre a movimentação.',
          'Não use dinheiro já comprometido com contas vencendo nos próximos dias.',
        ],
      },
      {
        title: 'Dia 7 — Revise e escolha a próxima ação',
        items: [
          'Volte à Saúde Financeira e compare renda comprometida, previsão de fechamento e maiores vazamentos.',
          'Escolha uma única ação prioritária para a semana seguinte: baixar uma pendência, ajustar um teto ou reforçar a caixinha.',
          'Repita a revisão toda semana; organização financeira é manutenção, não um cadastro feito uma única vez.',
        ],
      },
    ],
  },
  {
    id: 'mapa-vencimentos-dividas',
    title: 'Mapa de vencimentos e dívidas',
    summary: 'Um modelo prático para reunir contas, parcelas e dívidas em uma única visão de datas e prioridades.',
    outcome: 'Você termina com cada compromisso identificado por valor, vencimento, situação e próxima ação.',
    sections: [
      {
        title: '1. Monte o inventário completo',
        items: [
          'Para cada conta ou dívida, registre: nome, credor ou categoria, valor total, valor da parcela, vencimento, quantidade de parcelas restantes e situação atual.',
          'Inclua também contas recorrentes sem fatura, como aluguel, escola, assinaturas e ajuda familiar combinada.',
          'Se não souber um dado, escreva “confirmar” em vez de deixar em branco; dado faltando vira tarefa, não surpresa.',
        ],
      },
      {
        title: '2. Separe por situação',
        items: [
          'Vencidas: já passaram da data e precisam de contato ou pagamento prioritário.',
          'Vencem em até 7 dias: exigem dinheiro reservado agora.',
          'Vencem em 8 a 30 dias: entram no planejamento do salário atual.',
          'Parcelas futuras: não vencem neste mês, mas já comprometem os próximos.',
        ],
      },
      {
        title: '3. Priorize sem se enganar',
        items: [
          'Primeiro, proteja moradia, alimentação, transporte para trabalhar, saúde e serviços essenciais.',
          'Depois, trate vencidas que geram multa, juros, corte de serviço ou negativação.',
          'Em seguida, organize as demais por vencimento e custo do atraso, não apenas pelo menor valor.',
          'Evite pagar uma conta distante enquanto outra essencial vence antes da próxima receita.',
        ],
      },
      {
        title: '4. Transforme o mapa em lançamentos',
        items: [
          'Cadastre cada vencimento como despesa pendente no Meu Din Din, com a data correta.',
          'Para parcelas, registre as próximas datas para enxergar o compromisso depois deste mês.',
          'Dê baixa somente quando o pagamento for realmente feito; promessa de pagamento continua pendente.',
        ],
      },
      {
        title: '5. Prepare a conversa de renegociação',
        items: [
          'Antes de ligar, saiba quanto consegue pagar sem comprometer contas essenciais.',
          'Peça o valor total atualizado, condições, número de parcelas, vencimentos e custo total da proposta.',
          'Não aceite uma parcela que só cabe se tudo der certo; deixe margem para imprevistos.',
          'Guarde protocolo, proposta e comprovantes, e atualize o mapa com o novo acordo.',
        ],
      },
      {
        title: '6. Revisão semanal de 10 minutos',
        items: [
          'Confira Pendências, confirme baixas e veja o que vence até a próxima receita.',
          'Atualize valores negociados, parcelas pagas e qualquer conta nova.',
          'Se uma dívida sair do mapa, registre o motivo: paga, renegociada ou cancelada.',
        ],
      },
    ],
  },
  {
    id: 'roteiro-30-dias-reserva',
    title: 'Roteiro de 30 dias para montar reserva/caixinha',
    summary: 'Quatro semanas para criar o hábito de guardar e acompanhar a reserva sem prometer um valor milagroso.',
    outcome: 'Você terá uma caixinha ativa, uma regra de aporte possível e uma rotina de revisão no Meu Din Din.',
    sections: [
      {
        title: 'Semana 1 — Defina destino e valor possível',
        items: [
          'Crie uma caixinha chamada “Reserva” ou com o objetivo que você quer proteger.',
          'Escolha um aporte inicial que caiba depois das contas essenciais e dos vencimentos próximos.',
          'Defina uma primeira meta curta e visível; a meta maior pode ser ajustada depois.',
          'Registre o primeiro aporte e confira se o saldo livre continua coerente.',
        ],
      },
      {
        title: 'Semana 2 — Encontre vazamentos pequenos',
        items: [
          'Abra Saúde Financeira e veja os maiores vazamentos do mês.',
          'Escolha uma categoria para observar e, se fizer sentido, defina um teto em Teto de Gastos.',
          'Quando evitar um gasto planejado, considere mover parte do valor para a caixinha em vez de gastar em outra coisa.',
          'Não transforme economia em sacrifício insustentável: constância vale mais que um mês extremo.',
        ],
      },
      {
        title: 'Semana 3 — Automatize a decisão',
        items: [
          'Escolha um gatilho fixo: dia do salário, dia seguinte ao pagamento das contas essenciais ou um dia da semana.',
          'Defina a regra do aporte, por valor fixo ou percentual da receita, sempre respeitando vencimentos próximos.',
          'Se entrar uma receita extra, decida antes quanto vai para contas, quanto para a reserva e quanto fica livre.',
          'Registre cada movimentação na caixinha para não confundir dinheiro guardado com saldo disponível.',
        ],
      },
      {
        title: 'Semana 4 — Revise e ajuste a meta',
        items: [
          'Compare o saldo da caixinha com a meta e veja quanto falta.',
          'Revise Pendências para garantir que o próximo aporte não compromete contas a vencer.',
          'Se o aporte ficou pesado, reduza sem abandonar; se ficou fácil, aumente um pouco.',
          'Defina a data da próxima revisão e mantenha a reserva separada dos gastos do dia a dia.',
        ],
      },
      {
        title: 'Regras para não desfazer a reserva',
        items: [
          'Use a reserva para imprevistos reais ou para o objetivo definido, não para completar um mês sem planejamento.',
          'Se precisar resgatar, registre o motivo e monte um plano simples para repor.',
          'Não conte o mesmo dinheiro duas vezes: valor em caixinha não é saldo livre para gastar.',
          'Este roteiro é organização financeira, não promessa de rendimento ou resultado.',
        ],
      },
    ],
  },
]
