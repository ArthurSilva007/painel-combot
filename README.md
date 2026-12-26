# painel-combot

## SaaS V2 demonstrativo

`saas-dashboard.html` é uma shell navegável para assinantes e administração. Ela
inicia em modo demonstrativo local, com dados fictícios e nenhuma chamada de
mensagem, conexão, cobrança ou pagamento. Para consultar adapters reais em uma
homologação autorizada, use `?api` somente com um ambiente não produtivo e com
os contratos do backend disponíveis; endpoints ausentes são mostrados como
indisponíveis, não como sucesso simulado.

O modo demo cobre visão geral, publicação, histórico, automação, conexões,
consumo, plano, billing, configurações, suporte e console administrativo. A
seleção de tenant administrativo é explícita e não substitui a autorização do
backend.

Frontend estático independente do botIA, em HTML, CSS e JavaScript. A API é escolhida exclusivamente em `js/config.js`; as páginas não montam URLs de backend por conta própria.

## Ambientes

O arquivo central mantém configurações explícitas para `production`, `staging` e `development`. O seletor explícito da implantação fica em `js/deployment.js`; a configuração versionada seleciona `production` para preservar o uso atual. `js/config.js` falha se esse seletor não existir ou apontar para um ambiente sem URL.

```html
<script src="js/deployment.js"></script>
<script src="js/config.js"></script>
```

Para uma cópia isolada, altere somente `root.__BOTIA_API_ENV__ = 'production';` para `root.__BOTIA_API_ENV__ = 'staging';` em `js/deployment.js`. Não altere a `main` nem reutilize a cópia de homologação como publicação de produção.

Se o ambiente não tiver uma URL válida, o frontend interrompe a chamada e mostra um erro de configuração. Não existe fallback silencioso para produção em `js/api.js`.

## Homologação isolada via túnel SSH

O backend de homologação do repositório `ArthurSilva007/promo_bot`, branch `feature/evolution-api`, deve estar acessível na VPS somente em `127.0.0.1:8084`. Na máquina de desenvolvimento, abra um túnel sem alterar produção:

```powershell
ssh -N -L 8084:127.0.0.1:8084 usuario@HOST_DA_VPS
```

Em outro terminal, sirva uma cópia local deste frontend. O exemplo abaixo usa apenas recursos do Python já instalado:

```powershell
cd C:\caminho\para\painel-combot
py -m http.server 5500
```

Na cópia usada para homologação, selecione `staging` em `js/deployment.js` e acesse `http://127.0.0.1:5500`. As requisições irão somente para `http://127.0.0.1:8084`; não use credenciais de produção e não publique essa cópia.

Se o backend não aceitar a origem `http://127.0.0.1:5500`, a política CORS do ambiente de homologação precisa permitir essa origem no repositório `promo_bot`. Isso é uma configuração do backend de homologação, não uma dependência deste repositório. Uma alternativa é servir o frontend pelo próprio backend de homologação, desde que a cópia estática usada ali tenha sido atualizada de forma independente.

## Distribuição e cópia no JAR

Este repositório contém o frontend independente na raiz. O backend também possui uma cópia em `promo_bot/botIA.com/src/main/resources/static`; o Maven inclui essa cópia no JAR Spring Boot, e o Dockerfile do backend empacota o JAR. Portanto:

- alterar este repositório não altera um JAR já construído;
- alterar ou reconstruir o backend não atualiza automaticamente este repositório;
- publicar o frontend separado e servir a cópia do JAR são processos distintos;
- não há dependência de build entre os repositórios nesta correção.

Antes de usar a cópia embutida no backend, confirme que ela recebeu as mesmas alterações e que o JAR foi reconstruído. Não se deve presumir que o processo de publicação seja o mesmo.

## Sincronizacao Evolution

Os fluxos desta branch foram comparados com `promo_bot` no commit homologado `74800fa76fc82106d0533bc077aa6e1224cca850`. A sincronizacao reaproveita o comportamento da copia integrada somente onde ele e especifico da Evolution:

- criacao de instancia por cliente, lista e selecao administrativa de clientes;
- QR Code, codigo de pareamento, conexao, reconexao, status e desconexao;
- consulta de grupos e associacao por `whatsappInstanceId`;
- teste de canal com texto ou imagem HTTPS;
- distincao visual entre mensagem aceita pelo provedor e entrega confirmada pelo webhook.

Os endpoints usados sao `/api/v1/whatsapp/instances`, `/api/v1/clients/{clientId}/channels` e `/api/v1/channels/{channelId}/test`. Canais legados sem `whatsappProvider` ou `whatsappInstanceId` continuam sendo exibidos sem conversao automatica do destinatario e nao recebem o botao de teste Evolution. Novos canais WhatsApp exigem instancia Evolution selecionada; nao ha fluxo novo de Z-API.

Nenhuma chave da Evolution, segredo de webhook ou credencial administrativa fica no JavaScript. O QR Code e o identificador externo sao dados de resposta do backend e nao configuracoes estaticas.

## Publicacao independente e rollback

O repositorio nao contem workflow CI/CD, Dockerfile, servidor web ou configuracao de hospedagem. Ele e um artefato estatico: a publicacao atual deve ser feita pelo mecanismo externo que serve a raiz do repositorio. A copia no JAR do backend nao e atualizada por esta publicacao.

Procedimento seguro para uma publicacao independente:

1. Gere um diretorio de artefato a partir do commit aprovado da branch, sem incluir credenciais.
2. Execute `npm test` e `node --check js/*.js` antes do upload.
3. Preserve o diretorio atualmente publicado como backup versionado.
4. Substitua atomicamente o diretorio estatico pelo novo artefato e mantenha `js/deployment.js` configurado para o ambiente correto.
5. Faca um smoke test de login e carregamento de canais no ambiente selecionado.

Para rollback, restaure o backup estatico anterior ou publique novamente o commit anterior no mesmo mecanismo externo. Nao e necessario alterar o backend, banco, JAR, VPS ou configuracoes da Evolution. Como este repositorio nao declara o provedor de hospedagem, o caminho exato do diretorio publicado e um bloqueio operacional que deve ser confirmado com o responsavel pelo hosting antes da publicacao.

## Testes

Node.js 18+ é suficiente e não há dependências npm de runtime:

```powershell
npm test
```

Os testes exercitam a seleção de ambiente, isolamento da base de URL, ausência de chamadas para produção, transporte JWT, respostas de login sem token e a presença dos fluxos de dashboard, canais, configurações, usuários e publicação de ofertas.
