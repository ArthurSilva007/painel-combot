# Frontend SaaS V2 — console demonstrativo

`saas-dashboard.html` é uma tela estática isolada, com design escuro e acento
laranja `#FF6B35`. O modo padrão é DEMO: dados são fictícios, nenhuma mensagem,
busca, quota ou cobrança é executada.

O modo de contrato só é tentado com `?api` e ambiente diferente de production.
Nesse caso, o adapter usa `window.API` e mostra `Indisponível` quando a rota não
existe; não há endpoints fictícios ocultos no frontend.

Áreas disponíveis: visão geral, publicação, histórico, automação, conexões,
consumo/quota, plano, billing demonstrativo, configurações, suporte e console
administrativo. A seleção de tenant administrativo é explícita.

Validação local: `npm test` — 10 testes aprovados, 0 falhas.
