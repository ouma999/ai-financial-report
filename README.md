# 🤖 AI-Powered Financial Report Generator

> **AI Business Integration Demo Project**
> A production-grade web application that generates professional financial analysis reports in seconds using Claude AI + live market data — demonstrating real-world AI integration in finance.

---

## 🎯 Business Value

| Manual Process | With This App |
|---|---|
| Analyst spends 4-8 hours writing reports | Report generated in 30 seconds |
| Static data from morning briefing | Live real-time market data |
| Generic template | AI-personalized analysis |
| PDF emailed manually | Instant download |

---

## 🏗️ Architecture

```
User (Browser)
      │
      ▼
React Dashboard (Frontend)
      │
      ▼
FastAPI Backend
      │
      ├──► Yahoo Finance API (live market data)
      │
      ├──► Claude AI API (analysis + report writing)
      │
      ├──► ReportLab (PDF generation)
      │
      └──► AWS S3 (report storage)
```

---

## ✅ Features

- 📊 **Live market data** — real-time prices, financials, metrics
- 🤖 **Claude AI analysis** — executive summary, risk assessment, valuation
- ⚠️ **Actuarial risk scoring** — VaR, volatility, risk tiers
- 💹 **Investment recommendations** — Buy/Hold/Sell with price targets
- 📄 **PDF generation** — professional downloadable reports
- 🎨 **Beautiful React UI** — clean, professional dashboard
- ☁️ **AWS S3 storage** — reports saved and retrievable

---

## 🚀 Quick Start

### Step 1 — Clone and install backend
```bash
cd backend
pip install -r requirements.txt
```

### Step 2 — Set up environment variables
```bash
cp .env.template .env
# Edit .env and add your ANTHROPIC_API_KEY
```

### Step 3 — Start the backend
```bash
cd backend
uvicorn main:app --reload --port 8000
```

### Step 4 — Start the frontend
```bash
cd frontend
npm install
npm start
```

### Step 5 — Open the app
```
http://localhost:3000
```

---

## 🔑 Getting Your Claude API Key

1. Go to `https://console.anthropic.com`
2. Sign up / Log in
3. Click **API Keys** → **Create Key**
4. Copy the key into your `.env` file

---

## 📁 Project Structure

```
ai-financial-report/
│
├── backend/
│   ├── main.py              # FastAPI app + Claude integration
│   └── requirements.txt     # Python dependencies
│
├── frontend/
│   └── src/
│       └── App.js           # React dashboard UI
│
├── tests/
│   └── test_api.py          # API test suite
│
├── .env.template            # Environment variables template
└── README.md
```

---

## 🤖 How the AI Integration Works

```python
# 1. Fetch live financial data
financial_data = fetch_financial_data(["AAPL", "MSFT"])

# 2. Build actuarial + financial prompt
prompt = f"""You are a senior financial analyst with actuarial training.
Generate a professional report for: {financial_data}
Return structured JSON with sections: executive_summary,
risk_assessment, valuation_analysis, recommendation..."""

# 3. Call Claude API
response = claude.messages.create(
    model="claude-sonnet-4-20250514",
    messages=[{"role": "user", "content": prompt}]
)

# 4. Parse structured JSON response
report_sections = json.loads(response.content[0].text)

# 5. Generate PDF
generate_pdf(report_sections)
```

---

## 💰 Monetization Potential

| Tier | Price | Target Customer |
|---|---|---|
| Basic | $29/month | Individual investors |
| Professional | $199/month | Financial advisors |
| Enterprise | $999/month | Banks, hedge funds |
| White-label | Custom | Insurance companies |

**At 100 Professional subscribers = $19,900 MRR**

---

## 🔗 Related Projects

- [Serverless Risk Scoring API](https://github.com/ouma999/serverless-risk-api)
- [Financial Data Pipeline](https://github.com/ouma999/financial-data-pipeline)

Together these three projects form a complete **AI-powered financial intelligence platform.**

---

## 👤 Author

**ouma999**
AWS Certified Solutions Architect | AWS Certified Data Engineer
Actuary | Data Scientist | AI Developer

📧 polexouma@gmail.com
💼 [GitHub](https://github.com/ouma999)
