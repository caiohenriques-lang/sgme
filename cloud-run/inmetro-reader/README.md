# GEAPI — `inmetro-reader` (Google Cloud Run `southamerica-east1`)

Microsserviço independente em Node.js (zero dependências externas) para consultar **somente os 6 registros oficiais monitorados** em `registro.inmetro.gov.br` com saída no Brasil (São Paulo — `southamerica-east1`).

## Endpoints

- `GET /health` → `{ "ok": true, "region": "southamerica-east1" }` (não consulta o INMETRO)
- `GET /registro?numero=007549/2013` *(preferencial)* ou `GET /registro/007549%2F2013`
  - Exige header `Authorization: Bearer <INMETRO_READER_TOKEN>`
  - Aceita apenas: `007549/2013`, `009561/2014`, `006306/2017`, `003527/2014`, `010129/2013`, `009846/2019`
  - Qualquer outro valor retorna `HTTP 400`
  - Host fixo: `registro.inmetro.gov.br` (redirecionamentos travados ao mesmo host)
  - Timeout: `18s`

## 1. Deploy no Google Cloud Run (`southamerica-east1`)

Gere um token aleatório forte (exemplo com OpenSSL):

```bash
export TOKEN="$(openssl rand -hex 24)"
echo "$TOKEN"
```

Faça o deploy a partir da pasta `cloud-run/inmetro-reader`:

```bash
gcloud run deploy geapi-inmetro-reader \
  --source cloud-run/inmetro-reader \
  --region southamerica-east1 \
  --allow-unauthenticated \
  --memory 256Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 2 \
  --timeout 30 \
  --set-env-vars "INMETRO_READER_TOKEN=${TOKEN},CLOUD_RUN_REGION=southamerica-east1"
```

## 2. Teste real obrigatório

Substitua `<SERVICE_URL>` pela URL retornada pelo Cloud Run:

```bash
# Healthcheck
curl -i "<SERVICE_URL>/health"

# Teste obrigatório do registro 007549/2013
curl -i -H "Authorization: Bearer ${TOKEN}" \
  "<SERVICE_URL>/registro?numero=007549%2F2013"
```

Resultado obrigatório: `HTTP 200` com `"status": "Ativo"` e `"concessao": "10/09/2013"`.

Se retornar erro/timeout no Cloud Run (`southamerica-east1`), **pare** e não configure o Apps Script.

## 3. Configuração no Google Apps Script

Na planilha existente (`1C3FrkRmuJHdnf9WAejP2U_cHC-tWEKJn-jPjYwdTfGc`), abra:
**Extensões → Apps Script → Configurações do projeto → Propriedades do script** e adicione:

- `INMETRO_READER_PREFIX`: `<SERVICE_URL>` (sem barra final)
- `INMETRO_READER_TOKEN`: `<TOKEN>`

Depois execute **somente** `configurarRegistroObjeto()`.
