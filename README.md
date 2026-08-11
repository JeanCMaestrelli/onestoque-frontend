# OnEstoque Frontend

## Configuracao de ambiente

Este projeto usa variaveis `VITE_` para configurar endpoints.

1. Crie um arquivo `.env` na raiz do projeto (ou copie de `.env.example`).
2. Defina a URL base da API:

```env
VITE_API_URL=https://localhost:7148
```

O login usa o endpoint:

```text
POST {VITE_API_URL}/api/Usuarios/authenticate
```

## Padrao CRUD

- Soft-delete: todos os payloads de cadastro/edicao devem enviar o campo `deleted`.
- Listagem: telas de cadastro devem exibir registros ativos e inativos ao mesmo tempo.
- Filtros: nao criar filtro de status para separar ativos/inativos nas telas CRUD.

## Padrao - Cadastro de Insumos do Fornecedor

- Tela: `CAD_INSUMOS_FORNECEDOR`.
- Selects obrigatorios no formulario: `Fornecedor` e `Insumo`.
- Listagem por fornecedor: a consulta deve ocorrer somente apos selecionar um fornecedor no filtro de listagem.
- Confirmacao de exclusao: usar dialog Vuetify com titulo `Confirmar Exclusão`.

### Endpoints

- GET `/api/insumosfornecedores/tenant/{tenantId}/fornecedor/{fornecedorID}`
- POST `/api/insumosfornecedores/tenant/{tenantId}/id/{id}/fornecedor/{fornecedorID}`
- PUT `/api/insumosfornecedores/tenant/{tenantId}/id/{id}/fornecedor/{fornecedorID}`
- DELETE `/api/insumosfornecedores/tenant/{tenantId}/id/{id}/user/{userid}`

### Payload esperado no POST/PUT

- Enviar no formato do backend (`PascalCase`): `Id`, `TenantId`, `Codigo`, `InsumoId`, `FornecedorId`, `Custo`, `CreatedAt`, `CreatedBy`, `UpdatedAt`, `UpdatedBy`, `DeletedAt`, `DeletedBy`, `IsActive`, `Deleted`.
- IDs devem ser inteiros validos e `Custo` deve ser numerico decimal.
