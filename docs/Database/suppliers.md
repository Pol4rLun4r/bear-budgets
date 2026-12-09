# suppliers

Armazena fornecedores cadastrados pelo usuário e seus campos extras.

## suppliers

* `id`: identificador único e auto incrementado.
* `name`: nome ou apelido obrigatório, com até 255 caracteres.
* `name_key`: chave normalizada em Unicode usada para impedir nomes duplicados independentemente de maiúsculas, minúsculas ou formas Unicode equivalentes.
* `notes`: observações opcionais, com até 10.000 caracteres.
* `created_at` e `updated_at`: datas de criação e alteração.

## supplier_fields

* `id`: identificador único do campo.
* `supplier_id`: fornecedor proprietário. A exclusão em cascata remove seus campos.
* `name`: nome do campo extra, obrigatório e limitado a 80 caracteres.
* `value`: conteúdo do campo, limitado a 10.000 caracteres.
* `position`: posição do campo na ordem exibida pelo formulário.
* `created_at` e `updated_at`: datas de criação e alteração.

Cada fornecedor aceita no máximo 100 campos extras. Os nomes dos campos não podem se repetir dentro do mesmo fornecedor. O par fornecedor/posição é único.

## Associação aos pedidos

Os pedidos podem apontar para `suppliers.id` por `orders.supplier_id`. A chave estrangeira usa `ON DELETE SET NULL`, mas o aplicativo bloqueia a exclusão enquanto houver pedidos associados. Antes da exclusão, o cliente envia a contagem esperada de pedidos e o backend confirma novamente a contagem e lista os usos encontrados. Se a contagem mudar, o usuário deve atualizar e confirmar novamente.

A migração v22 também cria fornecedores a partir dos valores textuais existentes em `orders.supplier`, agrupando nomes equivalentes por caixa ou normalização Unicode. Os campos legados são mantidos temporariamente para compatibilidade.
