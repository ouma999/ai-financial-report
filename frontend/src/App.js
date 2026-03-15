import { useState } from "react";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

const SAMPLE_TICKERS = {
  Technology: ["AAPL", "MSFT", "GOOGL", "NVDA", "META"],
  Finance: ["JPM", "BAC", "GS", "MS", "WFC"],
  Healthcare: ["UNH", "JNJ", "PFE", "ABBV", "MRK"],
  Energy: ["XOM", "CVX", "COP", "SLB", "EOG"],
  Consumer: ["AMZN", "TSLA", "HD", "MCD", "NKE"],
};

export default function App() {
  const [tickers, setTickers] = useState("");
  const [reportType, setReportType] = useState("comprehensive");
  const [analystName, setAnalystName] = useState("AI Analyst");
  const [clientName, setClientName] = useState("Valued Client");
  const [includeRec, setIncludeRec] = useState(true);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState("executive_summary");
  const [progress, setProgress] = useState(0);

  const generateReport = async () => {
    if (!tickers.trim()) {
      setError("Please enter at least one ticker symbol");
      return;
    }

    setLoading(true);
    setError(null);
    setReport(null);
    setProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setProgress((p) => Math.min(p + 8, 90));
    }, 800);

    try {
      const tickerList = tickers
        .toUpperCase()
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t);

      const response = await fetch(`${API_URL}/generate-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tickers: tickerList,
          report_type: reportType,
          analyst_name: analystName,
          client_name: clientName,
          include_recommendation: includeRec,
        }),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);

      const data = await response.json();
      setProgress(100);
      setReport(data);
      setActiveSection("executive_summary");
    } catch (err) {
      setError(err.message);
    } finally {
      clearInterval(progressInterval);
      setLoading(false);
    }
  };

  const sectionLabels = {
    executive_summary: "Executive Summary",
    company_overview: "Company Overview",
    financial_performance: "Financial Performance",
    risk_assessment: "Risk Assessment",
    market_analysis: "Market Analysis",
    valuation_analysis: "Valuation",
    investment_recommendation: "Recommendation",
    key_metrics_table: "Key Metrics",
    conclusion: "Conclusion",
  };

  return (
    <div style={styles.app}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.logo}>
            <span style={styles.logoIcon}>📊</span>
            <div>
              <div style={styles.logoTitle}>FinanceAI</div>
              <div style={styles.logoSub}>AI-Powered Financial Reports</div>
            </div>
          </div>
          <div style={styles.headerBadge}>Powered by Claude AI</div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Left Panel — Configuration */}
        <div style={styles.leftPanel}>
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Generate Report</h2>

            {/* Ticker Input */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Stock Tickers *</label>
              <input
                style={styles.input}
                placeholder="AAPL, MSFT, JPM"
                value={tickers}
                onChange={(e) => setTickers(e.target.value)}
              />
              <div style={styles.hint}>Separate multiple tickers with commas</div>
            </div>

            {/* Quick Select */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Quick Select by Sector</label>
              <div style={styles.sectorGrid}>
                {Object.entries(SAMPLE_TICKERS).map(([sector, stocks]) => (
                  <div key={sector} style={styles.sectorGroup}>
                    <div style={styles.sectorName}>{sector}</div>
                    <div style={styles.tickerChips}>
                      {stocks.map((t) => (
                        <button
                          key={t}
                          style={styles.chip}
                          onClick={() => {
                            const current = tickers
                              ? tickers.split(",").map((x) => x.trim())
                              : [];
                            if (!current.includes(t)) {
                              setTickers(
                                [...current, t].filter(Boolean).join(", ")
                              );
                            }
                          }}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Report Type */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Report Type</label>
              <select
                style={styles.select}
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
              >
                <option value="comprehensive">Comprehensive Analysis</option>
                <option value="executive">Executive Summary</option>
                <option value="risk">Risk Analysis</option>
              </select>
            </div>

            {/* Names */}
            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Analyst Name</label>
                <input
                  style={styles.input}
                  value={analystName}
                  onChange={(e) => setAnalystName(e.target.value)}
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Client Name</label>
                <input
                  style={styles.input}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </div>
            </div>

            {/* Include Recommendation */}
            <div style={styles.checkRow}>
              <input
                type="checkbox"
                checked={includeRec}
                onChange={(e) => setIncludeRec(e.target.checked)}
                style={{ marginRight: 8 }}
              />
              <label style={styles.checkLabel}>
                Include Buy/Hold/Sell Recommendations
              </label>
            </div>

            {/* Generate Button */}
            <button
              style={{
                ...styles.generateBtn,
                opacity: loading ? 0.7 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
              onClick={generateReport}
              disabled={loading}
            >
              {loading ? "⏳ Generating Report..." : "🚀 Generate AI Report"}
            </button>

            {/* Progress Bar */}
            {loading && (
              <div style={styles.progressContainer}>
                <div style={styles.progressBar}>
                  <div
                    style={{ ...styles.progressFill, width: `${progress}%` }}
                  />
                </div>
                <div style={styles.progressText}>
                  {progress < 30
                    ? "📡 Fetching market data..."
                    : progress < 60
                    ? "🤖 Claude AI analyzing..."
                    : progress < 90
                    ? "📝 Writing report..."
                    : "✅ Finalizing..."}
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={styles.errorBox}>
                ❌ {error}
              </div>
            )}
          </div>

          {/* Features Card */}
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>What's Included</h3>
            {[
              "📊 Live market data from Yahoo Finance",
              "🤖 Claude AI-powered analysis",
              "⚠️ Actuarial risk assessment",
              "💹 Valuation & price targets",
              "📈 Technical indicators",
              "📄 Downloadable PDF report",
            ].map((f) => (
              <div key={f} style={styles.feature}>
                {f}
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel — Report Output */}
        <div style={styles.rightPanel}>
          {!report && !loading && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>📋</div>
              <h3 style={styles.emptyTitle}>Your Report Will Appear Here</h3>
              <p style={styles.emptyText}>
                Enter stock tickers and click Generate to create a professional
                AI-powered financial analysis report in seconds.
              </p>
              <div style={styles.exampleBox}>
                <div style={styles.exampleTitle}>Try these examples:</div>
                <div style={styles.exampleChips}>
                  {["AAPL, MSFT", "JPM, BAC, GS", "XOM, CVX"].map((ex) => (
                    <button
                      key={ex}
                      style={styles.exampleChip}
                      onClick={() => setTickers(ex)}
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div style={styles.loadingState}>
              <div style={styles.loadingIcon}>🤖</div>
              <h3 style={styles.loadingTitle}>Claude AI is analyzing...</h3>
              <p style={styles.loadingText}>
                Fetching live market data, running financial models, and
                generating your professional report.
              </p>
            </div>
          )}

          {report && (
            <div style={styles.reportContainer}>
              {/* Report Header */}
              <div style={styles.reportHeader}>
                <div>
                  <div style={styles.reportTitle}>Financial Analysis Report</div>
                  <div style={styles.reportMeta}>
                    {report.tickers.join(" • ")} •{" "}
                    {new Date(report.created_at).toLocaleDateString()} •{" "}
                    {report.report_type.toUpperCase()}
                  </div>
                </div>
                {report.pdf_url && (
                  <a
                    href={report.pdf_url}
                    target="_blank"
                    rel="noreferrer"
                    style={styles.downloadBtn}
                  >
                    📥 Download PDF
                  </a>
                )}
              </div>

              {/* Section Tabs */}
              <div style={styles.tabs}>
                {Object.entries(sectionLabels)
                  .filter(([key]) => report.sections[key])
                  .map(([key, label]) => (
                    <button
                      key={key}
                      style={{
                        ...styles.tab,
                        ...(activeSection === key ? styles.tabActive : {}),
                      }}
                      onClick={() => setActiveSection(key)}
                    >
                      {label}
                    </button>
                  ))}
              </div>

              {/* Section Content */}
              <div style={styles.sectionContent}>
                {activeSection === "key_metrics_table" &&
                report.sections.key_metrics_table ? (
                  <div>
                    <h3 style={styles.sectionTitle}>Key Metrics Summary</h3>
                    <table style={styles.metricsTable}>
                      <thead>
                        <tr>
                          {report.sections.key_metrics_table.headers?.map(
                            (h) => (
                              <th key={h} style={styles.tableHeader}>
                                {h}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {report.sections.key_metrics_table.rows?.map(
                          (row, i) => (
                            <tr
                              key={i}
                              style={{
                                background:
                                  i % 2 === 0 ? "#f7fafc" : "white",
                              }}
                            >
                              {row.map((cell, j) => (
                                <td key={j} style={styles.tableCell}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div>
                    <h3 style={styles.sectionTitle}>
                      {sectionLabels[activeSection]}
                    </h3>
                    <div style={styles.sectionText}>
                      {report.sections[activeSection]
                        ?.split("\n")
                        .map((para, i) =>
                          para.trim() ? (
                            <p key={i} style={styles.paragraph}>
                              {para}
                            </p>
                          ) : null
                        )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const styles = {
  app: { fontFamily: "'Segoe UI', sans-serif", background: "#f0f4f8", minHeight: "100vh" },
  header: { background: "linear-gradient(135deg, #1a365d 0%, #2c5282 100%)", padding: "0 24px", boxShadow: "0 2px 8px rgba(0,0,0,0.2)" },
  headerContent: { maxWidth: 1400, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 },
  logo: { display: "flex", alignItems: "center", gap: 12 },
  logoIcon: { fontSize: 28 },
  logoTitle: { color: "white", fontSize: 20, fontWeight: 700 },
  logoSub: { color: "#90cdf4", fontSize: 12 },
  headerBadge: { background: "rgba(255,255,255,0.15)", color: "white", padding: "4px 12px", borderRadius: 20, fontSize: 12 },
  main: { maxWidth: 1400, margin: "24px auto", padding: "0 24px", display: "flex", gap: 24 },
  leftPanel: { width: 380, flexShrink: 0, display: "flex", flexDirection: "column", gap: 16 },
  rightPanel: { flex: 1, minWidth: 0 },
  card: { background: "white", borderRadius: 12, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.1)" },
  cardTitle: { fontSize: 18, fontWeight: 700, color: "#1a365d", marginBottom: 16, marginTop: 0 },
  formGroup: { marginBottom: 16 },
  formRow: { display: "flex", gap: 12 },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#4a5568", marginBottom: 6 },
  input: { width: "100%", padding: "8px 12px", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 14, boxSizing: "border-box", outline: "none" },
  select: { width: "100%", padding: "8px 12px", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 14, background: "white" },
  hint: { fontSize: 11, color: "#718096", marginTop: 4 },
  sectorGrid: { display: "flex", flexDirection: "column", gap: 8 },
  sectorGroup: { display: "flex", alignItems: "center", gap: 8 },
  sectorName: { fontSize: 11, fontWeight: 600, color: "#718096", width: 80, flexShrink: 0 },
  tickerChips: { display: "flex", flexWrap: "wrap", gap: 4 },
  chip: { padding: "2px 8px", background: "#ebf8ff", color: "#2b6cb0", border: "1px solid #bee3f8", borderRadius: 12, fontSize: 11, cursor: "pointer", fontWeight: 600 },
  checkRow: { display: "flex", alignItems: "center", marginBottom: 16 },
  checkLabel: { fontSize: 13, color: "#4a5568" },
  generateBtn: { width: "100%", padding: "12px 24px", background: "linear-gradient(135deg, #2b6cb0, #1a365d)", color: "white", border: "none", borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: "pointer" },
  progressContainer: { marginTop: 12 },
  progressBar: { height: 6, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", background: "linear-gradient(90deg, #4299e1, #2b6cb0)", transition: "width 0.5s ease", borderRadius: 3 },
  progressText: { fontSize: 12, color: "#718096", marginTop: 6, textAlign: "center" },
  errorBox: { marginTop: 12, padding: 12, background: "#fff5f5", border: "1px solid #feb2b2", borderRadius: 8, color: "#c53030", fontSize: 13 },
  feature: { padding: "6px 0", fontSize: 13, color: "#4a5568", borderBottom: "1px solid #f7fafc" },
  emptyState: { background: "white", borderRadius: 12, padding: 48, textAlign: "center", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: 700, color: "#1a365d", marginBottom: 8 },
  emptyText: { color: "#718096", fontSize: 14, lineHeight: 1.6, maxWidth: 400, margin: "0 auto 24px" },
  exampleBox: { background: "#f7fafc", borderRadius: 8, padding: 16 },
  exampleTitle: { fontSize: 13, fontWeight: 600, color: "#4a5568", marginBottom: 8 },
  exampleChips: { display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" },
  exampleChip: { padding: "6px 16px", background: "white", border: "1px solid #bee3f8", color: "#2b6cb0", borderRadius: 20, fontSize: 13, cursor: "pointer", fontWeight: 600 },
  loadingState: { background: "white", borderRadius: 12, padding: 48, textAlign: "center", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" },
  loadingIcon: { fontSize: 48, marginBottom: 16 },
  loadingTitle: { fontSize: 20, fontWeight: 700, color: "#1a365d", marginBottom: 8 },
  loadingText: { color: "#718096", fontSize: 14, lineHeight: 1.6 },
  reportContainer: { background: "white", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.1)", overflow: "hidden" },
  reportHeader: { background: "linear-gradient(135deg, #1a365d, #2c5282)", padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" },
  reportTitle: { color: "white", fontSize: 18, fontWeight: 700 },
  reportMeta: { color: "#90cdf4", fontSize: 12, marginTop: 4 },
  downloadBtn: { padding: "8px 16px", background: "rgba(255,255,255,0.15)", color: "white", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 600 },
  tabs: { display: "flex", overflowX: "auto", borderBottom: "1px solid #e2e8f0", padding: "0 16px" },
  tab: { padding: "12px 16px", background: "none", border: "none", borderBottom: "2px solid transparent", color: "#718096", fontSize: 13, cursor: "pointer", whiteSpace: "nowrap", fontWeight: 500 },
  tabActive: { color: "#2b6cb0", borderBottomColor: "#2b6cb0", fontWeight: 700 },
  sectionContent: { padding: 24, maxHeight: 600, overflowY: "auto" },
  sectionTitle: { fontSize: 18, fontWeight: 700, color: "#1a365d", marginBottom: 16, marginTop: 0 },
  sectionText: { lineHeight: 1.8 },
  paragraph: { marginBottom: 12, color: "#2d3748", fontSize: 14, lineHeight: 1.8 },
  metricsTable: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  tableHeader: { background: "#1a365d", color: "white", padding: "10px 16px", textAlign: "left", fontWeight: 600 },
  tableCell: { padding: "10px 16px", borderBottom: "1px solid #e2e8f0", color: "#2d3748" },
};
