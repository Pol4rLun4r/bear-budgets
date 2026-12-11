# brands

Armazena as marcas que podem ser associadas às referências dos itens.

As marcas do aplicativo são persistidas nesta tabela SQLite. A exportação e a importação
JSON servem apenas para compartilhar nomes entre instalações; os arquivos não substituem
o banco de dados nem incluem referências de itens.

## Campos

* `id`: identificador único e auto incrementado.
* `name`: nome obrigatório, com até 80 caracteres e único sem diferenciar maiúsculas de minúsculas.
* `name_key`: chave interna normalizada em Unicode, protegida por índice único no banco para impedir diferenças de caixa inclusive em nomes com acentos.
* `created_at`: data de criação.
* `updated_at`: data da última alteração do nome.

## Relações e regras

* Uma marca pode estar associada a várias referências em `item_references.brand_id`.
* A associação é opcional.
* Ao remover uma marca, a chave estrangeira `ON DELETE SET NULL` preserva as referências e remove apenas a associação.
* Antes da remoção, o aplicativo apresenta a quantidade de referências associadas e pede confirmação.
* A contagem é conferida novamente no banco durante a remoção. Se mudar após a confirmação ser exibida, a operação é interrompida e exige uma nova confirmação.
