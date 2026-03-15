"""
AI Financial Report Generator — FastAPI Backend
Integrates Claude AI + Yahoo Finance to generate professional reports
"""
from dotenv import load_dotenv
load_dotenv()
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List
import anthropic
import yfinance as yf
import boto3
import json
import os
import uuid
from datetime import datetime, timezone
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="AI Financial Report Generator",
    description="Generate professional financial reports using Claude AI",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize clients
claude = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))
s3 = boto3.client("s3", region_name="us-east-1")
REPORT_BUCKET = os.environ.get("REPORT_BUCKET", "ai-financial-reports")


# ── Request/Response Models ───────────────────────────────────────────────────

class ReportRequest(BaseModel):
    tickers: List[str]
    report_type: str = "comprehensive"  # comprehensive, risk, executive
    analyst_name: Optional[str] = "AI Analyst"
    client_name: Optional[str] = "Valued Client"
    include_recommendation: bool = True

class ReportResponse(BaseModel):
    report_id: str
    status: str
    tickers: List[str]
    report_type: str
    created_at: str
    sections: dict
    pdf_url: Optional[str] = None


# ── Financial Data Fetcher ────────────────────────────────────────────────────

def fetch_financial_data(tickers: List[str]) -> dict:
    """Fetch comprehensive financial data for given tickers."""
    data = {}

    for ticker in tickers:
        try:
            stock = yf.Ticker(ticker)
            info = stock.info
            hist = stock.history(period="1y")
            hist_3m = stock.history(period="3mo")

            # Calculate key metrics
            current_price = hist["Close"].iloc[-1] if not hist.empty else 0
            price_1y_ago = hist["Close"].iloc[0] if not hist.empty else 0
            ytd_return = ((current_price - price_1y_ago) / price_1y_ago * 100) if price_1y_ago else 0
            volatility = hist["Close"].pct_change().std() * (252 ** 0.5) * 100 if not hist.empty else 0
            avg_volume = hist["Volume"].mean() if not hist.empty else 0

            # 3-month trend
            price_3m_ago = hist_3m["Close"].iloc[0] if not hist_3m.empty else current_price
            return_3m = ((current_price - price_3m_ago) / price_3m_ago * 100) if price_3m_ago else 0

            data[ticker] = {
                "ticker": ticker,
                "company_name": info.get("longName", ticker),
                "sector": info.get("sector", "Unknown"),
                "industry": info.get("industry", "Unknown"),
                "current_price": round(current_price, 2),
                "market_cap": info.get("marketCap", 0),
                "pe_ratio": round(info.get("trailingPE", 0) or 0, 2),
                "forward_pe": round(info.get("forwardPE", 0) or 0, 2),
                "eps": round(info.get("trailingEps", 0) or 0, 2),
                "revenue": info.get("totalRevenue", 0),
                "profit_margin": round((info.get("profitMargins", 0) or 0) * 100, 2),
                "debt_to_equity": round(info.get("debtToEquity", 0) or 0, 2),
                "roe": round((info.get("returnOnEquity", 0) or 0) * 100, 2),
                "ytd_return": round(ytd_return, 2),
                "return_3m": round(return_3m, 2),
                "volatility_annualized": round(volatility, 2),
                "beta": round(info.get("beta", 1) or 1, 2),
                "fifty_two_week_high": info.get("fiftyTwoWeekHigh", 0),
                "fifty_two_week_low": info.get("fiftyTwoWeekLow", 0),
                "dividend_yield": round((info.get("dividendYield", 0) or 0) * 100, 2),
                "avg_volume": int(avg_volume),
                "analyst_target": info.get("targetMeanPrice", 0),
                "recommendation": info.get("recommendationKey", "none"),
                "description": info.get("longBusinessSummary", "")[:500]
            }
            logger.info(f"Fetched data for {ticker}")

        except Exception as e:
            logger.error(f"Failed to fetch {ticker}: {e}")
            data[ticker] = {"ticker": ticker, "error": str(e)}

    return data


# ── Claude AI Report Generator ────────────────────────────────────────────────

