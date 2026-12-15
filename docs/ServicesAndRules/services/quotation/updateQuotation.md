# updateQuotation

Editar/Atualizar uma cotação por inteiro.

Este serviço é responsável por validar os dados recebidos, aplicar as regras de negócio e atualizar uma cotação no sistema.

## Objetivo

Editar uma cotação já existente, não apenas a cotação base, mas seus itens tambem.

As regras relacionadas à entidade podem ser encontradas em [Database](@Database) .

O status é alterado exclusivamente pelo formulário do orçamento e aceita os valores definidos para os status atuais. O campo `quotation_freight` atualiza o frete da cotação sem alterar os fretes dos itens. Quando informado, deve ser finito e não negativo; quando omitido, o valor já salvo é preservado.

O `total_value` enviado pelo formulário deve representar a soma do cálculo atual dos itens com o frete do orçamento.

Quando o ID informado não corresponder a uma cotação existente, o serviço retorna a falha `QUOTATION_NOT_FOUND`.
