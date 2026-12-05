# quotations

Representa uma cotação criada pelo usuário.

A cotação agrupa os itens orçados, seu valor total, frete do orçamento, observações e o status atual.

## Responsabilidades

A tabela é responsável por:

* armazenar os dados principais da cotação;
* representar o ciclo de vida da cotação;
* agrupar os itens pertencentes à cotação;
* servir como entidade principal do processo de orçamento.

## Campos importantes

* `id`

  * Identificador único da cotação.
  * Tipo: Inteiro.
  * Obrigatório.
  * Auto incrementado.

* `status`

  * Estado atual da cotação.
  * Tipo: Inteiro.
  * Obrigatório.
  * Default: `0`.
  * Valores:

    * `0`: Neutro (cinza).
    * `1`: Verde.
    * `2`: Amarelo.
    * `3`: Vermelho.
    * `4`: Azul.
    * `5`: Violeta.

* `notes`

  * Observações da cotação.
  * Tipo: Texto.
  * Opcional.

* `total_value`

  * Valor total da cotação.
  * Tipo: Número real.
  * Opcional.

* `quotation_freight`

  * Valor de frete informado para a cotação, separado dos fretes dos itens.
  * Tipo: Número real.
  * Obrigatório.
  * Default: `0`.
  * Não pode ser negativo.

* `amount`

  * Quantidade de itens da cotação.
  * Tipo: Inteiro.
  * Obrigatório.

## Regras de negócio

* Toda cotação inicia como neutro, a menos que outro status seja escolhido no formulário.
* O status só pode ser alterado pelo formulário de criação ou edição.
* Toda cotação deve possuir pelo menos um item.
* O valor total é informado pelo frontend e persistido pelo backend; inclui o frete do orçamento.
* O frete do orçamento é persistido separadamente e não altera os valores de frete dos itens.
* A quantidade de itens deve refletir exatamente o número de itens vinculados à cotação.

## Relações

* uma cotação possui vários itens e anexos.

## Exclusão

Ao excluir uma cotação, seus vínculos com os itens são removidos e os registros de `item_values` que não estiverem associados a outra cotação também são apagados. Os registros de `item_references` e `reference_links` são preservados.

Os registros de anexos relacionados são removidos junto com a cotação. O backend também apaga a pasta de arquivos físicos correspondente; se um arquivo tiver sido removido ou movido manualmente antes disso, a ausência não impede a exclusão.

## Notas sobre os campos

### amount

Deve ser maior que zero.

Uma cotação sem itens não possui utilidade dentro do sistema.

Esse campo deve sempre representar a quantidade real de itens relacionados à cotação.

Na criação, o valor é calculado no frontend e enviado no payload. O backend valida se corresponde ao número de itens informados.

---

### total_value

Representa o valor total da cotação.

Na criação, o valor é calculado no frontend incluindo o frete do orçamento e enviado no payload. O backend valida sua presença e persiste o valor recebido.

---

### quotation_freight

Representa um frete adicional aplicado à cotação inteira, além dos valores calculados para os itens.

Na criação, o campo pode ser omitido e assume `0`. Na edição, quando omitido, o valor já salvo é preservado. O banco rejeita valores negativos.

---

### status

Na criação, o status padrão é neutro (`0`), mas pode ser escolhido no formulário. Na edição, o status atual é mantido até ser alterado no formulário.

## Invariantes

* `amount` deve ser maior ou igual a `1`.
* `status` deve possuir um valor válido.
* Toda cotação deve possuir um identificador único.