def generate_report_with_claude(
    financial_data: dict,
    report_type: str,
    analyst_name: str,
    client_name: str,
    include_recommendation: bool
) -> dict:
    """Use Claude AI to generate a professional financial report."""

    # Format data for Claude
    data_summary = json.dumps(financial_data, indent=2)

    # Build the prompt based on report type
    if report_type == "executive":
        prompt_focus = "Focus on high-level insights, key metrics, and strategic recommendations suitable for C-suite executives."
    elif report_type == "risk":
        prompt_focus = "Focus heavily on risk analysis, volatility, downside scenarios, and risk-adjusted returns. Use actuarial thinking."
    else:
        prompt_focus = "Provide a comprehensive analysis covering fundamentals, technicals, risk, and outlook."

    recommendation_instruction = "Include specific BUY/HOLD/SELL recommendations with price targets." if include_recommendation else "Do not include specific buy/sell recommendations."

    prompt = f"""You are a senior financial analyst at a prestigious investment bank with expertise in equity research, risk analysis, and portfolio management. You also have actuarial training.

Generate a professional financial analysis report for {client_name}.

FINANCIAL DATA:
{data_summary}

REPORT REQUIREMENTS:
- Report Type: {report_type.upper()}
- {prompt_focus}
- {recommendation_instruction}
- Analyst: {analyst_name}
- Date: {datetime.now().strftime("%B %d, %Y")}

Generate the report with EXACTLY these sections in JSON format:

{{
    "executive_summary": "2-3 paragraph executive summary of key findings",
    "company_overview": "Brief overview of each company analyzed",
    "financial_performance": "Detailed analysis of financial metrics, revenue, profitability",
    "risk_assessment": "Comprehensive risk analysis including market risk, credit risk, operational risk, and volatility analysis using actuarial principles",
    "market_analysis": "Market position, competitive landscape, sector trends",
    "valuation_analysis": "P/E analysis, fair value estimates, comparison to peers",
    "investment_recommendation": "Specific recommendations with rationale and price targets",
    "key_metrics_table": {{
        "headers": ["Metric", "Value", "Assessment"],
        "rows": [["P/E Ratio", "value", "assessment"], ...]
    }},
    "conclusion": "Concise conclusion and next steps",
    "disclaimer": "Standard financial disclaimer"
}}

Respond ONLY with valid JSON. No markdown, no backticks, just pure JSON."""

    logger.info("Sending request to Claude AI...")

    message = claude.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=4000,
        messages=[
            {"role": "user", "content": prompt}
        ]
    )

    response_text = message.content[0].text
    logger.info("Received response from Claude AI")

    # Parse JSON response
    try:
        report_sections = json.loads(response_text)
    except json.JSONDecodeError:
        # Try to extract JSON if wrapped in anything
        import re
        json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
        if json_match:
            report_sections = json.loads(json_match.group())
        else:
            raise ValueError("Claude did not return valid JSON")

    return report_sections


# ── PDF Generator ─────────────────────────────────────────────────────────────

def generate_pdf(report_id: str, sections: dict, financial_data: dict,
                 analyst_name: str, client_name: str) -> str:
    """Generate a professional PDF report."""

    pdf_path = f"/tmp/{report_id}.pdf"
    doc = SimpleDocTemplate(pdf_path, pagesize=letter,
                           rightMargin=72, leftMargin=72,
                           topMargin=72, bottomMargin=72)

    styles = getSampleStyleSheet()
    story = []

    # Custom styles
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=24,
        textColor=colors.HexColor("#1a365d"),
        spaceAfter=12
    )
    heading_style = ParagraphStyle(
        "CustomHeading",
        parent=styles["Heading1"],
        fontSize=14,
        textColor=colors.HexColor("#2c5282"),
        spaceAfter=8,
        spaceBefore=16
    )
    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["Normal"],
        fontSize=10,
        spaceAfter=6,
        leading=14
    )

    # Header
    story.append(Paragraph("AI Financial Analysis Report", title_style))
    story.append(Paragraph(f"Prepared for: {client_name}", styles["Normal"]))
    story.append(Paragraph(f"Analyst: {analyst_name}", styles["Normal"]))
    story.append(Paragraph(f"Date: {datetime.now().strftime('%B %d, %Y')}", styles["Normal"]))
    story.append(Spacer(1, 0.3*inch))

    # Horizontal line
    story.append(Table([[""]], colWidths=[6.5*inch],
                       style=TableStyle([("LINEABOVE", (0,0), (-1,0), 2, colors.HexColor("#2c5282"))])))
    story.append(Spacer(1, 0.2*inch))

    # Report sections
    section_titles = {
        "executive_summary": "Executive Summary",
        "company_overview": "Company Overview",
        "financial_performance": "Financial Performance",
        "risk_assessment": "Risk Assessment",
        "market_analysis": "Market Analysis",
        "valuation_analysis": "Valuation Analysis",
        "investment_recommendation": "Investment Recommendation",
        "conclusion": "Conclusion",
        "disclaimer": "Disclaimer"
    }

    for key, title in section_titles.items():
        if key in sections and key != "key_metrics_table":
            story.append(Paragraph(title, heading_style))
            text = sections[key]
            if isinstance(text, str):
                for para in text.split("\n"):
                    if para.strip():
                        story.append(Paragraph(para, body_style))
            story.append(Spacer(1, 0.1*inch))

        # Key metrics table
        if key == "conclusion" and "key_metrics_table" in sections:
            story.append(Paragraph("Key Metrics Summary", heading_style))
            table_data = sections["key_metrics_table"]
            if "headers" in table_data and "rows" in table_data:
                table_rows = [table_data["headers"]] + table_data["rows"]
                t = Table(table_rows, colWidths=[2.5*inch, 2*inch, 2*inch])
                t.setStyle(TableStyle([
                    ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#2c5282")),
                    ("TEXTCOLOR", (0,0), (-1,0), colors.white),
                    ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
                    ("FONTSIZE", (0,0), (-1,-1), 9),
                    ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, colors.HexColor("#EBF8FF")]),
                    ("GRID", (0,0), (-1,-1), 0.5, colors.grey),
                    ("ALIGN", (0,0), (-1,-1), "CENTER"),
                    ("PADDING", (0,0), (-1,-1), 6),
                ]))
                story.append(t)
                story.append(Spacer(1, 0.2*inch))

    doc.build(story)
    logger.info(f"PDF generated: {pdf_path}")
    return pdf_path


