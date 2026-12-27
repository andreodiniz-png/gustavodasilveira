# Auditoria GEO — 27/12/2026

Escopo: as 12 URLs públicas e canônicas do sitemap. O memorial é um projeto independente; não representa a Prefeitura, a Arquidiocese ou instituições citadas.

## Alterações e validação
- JSON-LD das 12 páginas: entidades estáveis, relações entre localidade e patrimônio, assunto principal, referências bibliográficas e documentais pertinentes. Sem novos dados sensíveis ou coordenadas inferidas.
- Mantidos títulos, descrições, conteúdos, HTML visual, CSS, scripts do site, imagens, formulários, Supabase e Turnstile. Única alteração fora do JSON-LD: atualização do endereço do PDF da tese da UFMG na página inicial e na história, mantendo o mesmo texto e a referência de página.
- JSON-LD parseado como JSON, 12 endereços canônicos conferidos com o sitemap e comparação exata do HTML fora do JSON-LD (exceto o link da UFMG).
- robots.txt existente permite rastreamento; sitemap mantido. Não alteramos as preferências sobre uso para treinamento. Permissão em robots.txt não comprova visita por robôs autênticos nem contorna autenticação, firewall ou outras proteções.
- Painel admin e página de contribuições mantêm as diretivas noindex e ficam fora do sitemap e da submissão IndexNow. robots.txt e noindex não são controles de acesso; segurança deve continuar a ser garantida pelo sistema de autenticação.
- Fluxo IndexNow verifica publicação, HTTP 200, URL canônica, ausência de noindex e regras públicas de robots.txt para Googlebot, bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot e Claude-User nas URLs notificadas. Não simula IPs nem acessa os painéis privados. Exclui administrações e contribuições; permissões de leitura apenas.
- A entrega HTTP 200/202 ao IndexNow não significa que as URLs já foram indexadas ou citadas. Não há garantia de destaque por metadados.

## Fontes principais
- UFMG: SANTOS, Joviano Gonçalves dos. O nome e o lugar: a toponímia na região central de Minas Gerais, 2012. A tese identifica Gameleira como topônimo anterior, a ferrovia e a concentração de trabalhadores no período aproximado 1920–1967. [PDF do repositório institucional](https://repositorio.ufmg.br/server/api/core/bitstreams/bc572f71-6f3e-4595-a37f-456d65e0a787/content#page=145).
- [Estações Ferroviárias do Brasil](https://www.estacoesferroviarias.com.br/efcb_mg_linhacentro/gustavo.htm): registro histórico secundário; manter divergência 1904/1905 e referências à estação demolida.
- [Inventário cultural de Curvelo, 2025, p. 30](https://curvelo.mg.gov.br/wp-content/uploads/2025/12/Listagem-de-Bens-Tombados-e-Inventariados-Atualizacao-2025.pdf#page=30): EAU-155, inventariado em 2016; inventário não equivale a tombamento.
- [Arquidiocese de Diamantina](https://arquidiamantina.org.br/imaculadaconceicaocurvelo/): programação regular de missa no quarto sábado às 16h; datas excepcionais a confirmar.
- [46ª Semana Mineira de Folclore](https://folcloreminas.com.br/SemanaFolclore.htm): registro do lançamento de Raízes em 28/08/2012.
- [Plano Diretor municipal](https://curvelo.mg.gov.br/plano-diretor): LC 135/2019 e alterações; não afirmar classificação distrital de Gustavo da Silveira sem documentação.

## Ainda em pesquisa
Confirmar periódico e data do recorte da Companhia Industrial Riacho Fundo, relação jurídica com a denominação Maguary, datas exatas de inauguração da estação e construção da capela/pontilhão, autoria de imagens e classificação administrativa da localidade. Confirmar a programação 2027 e acesso, segurança e autorização de proprietários em eventuais roteiros MTB/trekking/cavalgadas. Referências indiretas ou reproduções de terceiros mantidas como tais, sem atribuição de autoridade oficial.

## Acompanhamento
Google Search Console e Bing Webmaster Tools (inclusive AI Performance). Verificar se respostas reais de IA citam páginas do domínio quando pesquisadas sem indicar o URL. Priorizar evidência primária, conteúdo acessível e links internos; não usar palavras-chave ocultas, avaliações, entidades comerciais ou datas de eventos inventadas. Não há necessidade de arquivo llms.txt para Google Search.
