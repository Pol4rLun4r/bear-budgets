# deleteItemReference

Serviço responsável por excluir uma referência de item somente quando ela não estiver associada a nenhum orçamento.

## Entrada

Recebe o ID numérico positivo da referência. IDs inválidos retornam `INVALID_ITEM_REFERENCE_ID`.

## Fluxo

1. Valida o ID recebido pelo IPC.
2. Em uma única transação, busca os orçamentos associados à referência e interrompe a exclusão quando encontra algum.
3. Quando não há vínculos, remove a referência. Os valores e links descritivos órfãos são removidos pelas relações `ON DELETE CASCADE`.

## Resultado

* `success: true` com `data: true` quando a referência é removida.
* `success: false` com `code: ITEM_REFERENCE_IN_USE` e os IDs dos orçamentos no campo `data.quotations` quando não é seguro remover.
* `success: false` com `code: ITEM_REFERENCE_NOT_FOUND` quando a referência não existe.
