# Manutenção do SEO do Memorial

Domínio canônico: https://gustavodasilveira.com.br/

As seções têm documentos HTML individuais na raiz. O index.html mantém o conteúdo antigo para preservar links com fragmentos (#historia, #igreja etc.). Ao atualizar uma seção estática, atualize seu HTML individual e a seção equivalente de index.html. O calendário e a festa continuam usando a lógica existente; o formulário continua em contribuicoes.js. As imagens separadas são os mesmos arquivos WebP antes embutidos no HTML.

- Cada página tem título, descrição, canonical, Open Graph, Twitter Card e JSON-LD próprios. Mantenha essas informações alinhadas ao conteúdo.
- Atualize sitemap.xml ao criar uma página pública; inclua apenas URLs canônicas e indexáveis. A galeria de contribuições e o admin não entram no sitemap; a página de contribuições tem noindex para evitar ampliar a exposição de dados de colaboradores. O admin já tinha noindex.
- robots.txt permite o rastreamento para que os buscadores possam ler o noindex; não substitui autenticação.
- Os antigos arquivos index numerados redirecionam para o site atual; versões anteriores continuam no histórico Git.
- Depois do deploy, valide o domínio no Google Search Console por TXT no DNS e envie sitemap.xml. Importe a propriedade verificada no Bing Webmaster Tools. Nenhum rastreador de visitantes foi incluído.
