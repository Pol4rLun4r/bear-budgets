# duplicateQuotation

Service para criar uma cópia completa de uma cotação existente.

## Entrada

Recebe o ID do orçamento original.

## Comportamento

- Cria um novo orçamento com o mesmo status, quantidade de itens e valor total.
- Cria novos registros `item_values` e novos vínculos `quotation_links` para cada item.
- Preserva em cada item se o frete de compra é calculado antes ou depois da margem.
- Preserva em cada item se o frete de envio é calculado antes ou depois da margem.
- Reutiliza as referências e os links descritivos dos itens, que são dados mestres compartilhados.
- Coloca `Cópia do orçamento NNNNNN` no início das anotações, usando o ID original com seis dígitos. As anotações originais são preservadas após essa indicação.
- Executa a leitura e todas as gravações em uma transação. Em caso de erro inesperado, a operação inteira é revertida.

## Saída

Retorna o orçamento novo completo; se o ID não for informado ou o orçamento original não existir, retorna falha.
