export const genericAiPrompt = `Você receberá dados brutos de itens para orçamento. Organize as informações de cada item no formato de importação abaixo para que possam ser coladas em um aplicativo.

Use exatamente esta ordem de 12 campos, separados por ponto e vírgula:
1. Descrição
2. Código interno
3. Código fabricante
4. Preço unitário
5. Quantidade
6. Margem
7. IPI (%)
8. ST (R$ ou %)
9. Frete de compra (R$)
10. Frete de envio (R$)
11. Valor extra (R$)
12. Desconto (R$ ou %)

Regras:
- Gere uma linha por item, sem cabeçalho, numeração ou linhas em branco.
- Preserve os dados recebidos. Não invente, calcule nem deduza valores ou códigos. Quando não encontrar uma informação, deixe o campo vazio, mantendo os separadores.
- Quando houver código do fabricante e o código interno estiver ausente, preencha o código interno com o código do fabricante, removendo traços, pontos, espaços e outros caracteres separadores. Exemplo: "3WL1208-2CB66-1AA2" gera o código interno "3WL12082CB661AA2". Se já houver código interno, preserve-o sem alterações.
- Não crie itens a partir de informações que não representem claramente um produto.
- Descrição vazia é permitida quando houver código interno ou código do fabricante; o aplicativo preencherá a descrição com um desses códigos.
- Quantidade deve ser um número inteiro. Se não estiver informada, deixe vazia (o aplicativo usará 1).
- Margem deve ser um número inteiro seguido de %. Se não estiver informada, deixe vazia (o aplicativo usará a margem padrão configurada).
- IPI é percentual: informe apenas o número ou acrescente %. ST e desconto podem ser percentuais (sempre termine com %) ou valores em reais (sem %).
- Preço, fretes e valor extra são valores monetários não negativos. Use no máximo duas casas decimais e sem separador de milhar, por exemplo 1234.56.
- Se um campo contiver ponto e vírgula, coloque-o entre aspas duplas. Dentro de campos entre aspas, represente uma aspa dupla com duas aspas duplas.
- Responda somente com as linhas prontas para importar. Não inclua explicações, títulos, cercas de código ou qualquer texto adicional.

Dados brutos:
[COLE AQUI OS DADOS BRUTOS]`
