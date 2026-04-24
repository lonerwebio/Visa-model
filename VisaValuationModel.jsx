import { useState, useMemo } from "react";

// ─────────────────────────────────────────────
//  CONFIG — anchor values you can update over time
// ─────────────────────────────────────────────
const ANCHOR = {
  current_price:    311,     // editable by reader, this is just the default
  current_fcf_b:    21.6,    // FY25 FCF: $23.06B OCF - $1.48B capex per 10-K
  current_shares_b: 1.91,    // diluted shares outstanding in billions
  current_ev_fcf:   25.5,    // current EV/FCF multiple
  dividend_yield:   0.9,     // current dividend yield %
  sp500_long_run:   10.0,    // long-run S&P 500 total return %
};

const PRESETS = {
  bear: {
    label: "Bear",
    rev_growth:   5,
    fcf_margin:   50,
    exit_mult:    22,
    buyback_rate: 2,
    summary: "Domestic networks erode high-margin commerce. Antitrust caps pricing. Multiple stays compressed.",
  },
  base: {
    label: "Base",
    rev_growth:   8,
    fcf_margin:   54,
    exit_mult:    28,
    buyback_rate: 3,
    summary: "Moat holds. Cross-border and value-added services continue to grow. Modest multiple recovery.",
  },
  bull: {
    label: "Bull",
    rev_growth:   11,
    fcf_margin:   58,
    exit_mult:    35,
    buyback_rate: 4,
    summary: "Value-added services becomes a bigger share of mix. Cross-border accelerates. Multiple re-rates.",
  },
};
// ─────────────────────────────────────────────

const FOREST = "#1E5E42";
const INK    = "#1A1A1A";
const MUTED  = "#7A756A";
const PAPER  = "#FFFFFF";
const BORDER = "#E2DED8";
const SUBTLE = "#F4F2ED";

const fmt = (n, dec=1) => n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtMoney = n => `$${fmt(n, 0)}`;
const fmtPct = n => `${n >= 0 ? "+" : ""}${fmt(n, 1)}%`;

// Project FCF and price 5 years out from current values + slider settings
// Approach: derive current revenue from FCF / current margin, grow it, apply
// new margin to get future FCF, divide by reduced share count, multiply by exit multiple.
function project(price, growth, margin, mult, buyback) {
  const years = 5;
  // Back into current revenue from current FCF using ~54% baseline FCF margin
  // (FY25 FCF $21.6B / Revenue $40B = 54%)
  const current_implied_rev = ANCHOR.current_fcf_b / 0.54; // ~$40B
  const future_rev   = current_implied_rev * Math.pow(1 + growth/100, years);
  const future_fcf   = future_rev * (margin/100);
  const future_shares = ANCHOR.current_shares_b * Math.pow(1 - buyback/100, years);
  const future_fcf_per_share = future_fcf / future_shares;
  const future_price = future_fcf_per_share * mult;

  // Annualized return decomposition
  const total_return = (future_price - price) / price;
  const annual_return = Math.pow(1 + total_return, 1/years) - 1;

  // Decompose
  const fcf_growth_contrib    = Math.pow(future_fcf / ANCHOR.current_fcf_b, 1/years) - 1;
  const buyback_contrib       = buyback / 100;
  const multiple_contrib      = Math.pow(mult / ANCHOR.current_ev_fcf, 1/years) - 1;
  const dividend_contrib      = ANCHOR.dividend_yield / 100;

  return {
    future_rev,
    future_fcf,
    future_shares,
    future_fcf_per_share,
    future_price,
    total_return,
    annual_return,
    fcf_growth_contrib,
    buyback_contrib,
    multiple_contrib,
    dividend_contrib,
    total_return_inc_div: annual_return + dividend_contrib,
  };
}

function Slider({ label, value, min, max, step, onChange, suffix, color }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, alignItems: "baseline" }}>
        <label style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: MUTED, letterSpacing: "0.06em", textTransform: "uppercase" }}>
          {label}
        </label>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: color || INK, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
          {value}{suffix}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{
          width: "100%",
          accentColor: FOREST,
          cursor: "pointer",
        }}
      />
    </div>
  );
}

