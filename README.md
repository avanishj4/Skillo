# CompassOS — Weekly AI Career Companion

Stateful weekly AI career companion ("Weekly Mission Control") for first-year CSE/AI students: 60-second reality diagnostic, live constraint re-planning (`replanDiff`), GitHub/code proof-of-work verification (`verifyProof`), and curated hackathon scouting.

## Local Development

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY (and optional GITHUB_TOKEN) to .env.local
npm run dev
```

## Verification

```bash
npm test
npm run typecheck
npm run build
```

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Required for Live AI | Google AI Studio key (`gemini-2.5-flash` structured JSON; falls back deterministically if unset) |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash` |
| `GITHUB_TOKEN` | Recommended | No-scope GitHub PAT to raise public REST API rate limits from 60/hr to 5,000/hr |

## Google Cloud Run Deployment

```bash
gcloud run deploy compass-os \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_MODEL=gemini-2.5-flash" \
  --set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest,GITHUB_TOKEN=GITHUB_TOKEN:latest"
```
