# Fechamento de faturamento

Projeto TypeScript com Express, pg-promise e PostgreSQL.

## Banco

Crie o banco e aplique o schema:

```bash
psql -U postgres -c "drop database if exists app;"
psql -U postgres -c "create database app;"
psql -U postgres -d app -v ON_ERROR_STOP=1 -f create.sql
```

O `create.sql` cria a extensao `uuid-ossp`, recria o schema `branas` e pode ser executado novamente.

Docker opcional:

```bash
docker run --rm --name mba-postgres \
  -e POSTGRES_PASSWORD=123456 \
  -e POSTGRES_DB=app \
  -p 5432:5432 postgres:16
```

## API

Instale as dependencias e inicie a API com o timezone esperado:

```bash
npm install
TZ=America/Sao_Paulo npm start
```

Endpoints:

- `POST /generate_invoices`: simulacao, sem persistencia
- `POST /close_invoicing`: fechamento atomico
- `GET /invoices`: consulta das faturas fechadas

Exemplo:

```bash
curl -X POST http://localhost:3000/close_invoicing \
  -H "Content-Type: application/json" \
  -d '{"month":1,"year":2022,"type":"accrual"}'

curl "http://localhost:3000/invoices?month=1&year=2022&type=accrual"
```

## Testes

Com PostgreSQL ativo e a API ativa em outra terminal:

```bash
TZ=America/Sao_Paulo npm test
```

No Windows PowerShell:

```powershell
$env:TZ="America/Sao_Paulo"
npx ts-node src/main.ts
```

Em outro terminal:

```powershell
$env:TZ="America/Sao_Paulo"
npx jest
```

## Atomicidade

A transacao fica no adaptador `PgPromiseAdapter.transaction(...)`. O repositorio de invoices remove as faturas antigas e insere o lote dentro dessa mesma transacao. O teste `Deve desfazer todo o lote e preservar o fechamento anterior em caso de falha` força uma violacao de chave estrangeira depois do delete e do primeiro insert. Como a transacao faz rollback ao receber a excecao, o lote novo some e o fechamento anterior permanece intacto.
