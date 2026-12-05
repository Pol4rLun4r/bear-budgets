# deleteQuotation

Exclui uma cotação pelo identificador.

## Objetivo

Remover um orçamento da lista, apagar os registros de `item_values` que deixarem de ser usados e limpar seus anexos físicos.

## Entrada

O serviço recebe o identificador da cotação:

```ts
quotationId: number
```

O identificador deve ser um inteiro positivo seguro. Uma cotação inexistente retorna falha.

## Saída

Em caso de sucesso:

```ts
success(true)
```

Em caso de erro esperado, retorna `failure(message)` com o código `INVALID_QUOTATION_ID` ou `QUOTATION_NOT_FOUND`.

## Fluxo

1. Validar o identificador recebido.
2. Em uma transação, obter os valores associados à cotação e apagar a cotação.
3. Apagar os valores que não estiverem mais associados a nenhuma cotação.
4. Retornar sucesso.

O handler coordena a exclusão física da pasta de anexos após a remoção transacional no SQLite. Se a limpeza do disco falhar, o erro é registrado e a rotina de inicialização tenta remover diretórios órfãos. Arquivos já ausentes não impedem a exclusão.

## Garantias

- A cotação e seus vínculos são removidos atomicamente.
- Os `item_values` exclusivos dessa cotação são removidos.
- Valores ainda associados a outra cotação são preservados.
- Os `item_references` e seus `reference_links` não são apagados.