# ── API Routes ────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "AI Financial Report Generator API", "version": "1.0.0", "status": "healthy"}


@app.get("/health")
def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.post("/generate-report", response_model=ReportResponse)
async def generate_report(request: ReportRequest):
    """
    Generate a professional AI-powered financial report.
    Fetches live data from Yahoo Finance and uses Claude AI for analysis.
    """
    report_id = str(uuid.uuid4())
    logger.info(f"Generating report {report_id} for tickers: {request.tickers}")

    try:
        # Step 1: Fetch financial data
        logger.info("Step 1: Fetching financial data...")
        financial_data = fetch_financial_data(request.tickers)

        # Step 2: Generate report with Claude
        logger.info("Step 2: Generating report with Claude AI...")
        sections = generate_report_with_claude(
            financial_data=financial_data,
            report_type=request.report_type,
            analyst_name=request.analyst_name,
            client_name=request.client_name,
            include_recommendation=request.include_recommendation
        )

        # Step 3: Generate PDF
        logger.info("Step 3: Generating PDF...")
        pdf_path = generate_pdf(
            report_id=report_id,
            sections=sections,
            financial_data=financial_data,
            analyst_name=request.analyst_name,
            client_name=request.client_name
        )

        # Step 4: Upload PDF to S3
        pdf_url = None
        try:
            s3.upload_file(pdf_path, REPORT_BUCKET, f"reports/{report_id}.pdf")
            pdf_url = f"https://{REPORT_BUCKET}.s3.amazonaws.com/reports/{report_id}.pdf"
            logger.info(f"PDF uploaded to S3: {pdf_url}")
        except Exception as e:
            logger.warning(f"S3 upload failed (continuing): {e}")
            pdf_url = f"/download-report/{report_id}"

        return ReportResponse(
            report_id=report_id,
            status="completed",
            tickers=request.tickers,
            report_type=request.report_type,
            created_at=datetime.now(timezone.utc).isoformat(),
            sections=sections,
            pdf_url=pdf_url
        )

    except Exception as e:
        logger.error(f"Report generation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/download-report/{report_id}")
def download_report(report_id: str):
    """Download a generated PDF report."""
    pdf_path = f"/tmp/{report_id}.pdf"
    if not os.path.exists(pdf_path):
        raise HTTPException(status_code=404, detail="Report not found")
    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=f"financial_report_{report_id}.pdf"
    )


@app.get("/sample-tickers")
def sample_tickers():
    """Return sample ticker suggestions by sector."""
    return {
        "technology": ["AAPL", "MSFT", "GOOGL", "NVDA", "META"],
        "finance": ["JPM", "BAC", "GS", "MS", "WFC"],
        "healthcare": ["UNH", "JNJ", "PFE", "ABBV", "MRK"],
        "energy": ["XOM", "CVX", "COP", "SLB", "EOG"],
        "consumer": ["AMZN", "TSLA", "HD", "MCD", "NKE"]
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