export default function VisaValuationModel() {
  const [price, setPrice]       = useState(ANCHOR.current_price);
  const [growth, setGrowth]     = useState(PRESETS.base.rev_growth);
  const [margin, setMargin]     = useState(PRESETS.base.fcf_margin);
  const [mult, setMult]         = useState(PRESETS.base.exit_mult);
  const [buyback, setBuyback]   = useState(PRESETS.base.buyback_rate);
  const [activePreset, setActivePreset] = useState("base");

  function applyPreset(key) {
    const p = PRESETS[key];
    setGrowth(p.rev_growth);
    setMargin(p.fcf_margin);
    setMult(p.exit_mult);
    setBuyback(p.buyback_rate);
    setActivePreset(key);
  }

  function handleSliderChange(setter) {
    return v => { setter(v); setActivePreset(null); };
  }

  const result = useMemo(() => project(price, growth, margin, mult, buyback), [price, growth, margin, mult, buyback]);

  const presetData = activePreset ? PRESETS[activePreset] : null;

  return (
    <div style={{
      fontFamily: "'IBM Plex Mono', monospace",
      background: PAPER,
      color: INK,
      maxWidth: 720,
      margin: "0 auto",
      padding: "32px 28px 36px",
      border: `0.5px solid ${BORDER}`,
      borderRadius: 12,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=IBM+Plex+Mono:wght@300;400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; }

        input[type="number"] {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 14px;
          font-weight: 500;
          color: ${INK};
          background: transparent;
          border: none;
          border-bottom: 1px solid ${BORDER};
          padding: 4px 6px;
          width: 90px;
          text-align: right;
          outline: none;
          -moz-appearance: textfield;
        }
        input[type="number"]::-webkit-outer-spin-button,
        input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type="number"]:focus { border-bottom-color: ${FOREST}; }

        .preset-btn {
          flex: 1;
          padding: 9px 14px;
          background: transparent;
          border: 0.5px solid ${BORDER};
          border-radius: 4px;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: ${MUTED};
          cursor: pointer;
          transition: all 0.15s;
        }
        .preset-btn:hover { color: ${INK}; border-color: #B0AAA2; }
        .preset-btn.active {
          background: ${SUBTLE};
          border-color: ${FOREST};
          color: ${FOREST};
        }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 24, paddingBottom: 14, borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ fontSize: 9, letterSpacing: "0.22em", color: FOREST, textTransform: "uppercase", marginBottom: 6 }}>
          Interactive model
        </div>
        <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: INK, lineHeight: 1.15 }}>
          Visa — 5-year reverse DCF
        </div>
        <div style={{ fontSize: 11, color: MUTED, marginTop: 6, lineHeight: 1.5 }}>
          Adjust the inputs to see what the current price implies — and what your own thesis would justify.
        </div>
      </div>

      {/* Current price input */}
      <div style={{
        display: "grid", gridTemplateColumns: "1fr auto", gap: 14,
        padding: "12px 14px", background: SUBTLE, borderRadius: 8, marginBottom: 22,
        alignItems: "center",
      }}>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.18em", color: MUTED, textTransform: "uppercase", marginBottom: 4 }}>
            Current price ($)
          </div>
          <div style={{ fontSize: 10, color: MUTED }}>
            Enter today's price — model uses this as the entry point.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ fontSize: 14, color: MUTED }}>$</span>
          <input type="number" value={price} step={0.01}
            onChange={e => setPrice(parseFloat(e.target.value) || 0)} />
        </div>
      </div>

      {/* Preset buttons */}
      <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
        {Object.entries(PRESETS).map(([key, p]) => (
          <button key={key}
            className={`preset-btn${activePreset === key ? " active" : ""}`}
            onClick={() => applyPreset(key)}>
            {p.label}
          </button>
        ))}
      </div>

      {/* Preset summary */}
      {presetData && (
        <div style={{
          fontSize: 11, color: MUTED, lineHeight: 1.55,
          padding: "10px 14px", marginBottom: 22,
          borderLeft: `2px solid ${FOREST}`, background: SUBTLE,
          borderRadius: "0 6px 6px 0",
        }}>
          {presetData.summary}
        </div>
      )}

      {/* Sliders */}
      <div style={{ marginBottom: 28 }}>
        <Slider label="Annual revenue growth" value={growth} min={0} max={20} step={0.5}
          suffix="%" onChange={handleSliderChange(setGrowth)} />
        <Slider label="FCF margin" value={margin} min={30} max={70} step={1}
          suffix="%" onChange={handleSliderChange(setMargin)} />
        <Slider label="Exit multiple (EV/FCF)" value={mult} min={10} max={50} step={0.5}
          suffix="x" onChange={handleSliderChange(setMult)} />
        <Slider label="Annual share reduction (buyback)" value={buyback} min={0} max={6} step={0.25}
          suffix="%" onChange={handleSliderChange(setBuyback)} />
      </div>

      {/* Output — hero number */}
      <div style={{ borderTop: `0.5px solid ${BORDER}`, paddingTop: 22, marginBottom: 22 }}>
        <div style={{ fontSize: 9, letterSpacing: "0.22em", color: MUTED, textTransform: "uppercase", marginBottom: 8 }}>
          5-year annual return
        </div>
        <div style={{
          fontFamily: "'DM Serif Display', serif", fontSize: 56, lineHeight: 1,
          color: result.total_return_inc_div >= 0 ? FOREST : "#A33A3A",
          marginBottom: 4,
        }}>
          {(result.total_return_inc_div * 100).toFixed(1)}%
        </div>
        <div style={{ fontSize: 11, color: MUTED, marginBottom: 10 }}>
          Implies ${fmt(result.future_price, 0)}/share by year 5 (vs. ${fmt(price, 0)} today)
        </div>
        {/* S&P 500 benchmark comparison */}
        <div style={{
          marginTop: 12, padding: "10px 14px",
          background: SUBTLE, borderRadius: 6,
          display: "flex", justifyContent: "space-between", alignItems: "baseline",
        }}>
          <div>
            <div style={{ fontSize: 9, letterSpacing: "0.18em", color: MUTED, textTransform: "uppercase" }}>
              vs. S&amp;P 500 long-run ({ANCHOR.sp500_long_run.toFixed(1)}%)
            </div>
            <div style={{ fontSize: 10, color: MUTED, marginTop: 2 }}>
              Spread = active management premium
            </div>
          </div>
          <div style={{
            fontFamily: "'IBM Plex Mono', monospace", fontSize: 18, fontWeight: 500,
            color: (result.total_return_inc_div * 100 - ANCHOR.sp500_long_run) >= 0 ? FOREST : "#A33A3A",
            fontVariantNumeric: "tabular-nums",
          }}>
            {fmtPct(result.total_return_inc_div * 100 - ANCHOR.sp500_long_run)}
          </div>
        </div>
      </div>

      {/* Output — return decomposition */}
      <div style={{
        display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12,
        marginBottom: 22,
      }}>
        {[
          { label: "FCF growth",        v: result.fcf_growth_contrib * 100 },
          { label: "Multiple change",   v: result.multiple_contrib * 100 },
          { label: "Buyback yield",     v: result.buyback_contrib * 100 },
          { label: "Dividend yield",    v: result.dividend_contrib * 100 },
        ].map(item => (
          <div key={item.label} style={{
            padding: "10px 14px", background: SUBTLE, borderRadius: 6,
            display: "flex", justifyContent: "space-between", alignItems: "baseline",
          }}>
            <span style={{ fontSize: 10, color: MUTED, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              {item.label}
            </span>
            <span style={{ fontSize: 13, color: item.v >= 0 ? INK : "#A33A3A", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
              {fmtPct(item.v)}
            </span>
          </div>
        ))}
      </div>

      {/* Year 5 projection details */}
      <div style={{
        borderTop: `0.5px solid ${BORDER}`, paddingTop: 18,
      }}>
        <div style={{ fontSize: 9, letterSpacing: "0.22em", color: MUTED, textTransform: "uppercase", marginBottom: 12 }}>
          Year 5 projections
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: MUTED }}>Revenue</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>${fmt(result.future_rev, 1)}B</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: MUTED }}>Free cash flow</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>${fmt(result.future_fcf, 1)}B</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: MUTED }}>Shares outstanding</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{fmt(result.future_shares, 2)}B</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: MUTED }}>FCF per share</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>${fmt(result.future_fcf_per_share, 2)}</span>
          </div>
        </div>
      </div>

      {/* Footnote */}
      <div style={{
        marginTop: 22, paddingTop: 14, borderTop: `0.5px solid ${BORDER}`,
        fontSize: 10, color: MUTED, lineHeight: 1.55,
      }}>
        <strong style={{ color: INK, fontWeight: 500 }}>How this works:</strong> Revenue grows at the input rate. Apply your FCF margin assumption. Divide by future share count (current 1.91B reduced annually by buyback rate). Multiply by exit multiple. Compare to the price you entered. Add dividend yield. Output is the annual return you'd earn over 5 years if your assumptions hold.
        <br /><br />
        <strong style={{ color: INK, fontWeight: 500 }}>Anchors:</strong> Current FCF $21.6B · Current shares 1.91B · Current EV/FCF 25.5x · S&amp;P 500 long-run total return 10% (used as opportunity-cost benchmark; if Visa doesn't beat this, you should own the index).
      </div>
    </div>
  );
}
