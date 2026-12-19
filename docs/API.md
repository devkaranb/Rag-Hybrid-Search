# Chat API

The built-in chat page calls this question endpoint. It retrieves relevant knowledge-base chunks, generates a grounded answer with Gemini, and returns the answer with an abstention flag. This endpoint can also support future clients.

## `POST /api/ask`

### Request

```http
POST /api/ask
Content-Type: application/json
```

```json
{
  "question": "What technologies does Karan use?"
}
```

`question` must be a string containing 1 to 1000 characters. The request object does not accept additional fields.

### Successful response

HTTP `200`

```json
{
  "answer": "Karan uses PHP, JavaScript, Laravel, Node.js, and the other technologies listed in his profile.",
  "abstained": false,
  "sources": [
    {
      "filename": "Karan_Technical_Skills.pdf",
      "section": "Technical Skills",
      "chunkIndex": 0
    }
  ]
}
```

`sources` lists the knowledge-base file and detected section headings included in the answer context. When retrieval finds insufficient evidence, `answer` contains the standard insufficient-information response, `abstained` is `true`, and `sources` is empty.

### Errors

- `400 Invalid Request` — body is invalid or `question` is missing/out of bounds.
- `429 Too Many Requests` — maximum of 10 requests per minute from the caller's IP.
- `502` or `503` — Gemini is unavailable, times out, or is not configured.

Unexpected internal errors return a generic message in production. Development mode returns the underlying error message for local troubleshooting.

## Local manual check

Start the app with `npm.cmd run dev`, then call it from PowerShell:

```powershell
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3000/api/ask" `
  -ContentType "application/json" `
  -Body '{"question":"What technologies does Karan use?"}'
```

Check malformed input:

```powershell
try {
  Invoke-RestMethod -Method Post `
    -Uri "http://localhost:3000/api/ask" `
    -ContentType "application/json" `
    -Body '{"question":""}'
} catch {
  "HTTP status: $([int]$_.Exception.Response.StatusCode)"
  $_.ErrorDetails.Message
}
```

The built-in chat page is served by the same application, so it does not need a CORS origin entry. If a separate client is added later, set `CORS_ORIGINS` in `.env` to that client's exact origin, separate multiple origins with commas, and restart the API.
