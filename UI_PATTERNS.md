# Padrões visuais do frontend

## Modal de cadastro e confirmação

Usar o componente reutilizável `GenericModalHeader.vue` e o layout da modal de cadastro em `UsuariosForm.vue` como referência visual:

- Card com cantos arredondados e conteúdo recortado (`overflow: hidden`).
- Cabeçalho destacado com ícone dentro de um quadro translúcido, rótulo pequeno em caixa alta, título e, quando útil, um chip contextual.
- Cabeçalho azul com `var(--primary)` para cadastro e ações neutras; usar cores semânticas apenas quando a decisão exigir atenção, como cancelamento ou rejeição.
- Corpo claro, com texto introdutório curto e campos organizados em espaçamento consistente.
- Ações no fim da modal, alinhadas à direita; ação principal com fundo azul padrão e texto/ícone brancos. Ações secundárias em estilo discreto.
- Em telas estreitas, reduzir espaçamentos e ocultar chips que não sejam essenciais.
- Manter a validação, permissões, estados de carregamento e comportamento existentes ao atualizar a apresentação.

Aplicar esse padrão nas modais de cadastro, edição e confirmação. As modais de confirmação de movimento em `MovimentosEstoqueForm.vue` são exceção e devem manter o visual próprio.
