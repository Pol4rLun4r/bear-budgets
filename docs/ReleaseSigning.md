# Assinatura dos Releases

A assinatura é opcional enquanto o certificado ou a aprovação no SignPath está pendente. Sem os secrets abaixo, o workflow produz o instalador Windows sem assinatura e a publicação continua normalmente.

Quando o certificado estiver disponível, configure estes secrets no repositório GitHub:

- `WINDOWS_SIGNING_CERTIFICATE_BASE64`: conteúdo Base64 de um certificado de assinatura de código `.p12`/`.pfx`.
- `WINDOWS_SIGNING_CERTIFICATE_PASSWORD`: senha do certificado.

O workflow detecta o certificado automaticamente, grava-o temporariamente no runner e o `electron-builder` assina o instalador.

Durante o período provisório, a instalação pode mostrar avisos de “editor desconhecido” no Windows e a SmartScreen pode solicitar confirmação adicional. Isso não altera o funcionamento do aplicativo nem significa que o instalador esteja corrompido.

Não versione o certificado nem a senha; rotacione-os se houver exposição.