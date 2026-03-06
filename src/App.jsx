import { useState, useEffect, useRef } from "react";
import { AreaChart, Area, BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";

// ─── NGFS Scenario Definitions ────────────────────────────────────────────────
const SCENARIOS = {
  net_zero: {
    id: "net_zero",
    label: "Net Zero 2050",
    shortLabel: "NZ2050",
    color: "#00C896",
    textColor: "#00C896",
    description: "Transition ordonnée et ambitieuse vers la neutralité carbone d'ici 2050. Forte hausse du prix carbone, transformation rapide des secteurs.",
    physicalRisk: 0.2,
    transitionRisk: 0.85,
    tempTarget: "+1.5°C",
    carbonPrice2030: 130,
    carbonPrice2050: 250,
    stranded: 0.15,
    gdpImpact: -2.1,
  },
  delayed: {
    id: "delayed",
    label: "Delayed Transition",
    shortLabel: "DT",
    color: "#F5A623",
    textColor: "#F5A623",
    description: "Politiques climatiques tardives et brusques après 2030. Risque de transition maximal, actifs échoués massifs, chocs économiques.",
    physicalRisk: 0.45,
    transitionRisk: 0.95,
    tempTarget: "+1.8°C",
    carbonPrice2030: 30,
    carbonPrice2050: 600,
    stranded: 0.38,
    gdpImpact: -4.7,
  },
  hot_house: {
    id: "hot_house",
    label: "Hot House World",
    shortLabel: "HHW",
    color: "#FF4B4B",
    textColor: "#FF4B4B",
    description: "Absence d'action climatique significative. Risques physiques catastrophiques : hausse des températures, événements extrêmes, pertes agricoles.",
    physicalRisk: 0.92,
    transitionRisk: 0.08,
    tempTarget: "+3.0°C",
    carbonPrice2030: 10,
    carbonPrice2050: 15,
    stranded: 0.05,
    gdpImpact: -8.3,
  },
  below_2: {
    id: "below_2",
    label: "Below 2°C",
    shortLabel: "B2°C",
    color: "#4B9EFF",
    textColor: "#4B9EFF",
    description: "Transition progressive mais insuffisante pour 1.5°C. Scénario médian entre ambition et réalisme politique actuel.",
    physicalRisk: 0.35,
    transitionRisk: 0.55,
    tempTarget: "+1.8°C",
    carbonPrice2030: 75,
    carbonPrice2050: 150,
    stranded: 0.22,
    gdpImpact: -3.2,
  },
};

// ─── Sector Definitions ────────────────────────────────────────────────────────
const SECTORS = [
  { id: "oil_gas", label: "Pétrole & Gaz", icon: "⛽", transitionSensitivity: 0.95, physicalSensitivity: 0.4, carbonIntensity: 420 },
  { id: "utilities", label: "Utilities / Énergie", icon: "⚡", transitionSensitivity: 0.75, physicalSensitivity: 0.5, carbonIntensity: 280 },
  { id: "auto", label: "Automobile", icon: "🚗", transitionSensitivity: 0.65, physicalSensitivity: 0.25, carbonIntensity: 180 },
  { id: "real_estate", label: "Immobilier", icon: "🏢", transitionSensitivity: 0.45, physicalSensitivity: 0.7, carbonIntensity: 95 },
  { id: "agri", label: "Agriculture & Alim.", icon: "🌾", transitionSensitivity: 0.3, physicalSensitivity: 0.85, carbonIntensity: 150 },
  { id: "finance", label: "Services Financiers", icon: "🏦", transitionSensitivity: 0.2, physicalSensitivity: 0.15, carbonIntensity: 25 },
  { id: "tech", label: "Technologie", icon: "💻", transitionSensitivity: 0.15, physicalSensitivity: 0.1, carbonIntensity: 40 },
  { id: "pharma", label: "Santé / Pharma", icon: "💊", transitionSensitivity: 0.1, physicalSensitivity: 0.2, carbonIntensity: 30 },
];

// ─── Computation Engine ───────────────────────────────────────────────────────
function computeStressTest(portfolio, scenarioId, horizon) {
  const scenario = SCENARIOS[scenarioId];
  const years = Array.from({ length: horizon === "2030" ? 6 : 11 }, (_, i) => 2025 + i * (horizon === "2030" ? 1 : 2.5));

  let totalExposure = portfolio.reduce((s, p) => s + p.amount, 0);
  if (totalExposure === 0) totalExposure = 1;

  // Per-sector losses
  const sectorResults = portfolio.map((position) => {
    const sector = SECTORS.find((s) => s.id === position.sectorId);
    const weight = position.amount / totalExposure;

    const transitionLoss = position.amount * sector.transitionSensitivity * scenario.transitionRisk * 0.4;
    const physicalLoss = position.amount * sector.physicalSensitivity * scenario.physicalRisk * 0.35;
    const strandedLoss = position.amount * scenario.stranded * sector.transitionSensitivity;
    const totalLoss = transitionLoss + physicalLoss + strandedLoss;
    const lossRate = totalLoss / position.amount;

    return {
      sector: sector.label,
      icon: sector.icon,
      amount: position.amount,
      weight: weight * 100,
      transitionLoss,
      physicalLoss,
      strandedLoss,
      totalLoss,
      lossRate,
      residual: position.amount - totalLoss,
    };
  });

  const totalLoss = sectorResults.reduce((s, r) => s + r.totalLoss, 0);
  const lossRate = totalLoss / totalExposure;

  // Timeline projection
  const timeline = years.map((year, i) => {
    const progress = i / (years.length - 1);
    const factor = 0.1 + progress * 0.9;
    return {
      year,
      valeur: Math.round(totalExposure - totalLoss * factor),
      pertes: Math.round(totalLoss * factor),
      transition: Math.round(sectorResults.reduce((s, r) => s + r.transitionLoss, 0) * factor),
      physique: Math.round(sectorResults.reduce((s, r) => s + r.physicalLoss, 0) * factor),
    };
  });

  // Radar data
  const radarData = [
    { subject: "Risque Transition", value: Math.round(scenario.transitionRisk * 100) },
    { subject: "Risque Physique", value: Math.round(scenario.physicalRisk * 100) },
    { subject: "Actifs Échoués", value: Math.round(scenario.stranded * 100) },
    { subject: "Impact PIB", value: Math.round(Math.abs(scenario.gdpImpact) * 10) },
    { subject: "Prix Carbone", value: Math.min(100, Math.round(scenario.carbonPrice2050 / 6)) },
  ];

  // Portfolio carbon footprint
  const weightedCarbonIntensity = portfolio.reduce((s, p) => {
    const sector = SECTORS.find((sec) => sec.id === p.sectorId);
    return s + (p.amount / totalExposure) * sector.carbonIntensity;
  }, 0);

  return {
    scenario,
    totalExposure,
    totalLoss,
    lossRate,
    sectorResults,
    timeline,
    radarData,
    weightedCarbonIntensity,
    alignmentScore: Math.max(0, 100 - lossRate * 100 - weightedCarbonIntensity / 10),
  };
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: "#0F1923", border: "1px solid #1E3A4A", borderRadius: 6, padding: "10px 14px" }}>
        <p style={{ color: "#8FAFC0", fontSize: 11, marginBottom: 6 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontSize: 12, margin: "2px 0" }}>
            {p.name}: {typeof p.value === "number" ? p.value.toLocaleString("fr-FR") + " M€" : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function ClimateStressTest() {
  const [portfolio, setPortfolio] = useState([
    { id: 1, sectorId: "oil_gas", amount: 150 },
    { id: 2, sectorId: "utilities", amount: 200 },
    { id: 3, sectorId: "real_estate", amount: 180 },
    { id: 4, sectorId: "auto", amount: 120 },
    { id: 5, sectorId: "tech", amount: 250 },
  ]);
  const [selectedScenario, setSelectedScenario] = useState("net_zero");
  const [horizon, setHorizon] = useState("2030");
  const [activeTab, setActiveTab] = useState("results");
  const [animKey, setAnimKey] = useState(0);
  const [showAddRow, setShowAddRow] = useState(false);
  const [newSector, setNewSector] = useState("finance");
  const [newAmount, setNewAmount] = useState(100);

  const results = computeStressTest(portfolio, selectedScenario, horizon);
  const scenario = SCENARIOS[selectedScenario];

  const runTest = () => setAnimKey((k) => k + 1);

  const updateAmount = (id, val) => {
    setPortfolio((prev) => prev.map((p) => (p.id === id ? { ...p, amount: Math.max(0, parseInt(val) || 0) } : p)));
  };

  const removeLine = (id) => setPortfolio((prev) => prev.filter((p) => p.id !== id));

  const addLine = () => {
    setPortfolio((prev) => [...prev, { id: Date.now(), sectorId: newSector, amount: newAmount }]);
    setShowAddRow(false);
    setNewAmount(100);
  };

  const getRiskLevel = (rate) => {
    if (rate < 0.1) return { label: "Faible", color: "#00C896" };
    if (rate < 0.25) return { label: "Modéré", color: "#F5A623" };
    if (rate < 0.4) return { label: "Élevé", color: "#FF8C42" };
    return { label: "Critique", color: "#FF4B4B" };
  };

  const riskLevel = getRiskLevel(results.lossRate);

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', 'Courier New', monospace", background: "#080E14", minHeight: "100vh", color: "#C8DCE8", padding: "0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=DM+Sans:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #0F1923; } ::-webkit-scrollbar-thumb { background: #1E3A4A; border-radius: 2px; }
        .scenario-btn { background: transparent; border: 1px solid #1E3A4A; border-radius: 4px; padding: 10px 14px; cursor: pointer; transition: all 0.2s; text-align: left; }
        .scenario-btn:hover { border-color: #2A5A6E; background: #0F1923; }
        .scenario-btn.active { border-color: var(--sc-color); background: color-mix(in srgb, var(--sc-color) 8%, transparent); }
        .tab-btn { background: transparent; border: none; border-bottom: 2px solid transparent; padding: 10px 20px; cursor: pointer; font-family: inherit; font-size: 12px; letter-spacing: 0.1em; color: #4A7A8E; transition: all 0.2s; text-transform: uppercase; }
        .tab-btn:hover { color: #8FAFC0; }
        .tab-btn.active { color: #C8DCE8; border-bottom-color: #00C896; }
        .run-btn { background: linear-gradient(135deg, #00C896, #0097B2); border: none; border-radius: 4px; padding: 12px 28px; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600; letter-spacing: 0.15em; color: #080E14; text-transform: uppercase; transition: all 0.2s; }
        .run-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 20px rgba(0, 200, 150, 0.3); }
        .metric-card { background: #0F1923; border: 1px solid #1E3A4A; border-radius: 6px; padding: 18px 20px; }
        .input-field { background: #0F1923; border: 1px solid #1E3A4A; border-radius: 4px; color: #C8DCE8; font-family: inherit; font-size: 13px; padding: 8px 10px; width: 100%; transition: border-color 0.2s; }
        .input-field:focus { outline: none; border-color: #00C896; }
        select.input-field { cursor: pointer; }
        .sector-row { display: flex; align-items: center; gap: 12px; background: #0F1923; border: 1px solid #1E3A4A; border-radius: 4px; padding: 10px 14px; margin-bottom: 8px; }
        .del-btn { background: transparent; border: 1px solid #2A3A48; border-radius: 3px; color: #FF4B4B; cursor: pointer; font-size: 12px; padding: 3px 8px; opacity: 0.6; transition: opacity 0.2s; }
        .del-btn:hover { opacity: 1; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .anim-in { animation: fadeInUp 0.4s ease forwards; }
      `}</style>

      {/* Header */}
      <div style={{ borderBottom: "1px solid #1E3A4A", padding: "20px 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: "0.25em", color: "#4A7A8E", textTransform: "uppercase", marginBottom: 6 }}>
            NGFS Climate Scenarios — Stress Test Engine v2.1
          </div>
          <h1 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 22, fontWeight: 600, color: "#E8F4F8", letterSpacing: "-0.02em" }}>
            Simulateur de Stress Test Climatique
          </h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.1em" }}>RÉFÉRENTIEL</div>
          <div style={{ fontSize: 12, color: "#00C896", marginTop: 2 }}>BCE • EBA • NGFS • TCFD</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 0, height: "calc(100vh - 73px)", overflow: "hidden" }}>

        {/* Left Panel — Configuration */}
        <div style={{ borderRight: "1px solid #1E3A4A", overflowY: "auto", padding: "24px 20px" }}>

          {/* Scenario Selector */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 10, letterSpacing: "0.2em", color: "#4A7A8E", textTransform: "uppercase", marginBottom: 12 }}>
              01 — Scénario NGFS
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {Object.values(SCENARIOS).map((sc) => (
                <button
                  key={sc.id}
                  className={`scenario-btn ${selectedScenario === sc.id ? "active" : ""}`}
                  style={{ "--sc-color": sc.color }}
                  onClick={() => setSelectedScenario(sc.id)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: selectedScenario === sc.id ? sc.color : "#8FAFC0", letterSpacing: "0.05em" }}>
                      {sc.label}
                    </span>
                    <span style={{ fontSize: 10, color: sc.color, background: `${sc.color}18`, padding: "2px 6px", borderRadius: 2 }}>
                      {sc.tempTarget}
                    </span>
                  </div>
                  <div style={{ fontSize: 10, color: "#4A7A8E", lineHeight: 1.5 }}>{sc.description.substring(0, 80)}...</div>
                </button>
              ))}
            </div>
          </div>

          {/* Horizon */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 10, letterSpacing: "0.2em", color: "#4A7A8E", textTransform: "uppercase", marginBottom: 12 }}>
              02 — Horizon Temporel
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {["2030", "2050"].map((h) => (
                <button
                  key={h}
                  onClick={() => setHorizon(h)}
                  style={{
                    flex: 1, padding: "10px", border: "1px solid", borderRadius: 4, cursor: "pointer",
                    fontFamily: "inherit", fontSize: 13, fontWeight: 600, letterSpacing: "0.1em",
                    background: horizon === h ? "#00C89618" : "transparent",
                    borderColor: horizon === h ? "#00C896" : "#1E3A4A",
                    color: horizon === h ? "#00C896" : "#4A7A8E",
                    transition: "all 0.2s"
                  }}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          {/* Portfolio */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 10, letterSpacing: "0.2em", color: "#4A7A8E", textTransform: "uppercase", marginBottom: 12 }}>
              03 — Composition du Portefeuille (M€)
            </div>
            {portfolio.map((p) => {
              const sector = SECTORS.find((s) => s.id === p.sectorId);
              return (
                <div key={p.id} className="sector-row">
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{sector.icon}</span>
                  <span style={{ fontSize: 11, color: "#8FAFC0", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {sector.label}
                  </span>
                  <input
                    type="number"
                    value={p.amount}
                    onChange={(e) => updateAmount(p.id, e.target.value)}
                    className="input-field"
                    style={{ width: 70, textAlign: "right", flexShrink: 0 }}
                  />
                  <button className="del-btn" onClick={() => removeLine(p.id)}>×</button>
                </div>
              );
            })}

            {showAddRow ? (
              <div style={{ background: "#0F1923", border: "1px solid #00C89640", borderRadius: 4, padding: "12px", marginBottom: 8 }}>
                <select className="input-field" value={newSector} onChange={(e) => setNewSector(e.target.value)} style={{ marginBottom: 8 }}>
                  {SECTORS.filter((s) => !portfolio.find((p) => p.sectorId === s.id)).map((s) => (
                    <option key={s.id} value={s.id}>{s.icon} {s.label}</option>
                  ))}
                </select>
                <div style={{ display: "flex", gap: 8 }}>
                  <input type="number" value={newAmount} onChange={(e) => setNewAmount(parseInt(e.target.value) || 0)} className="input-field" placeholder="Montant M€" />
                  <button onClick={addLine} style={{ background: "#00C896", border: "none", borderRadius: 4, color: "#080E14", cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700, padding: "0 14px", flexShrink: 0 }}>+</button>
                  <button onClick={() => setShowAddRow(false)} style={{ background: "transparent", border: "1px solid #1E3A4A", borderRadius: 4, color: "#4A7A8E", cursor: "pointer", fontFamily: "inherit", fontSize: 12, padding: "0 10px" }}>✕</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setShowAddRow(true)} style={{ width: "100%", background: "transparent", border: "1px dashed #2A5A6E", borderRadius: 4, color: "#4A7A8E", cursor: "pointer", fontFamily: "inherit", fontSize: 11, padding: "10px", letterSpacing: "0.1em", transition: "all 0.2s" }}>
                + AJOUTER UN SECTEUR
              </button>
            )}
          </div>

          {/* Total + Run */}
          <div style={{ background: "#0F1923", border: "1px solid #1E3A4A", borderRadius: 6, padding: "14px 16px", marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span style={{ color: "#4A7A8E" }}>Exposition totale</span>
              <span style={{ color: "#C8DCE8", fontWeight: 600 }}>{results.totalExposure.toLocaleString("fr-FR")} M€</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 8 }}>
              <span style={{ color: "#4A7A8E" }}>Positions</span>
              <span style={{ color: "#C8DCE8" }}>{portfolio.length} secteurs</span>
            </div>
          </div>

          <button className="run-btn" onClick={runTest} style={{ width: "100%" }}>
            ▶ Lancer le Stress Test
          </button>
        </div>

        {/* Right Panel — Results */}
        <div style={{ overflowY: "auto", padding: "0" }}>

          {/* Tabs */}
          <div style={{ borderBottom: "1px solid #1E3A4A", padding: "0 24px", display: "flex", alignItems: "center", gap: 4 }}>
            {[
              { id: "results", label: "Résultats" },
              { id: "timeline", label: "Projection" },
              { id: "sectors", label: "Par Secteur" },
              { id: "radar", label: "Profil Risque" },
            ].map((t) => (
              <button key={t.id} className={`tab-btn ${activeTab === t.id ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
                {t.label}
              </button>
            ))}
            <div style={{ marginLeft: "auto", padding: "12px 0", display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: scenario.color }} />
              <span style={{ fontSize: 11, color: scenario.color, letterSpacing: "0.08em" }}>{scenario.label}</span>
              <span style={{ fontSize: 11, color: "#4A7A8E" }}>— Horizon {horizon}</span>
            </div>
          </div>

          <div key={animKey} className="anim-in" style={{ padding: "24px" }}>

            {/* ─── TAB: RÉSULTATS ─────────────────────────────────── */}
            {activeTab === "results" && (
              <div>
                {/* KPIs */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
                  {[
                    {
                      label: "Pertes Totales Estimées",
                      value: `${results.totalLoss.toFixed(0)} M€`,
                      sub: `${(results.lossRate * 100).toFixed(1)}% du portefeuille`,
                      color: riskLevel.color,
                      highlight: true,
                    },
                    {
                      label: "Niveau de Risque",
                      value: riskLevel.label,
                      sub: `Scénario ${scenario.shortLabel}`,
                      color: riskLevel.color,
                    },
                    {
                      label: "Intensité Carbone Moy.",
                      value: `${results.weightedCarbonIntensity.toFixed(0)} tCO₂/M€`,
                      sub: "Pondérée par exposition",
                      color: "#8FAFC0",
                    },
                    {
                      label: "Score d'Alignement",
                      value: `${results.alignmentScore.toFixed(0)}/100`,
                      sub: scenario.tempTarget,
                      color: "#4B9EFF",
                    },
                  ].map((m, i) => (
                    <div key={i} className="metric-card" style={m.highlight ? { borderColor: `${riskLevel.color}40` } : {}}>
                      <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>{m.label}</div>
                      <div style={{ fontSize: 22, fontWeight: 600, color: m.color, letterSpacing: "-0.02em", marginBottom: 4 }}>{m.value}</div>
                      <div style={{ fontSize: 10, color: "#4A7A8E" }}>{m.sub}</div>
                    </div>
                  ))}
                </div>

                {/* Breakdown bars */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
                  <div className="metric-card">
                    <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 16 }}>
                      Décomposition des Pertes
                    </div>
                    {[
                      { label: "Risque de Transition", value: results.sectorResults.reduce((s, r) => s + r.transitionLoss, 0), color: scenario.color, pct: scenario.transitionRisk },
                      { label: "Risque Physique", value: results.sectorResults.reduce((s, r) => s + r.physicalLoss, 0), color: "#FF8C42", pct: scenario.physicalRisk },
                      { label: "Actifs Échoués", value: results.sectorResults.reduce((s, r) => s + r.strandedLoss, 0), color: "#FF4B4B", pct: scenario.stranded },
                    ].map((item, i) => (
                      <div key={i} style={{ marginBottom: 14 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 6 }}>
                          <span style={{ color: "#8FAFC0" }}>{item.label}</span>
                          <span style={{ color: item.color }}>{item.value.toFixed(0)} M€</span>
                        </div>
                        <div style={{ background: "#1A2A36", borderRadius: 2, height: 4, overflow: "hidden" }}>
                          <div style={{ background: item.color, height: "100%", width: `${item.pct * 100}%`, borderRadius: 2, transition: "width 0.8s ease" }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="metric-card">
                    <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 16 }}>
                      Paramètres du Scénario
                    </div>
                    {[
                      { label: "Prix carbone 2030", value: `${scenario.carbonPrice2030} $/tCO₂` },
                      { label: "Prix carbone 2050", value: `${scenario.carbonPrice2050} $/tCO₂` },
                      { label: "Cible température", value: scenario.tempTarget },
                      { label: "Impact PIB estimé", value: `${scenario.gdpImpact}%` },
                      { label: "Taux d'actifs échoués", value: `${(scenario.stranded * 100).toFixed(0)}%` },
                    ].map((item, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: i < 4 ? "1px solid #1E3A4A" : "none" }}>
                        <span style={{ fontSize: 11, color: "#4A7A8E" }}>{item.label}</span>
                        <span style={{ fontSize: 11, color: "#C8DCE8", fontWeight: 500 }}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Comparison bar */}
                <div className="metric-card">
                  <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 16 }}>
                    Comparaison Inter-Scénarios — Taux de Perte
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {Object.values(SCENARIOS).map((sc) => {
                      const r = computeStressTest(portfolio, sc.id, horizon);
                      const isActive = sc.id === selectedScenario;
                      return (
                        <div key={sc.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <span style={{ fontSize: 10, color: sc.color, width: 100, flexShrink: 0 }}>{sc.label}</span>
                          <div style={{ flex: 1, background: "#1A2A36", borderRadius: 2, height: 6, overflow: "hidden" }}>
                            <div style={{ background: sc.color, height: "100%", width: `${r.lossRate * 100}%`, borderRadius: 2, opacity: isActive ? 1 : 0.5 }} />
                          </div>
                          <span style={{ fontSize: 11, color: isActive ? sc.color : "#4A7A8E", width: 50, textAlign: "right", flexShrink: 0 }}>
                            {(r.lossRate * 100).toFixed(1)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ─── TAB: TIMELINE ─────────────────────────────────── */}
            {activeTab === "timeline" && (
              <div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>
                    Projection de la Valeur du Portefeuille — {scenario.label}
                  </div>
                  <div style={{ fontSize: 11, color: "#4A7A8E" }}>
                    Évolution de la valeur résiduelle et accumulation des pertes sur la période {scenario.tempTarget}
                  </div>
                </div>
                <div style={{ height: 240, marginBottom: 24 }}>
                  <ResponsiveContainer>
                    <AreaChart data={results.timeline}>
                      <defs>
                        <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={scenario.color} stopOpacity={0.2} />
                          <stop offset="95%" stopColor={scenario.color} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gl" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#FF4B4B" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#FF4B4B" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E3A4A" />
                      <XAxis dataKey="year" tick={{ fill: "#4A7A8E", fontSize: 10 }} axisLine={{ stroke: "#1E3A4A" }} />
                      <YAxis tick={{ fill: "#4A7A8E", fontSize: 10 }} axisLine={{ stroke: "#1E3A4A" }} tickFormatter={(v) => `${v}M`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 11, color: "#8FAFC0" }} />
                      <Area type="monotone" dataKey="valeur" name="Valeur résiduelle" stroke={scenario.color} fill="url(#gv)" strokeWidth={2} />
                      <Area type="monotone" dataKey="pertes" name="Pertes cumulées" stroke="#FF4B4B" fill="url(#gl)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>
                    Décomposition Transition vs. Physique
                  </div>
                </div>
                <div style={{ height: 200 }}>
                  <ResponsiveContainer>
                    <BarChart data={results.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E3A4A" />
                      <XAxis dataKey="year" tick={{ fill: "#4A7A8E", fontSize: 10 }} axisLine={{ stroke: "#1E3A4A" }} />
                      <YAxis tick={{ fill: "#4A7A8E", fontSize: 10 }} axisLine={{ stroke: "#1E3A4A" }} tickFormatter={(v) => `${v}M`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 11, color: "#8FAFC0" }} />
                      <Bar dataKey="transition" name="Risque Transition" stackId="a" fill={scenario.color} opacity={0.85} radius={[0, 0, 0, 0]} />
                      <Bar dataKey="physique" name="Risque Physique" stackId="a" fill="#FF8C42" opacity={0.85} radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* ─── TAB: SECTORS ─────────────────────────────────── */}
            {activeTab === "sectors" && (
              <div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>
                    Analyse par Secteur — Pertes estimées sous scénario {scenario.label}
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
                  {results.sectorResults.sort((a, b) => b.lossRate - a.lossRate).map((r, i) => {
                    const rl = getRiskLevel(r.lossRate);
                    return (
                      <div key={i} style={{ background: "#0F1923", border: "1px solid #1E3A4A", borderRadius: 6, padding: "14px 18px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ fontSize: 20 }}>{r.icon}</span>
                            <div>
                              <div style={{ fontSize: 13, color: "#C8DCE8", fontWeight: 500 }}>{r.sector}</div>
                              <div style={{ fontSize: 10, color: "#4A7A8E" }}>{r.amount.toLocaleString("fr-FR")} M€ — {r.weight.toFixed(1)}% du portefeuille</div>
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 18, fontWeight: 600, color: rl.color }}>{r.totalLoss.toFixed(0)} M€</div>
                            <div style={{ fontSize: 10, background: `${rl.color}18`, color: rl.color, padding: "2px 8px", borderRadius: 2, marginTop: 2 }}>
                              {rl.label} — {(r.lossRate * 100).toFixed(1)}%
                            </div>
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                          {[
                            { label: "Transition", value: r.transitionLoss, color: scenario.color },
                            { label: "Physique", value: r.physicalLoss, color: "#FF8C42" },
                            { label: "Stranded", value: r.strandedLoss, color: "#FF4B4B" },
                          ].map((item, j) => (
                            <div key={j} style={{ background: "#0A1520", borderRadius: 4, padding: "8px 10px" }}>
                              <div style={{ fontSize: 9, color: "#4A7A8E", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>{item.label}</div>
                              <div style={{ fontSize: 13, color: item.color, fontWeight: 600 }}>{item.value.toFixed(0)} M€</div>
                            </div>
                          ))}
                        </div>
                        <div style={{ marginTop: 10, background: "#1A2A36", borderRadius: 2, height: 4, overflow: "hidden" }}>
                          <div style={{ background: rl.color, height: "100%", width: `${r.lossRate * 100}%`, borderRadius: 2 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ─── TAB: RADAR ─────────────────────────────────── */}
            {activeTab === "radar" && (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                  <div className="metric-card">
                    <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 16 }}>
                      Profil de Risque — {scenario.label}
                    </div>
                    <div style={{ height: 280 }}>
                      <ResponsiveContainer>
                        <RadarChart data={results.radarData} cx="50%" cy="50%">
                          <PolarGrid stroke="#1E3A4A" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: "#4A7A8E", fontSize: 10 }} />
                          <Radar name={scenario.label} dataKey="value" stroke={scenario.color} fill={scenario.color} fillOpacity={0.15} strokeWidth={2} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="metric-card">
                    <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 16 }}>
                      Comparaison Tous Scénarios
                    </div>
                    <div style={{ height: 280 }}>
                      <ResponsiveContainer>
                        {(() => {
                          const subjects = ["Risque Transition", "Risque Physique", "Actifs Échoués", "Impact PIB", "Prix Carbone"];
                          const allData = subjects.map((subject) => {
                            const row = { subject };
                            Object.values(SCENARIOS).forEach((sc) => {
                              const r = computeStressTest(portfolio, sc.id, horizon);
                              const point = r.radarData.find((d) => d.subject === subject);
                              row[sc.id] = point ? point.value : 0;
                            });
                            return row;
                          });
                          return (
                            <RadarChart data={allData} cx="50%" cy="50%">
                              <PolarGrid stroke="#1E3A4A" />
                              <PolarAngleAxis dataKey="subject" tick={{ fill: "#4A7A8E", fontSize: 9 }} />
                              {Object.values(SCENARIOS).map((sc) => (
                                <Radar
                                  key={sc.id}
                                  name={sc.label}
                                  dataKey={sc.id}
                                  stroke={sc.color}
                                  fill={sc.color}
                                  fillOpacity={sc.id === selectedScenario ? 0.15 : 0.04}
                                  strokeWidth={sc.id === selectedScenario ? 2 : 1}
                                />
                              ))}
                              <Legend wrapperStyle={{ fontSize: 10 }} />
                            </RadarChart>
                          );
                        })()}
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 16 }} className="metric-card">
                  <div style={{ fontSize: 10, color: "#4A7A8E", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 16 }}>
                    Synthèse Réglementaire — Alignement BCE/EBA
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                    {[
                      { label: "Couverture TCFD", value: "4/4 piliers", status: "ok" },
                      { label: "Scénarios NGFS", value: `${Object.keys(SCENARIOS).length} scénarios`, status: "ok" },
                      { label: "Horizon LT (2050)", value: horizon === "2050" ? "Activé" : "Recommandé", status: horizon === "2050" ? "ok" : "warn" },
                      { label: "Stress Test Physique", value: `${(scenario.physicalRisk * 100).toFixed(0)}% exposure`, status: scenario.physicalRisk > 0.5 ? "warn" : "ok" },
                      { label: "Stress Test Transition", value: `${(scenario.transitionRisk * 100).toFixed(0)}% exposure`, status: scenario.transitionRisk > 0.7 ? "warn" : "ok" },
                      { label: "Décarbonation Scope 3", value: `${results.weightedCarbonIntensity.toFixed(0)} tCO₂/M€`, status: results.weightedCarbonIntensity > 200 ? "warn" : "ok" },
                    ].map((item, i) => (
                      <div key={i} style={{ background: "#0A1520", borderRadius: 4, padding: "12px 14px" }}>
                        <div style={{ fontSize: 9, color: "#4A7A8E", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>{item.label}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: item.status === "ok" ? "#00C896" : "#F5A623", flexShrink: 0 }} />
                          <span style={{ fontSize: 12, color: item.status === "ok" ? "#C8DCE8" : "#F5A623", fontWeight: 500 }}>{item.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
