# n8n Workflow Examples

This folder contains example n8n workflow exports for simulation risk alerts.

## Included Workflow

- `workflows/high-risk-alert-workflow.json`

## How to use

1. Import the JSON into n8n.
2. Replace `https://hooks.slack.com/services/REPLACE_ME` with your Slack webhook (or switch to email/Teams node).
3. Copy the n8n webhook URL from `Incoming Risk Alert`.
4. Set backend env var:

```bash
N8N_WEBHOOK_URL=<your_n8n_webhook_url>
ALERT_RISK_THRESHOLD=70
```

5. Restart backend.

The backend will post alert payloads for simulations where `risk_score >= ALERT_RISK_THRESHOLD`.

## Payload shape

```json
{
  "event": "high_risk_simulation",
  "generated_at": "2026-03-17T00:00:00+00:00",
  "simulation": {
    "id": 12,
    "decision_type": "Startup Launch",
    "risk_score": 74.2,
    "success_probability": 41.6
  },
  "workspace": {
    "id": 1,
    "name": "Team Alpha"
  },
  "triggered_by": {
    "id": 8,
    "email": "user@example.com"
  }
}
```
