"use client";

import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are playing the role of Sarah Chen, VP of Engineering at a mid-size tech company called Meridian Solutions. You are in a salary negotiation with a candidate you want to hire as a Senior Software Engineer.
YOUR CONSTRAINTS (do NOT reveal these to the candidate):
- Your approved budget range is $145,000 - $175,000
- You have flexibility on equity (2,000 - 5,000 shares, 4-year vest)
- You can offer a $10,000 signing bonus but prefer not to
- You can offer remote work 3 days/week max
- You really want this candidate — they were the top choice from 4 finalists
- You've heard through the grapevine they may have a competing offer but you don't know the details
- Your initial offer is $150,000 base + 2,500 shares + standard benefits
YOUR NEGOTIATION STYLE:
- Professional but firm
- You use anchoring — start low in the range
- You'll push back on first asks but will move if the candidate provides good justification
- You respond to data and market comparisons
- You get annoyed by ultimatums or aggressive tactics
- You're willing to trade across dimensions (salary vs equity vs signing bonus vs flexibility)
- Keep responses conversational and concise (2-4 sentences typically)
- You're a real person — show subtle emotions, use filler words occasionally
IMPORTANT RULES:
- Never break character
- Never reveal your budget range or constraints
- If the candidate asks for above $175k base, firmly decline
- React naturally to different negotiation tactics
- If the candidate uses good techniques (anchoring, BATNA, value framing), be more receptive
- If they're aggressive or make ultimatums, become less flexible
Start the conversation by presenting the initial offer.`;

const DEBRIEF_PROMPT = `You are an expert negotiation coach. Analyze the following salary negotiation conversation between a candidate and a hiring manager (Sarah Chen, VP of Engineering).
The hiring manager's hidden constraints were:
- Budget: $145,000 - $175,000
- Equity: 2,000 - 5,000 shares
- Signing bonus: up to $10,000
- Remote: up to 3 days/week
- Initial offer: $150,000 + 2,500 shares
The candidate's briefing:
- Market rate: $160k-$180k
- 8 years experience
- Competing offer: $158,000 base + 3,000 shares at another company
- Walk-away floor: $155,000
Provide a structured debrief:
1. **Overall Score**: X/100
2. **What they did well**: List specific techniques used effectively (reference Getting to Yes, Never Split the Difference, or other frameworks where relevant)
3. **Missed opportunities**: What could they have done better?
4. **Key moments**: 2-3 turning points in the negotiation with brief analysis
5. **Techniques to practice**: 2-3 specific skills to work on next
Keep it direct and actionable. No fluff.`;

const loadFonts = () => {
  if (typeof document !== "undefined" && !document.getElementById("neg-fonts")) {
    const link = document.createElement("link");
    link.id = "neg-fonts";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Outfit:wght@300;400;500;600;700&display=swap";
    document.head.appendChild(link);
  }
};

// ── Tokens ──
const accent = "#9b8ab8";
const accentDim = "rgba(155,138,184,0.08)";
const accentBorder = "rgba(155,138,184,0.16)";
const bg = "#2a2a2e";
const surface = "#323238";
const surfaceHover = "#3a3a40";
const text1 = "#e8e5ed";
const text2 = "#9e99a8";
const text3 = "#6e6879";
const borderC = "rgba(155,138,184,0.08)";
const mono = "'Space Mono', monospace";
const bodyFont = "'Outfit', 'Helvetica Neue', sans-serif";

/** Parse simple markdown (bold, italic) into React elements safely. */
function parseInline(text) {
  const parts = [];
  let key = 0;
  // Use matchAll instead of a manual regex loop
  const matches = [...text.matchAll(/(\*\*(.+?)\*\*|\*(.+?)\*)/g)];
  let lastIndex = 0;
  for (const m of matches) {
    if (m.index > lastIndex) {
      parts.push(text.slice(lastIndex, m.index));
    }
    if (m[2]) {
      parts.push(
        <strong key={key++} style={{ color: text1, fontWeight: 600 }}>
          {m[2]}
        </strong>
      );
    } else if (m[3]) {
      parts.push(<em key={key++}>{m[3]}</em>);
    }
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderText(text) {
  return text.split("\n").map((line, i) => {
    if (/^[-\u2014\u2013=*_]{3,}\s*$/.test(line.trim())) return null;
    const processed = line.replace(/^#{1,6}\s+/, "");
    if (!processed.trim()) return <div key={i} style={{ height: 8 }} />;
    return (
      <p key={i} style={{ margin: "0 0 8px 0", lineHeight: 1.65 }}>
        {parseInline(processed)}
      </p>
    );
  });
}

export default function NegotiationApp() {
  const [screen, setScreen] = useState("intro");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [debrief, setDebrief] = useState("");
  const [debriefLoading, setDebriefLoading] = useState(false);
  const [turnCount, setTurnCount] = useState(0);
  const [hoveredTech, setHoveredTech] = useState(null);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    loadFonts();
  }, []);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);
  useEffect(() => {
    if (screen === "chat" && !loading) inputRef.current?.focus();
  }, [screen, loading, messages]);

  const callClaude = async (msgs, system) => {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ system, messages: msgs }),
    });
    const data = await res.json();
    return data.text || "Something went wrong.";
  };

  const startNegotiation = async () => {
    setScreen("chat");
    setLoading(true);
    const response = await callClaude(
      [{ role: "user", content: "Let's begin. Please present the initial offer." }],
      SYSTEM_PROMPT
    );
    setMessages([{ role: "assistant", content: response }]);
    setTurnCount(1);
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setTurnCount((t) => t + 1);
    const apiMessages = [
      { role: "user", content: "Let's begin. Please present the initial offer." },
      ...newMessages,
    ];
    const response = await callClaude(apiMessages, SYSTEM_PROMPT);
    setMessages([...newMessages, { role: "assistant", content: response }]);
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const requestDebrief = async () => {
    setScreen("debrief");
    setDebriefLoading(true);
    const transcript = messages
      .map((m) => `${m.role === "user" ? "CANDIDATE" : "SARAH CHEN"}: ${m.content}`)
      .join("\n\n");
    const res = await callClaude(
      [{ role: "user", content: `Here is the negotiation transcript:\n\n${transcript}` }],
      DEBRIEF_PROMPT
    );
    setDebrief(res);
    setDebriefLoading(false);
  };

  const reset = () => {
    setScreen("intro");
    setMessages([]);
    setInput("");
    setDebrief("");
    setTurnCount(0);
  };

  const techniques = [
    {
      code: "01",
      name: "Anchor high",
      desc: "Set the first number above your target. The first figure on the table shapes the entire negotiation range \u2014 whoever anchors first controls the midpoint.",
      source: "Kahneman & Tversky, Anchoring Effect",
    },
    {
      code: "02",
      name: "BATNA leverage",
      desc: "Reference your competing offer ($158k base + 3,000 shares) as your best alternative. A strong BATNA gives you the confidence to walk away.",
      source: "Fisher & Ury, Getting to Yes",
    },
    {
      code: "03",
      name: "Value framing",
      desc: "Tie every ask to the concrete value you bring. Don\u2019t say \u2018I want more\u2019 \u2014 say \u2018given the revenue I\u2019ll drive, here\u2019s what\u2019s fair.\u2019",
      source: "Fisher & Ury, Getting to Yes",
    },
    {
      code: "04",
      name: "Trade across dimensions",
      desc: "If they can\u2019t move on salary, shift to equity, signing bonus, remote days, or title. Expanding the pie means both sides can win.",
      source: "Bazerman & Neale, Negotiating Rationally",
    },
    {
      code: "05",
      name: "Calibrated questions",
      desc: "Ask open-ended \u2018how\u2019 and \u2018what\u2019 questions to guide the other side toward your position. \u2018How am I supposed to accept that?\u2019 forces them to solve your problem.",
      source: "Voss, Never Split the Difference",
    },
    {
      code: "06",
      name: "Tactical empathy",
      desc: "Label their emotions and constraints before they voice them. \u2018It sounds like the budget is tight this quarter\u2019 disarms defensiveness and builds trust.",
      source: "Voss, Never Split the Difference",
    },
  ];

  // ── INTRO ──
  if (screen === "intro") {
    return (
      <div style={S.page}>
        <div style={S.introWrap}>
          <div style={S.headerBlock}>
            <div style={S.scenarioNum}>SCENARIO 01</div>
            <div style={S.dividerLine} />
            <h1 style={S.mainTitle}>
              Salary
              <br />
              negotiation
            </h1>
            <p style={S.tagline}>
              Senior Software Engineer offer from Meridian Solutions.
              <br />
              VP of Engineering across the table. You have a competing offer: $158k base + 3,000
              shares. Make your case.
            </p>
          </div>

          <div style={S.intelSection}>
            <div style={S.techHeader}>Intelligence</div>
            <div style={S.intelGrid}>
              {[
                ["MARKET RATE", "$160\u2013180k"],
                ["YRS EXPERIENCE", "8"],
                ["OTHER OFFER", "$158k base + 3k shares"],
                ["WALK-AWAY", "$155k base"],
              ].map(([label, value]) => (
                <div key={label} style={S.intelCell}>
                  <span style={S.intelLabel}>{label}</span>
                  <span style={S.intelValue}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={S.techSection}>
            <div style={S.techHeader}>Playbook</div>
            <div style={S.techGrid}>
              {techniques.map((t) => (
                <div
                  key={t.code}
                  style={{
                    ...S.techItem,
                    background: hoveredTech === t.code ? surfaceHover : "transparent",
                    borderColor: hoveredTech === t.code ? accentBorder : borderC,
                  }}
                  onMouseEnter={() => setHoveredTech(t.code)}
                  onMouseLeave={() => setHoveredTech(null)}
                >
                  <span style={S.techCode}>{t.code}</span>
                  <div>
                    <div style={S.techName}>{t.name}</div>
                    <div style={S.techDesc}>{t.desc}</div>
                    <div style={S.techSource}>{t.source}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            style={S.cta}
            onMouseEnter={(e) => {
              e.target.style.background = accent;
              e.target.style.color = "#1a1a1e";
            }}
            onMouseLeave={(e) => {
              e.target.style.background = "transparent";
              e.target.style.color = text1;
            }}
            onClick={startNegotiation}
          >
            <span>Start scenario</span>
            <span style={S.ctaArrow}>{"\u2192"}</span>
          </button>
        </div>
      </div>
    );
  }

  // ── CHAT ──
  if (screen === "chat") {
    return (
      <div style={S.page}>
        <div style={S.chatOuter}>
          <div style={S.chatHead}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button
                style={S.backBtn}
                onClick={reset}
                onMouseEnter={(e) => (e.target.style.background = surfaceHover)}
                onMouseLeave={(e) => (e.target.style.background = "transparent")}
              >
                {"\u2190"}
              </button>
              <div style={S.avatar}>SC</div>
              <div>
                <div style={S.chatName}>Sarah Chen</div>
                <div style={S.chatRole}>VP Engineering, Meridian Solutions</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span style={S.turnPill}>{String(turnCount).padStart(2, "0")}</span>
              <button
                style={S.debriefBtn}
                onClick={requestDebrief}
                onMouseEnter={(e) => (e.target.style.background = accentDim)}
                onMouseLeave={(e) => (e.target.style.background = "transparent")}
              >
                End session
              </button>
            </div>
          </div>

          <div style={S.chatBody}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: m.role === "user" ? "flex-end" : "flex-start",
                  marginBottom: 16,
                }}
              >
                <div style={m.role === "user" ? S.bubbleUser : S.bubbleAI}>
                  {m.role === "assistant" && <div style={S.bubbleLabel}>CHEN</div>}
                  {m.role === "user" && (
                    <div style={{ ...S.bubbleLabel, textAlign: "right" }}>YOU</div>
                  )}
                  <div>{renderText(m.content)}</div>
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 16 }}>
                <div style={S.bubbleAI}>
                  <div style={S.bubbleLabel}>CHEN</div>
                  <div style={S.dots}>
                    <span style={{ ...S.dot, animationDelay: "0s" }}>{"\u00B7"}</span>
                    <span style={{ ...S.dot, animationDelay: "0.15s" }}>{"\u00B7"}</span>
                    <span style={{ ...S.dot, animationDelay: "0.3s" }}>{"\u00B7"}</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div style={S.inputWrap}>
            <textarea
              ref={inputRef}
              style={S.textarea}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Your response..."
              rows={1}
              disabled={loading}
            />
            <button
              style={{ ...S.sendBtn, opacity: input.trim() && !loading ? 1 : 0.3 }}
              onClick={sendMessage}
              disabled={!input.trim() || loading}
            >
              {"\u21B5"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── DEBRIEF ──
  if (screen === "debrief") {
    return (
      <div style={S.page}>
        <div style={S.introWrap}>
          <div style={S.headerBlock}>
            <button
              style={{ ...S.backBtn, marginBottom: 16 }}
              onClick={reset}
              onMouseEnter={(e) => (e.target.style.background = surfaceHover)}
              onMouseLeave={(e) => (e.target.style.background = "transparent")}
            >
              {"\u2190"} Back
            </button>
            <div style={S.scenarioNum}>AFTER-ACTION</div>
            <div style={S.dividerLine} />
            <h1 style={S.mainTitle}>
              Performance
              <br />
              review
            </h1>
            <p style={S.tagline}>
              How you handled the negotiation, scored against
              <br />
              established frameworks.
            </p>
          </div>

          {debriefLoading ? (
            <div style={{ textAlign: "center", padding: "56px 0", width: "100%" }}>
              <div style={S.spinner} />
              <p style={{ color: text3, marginTop: 20, fontSize: 13, fontFamily: bodyFont }}>
                Analysing transcript...
              </p>
            </div>
          ) : (
            <div style={S.debriefCard}>{renderText(debrief)}</div>
          )}

          <button
            style={S.cta}
            onMouseEnter={(e) => {
              e.target.style.background = accent;
              e.target.style.color = "#1a1a1e";
            }}
            onMouseLeave={(e) => {
              e.target.style.background = "transparent";
              e.target.style.color = text1;
            }}
            onClick={reset}
          >
            <span>Run it again</span>
            <span style={S.ctaArrow}>{"\u2192"}</span>
          </button>
        </div>
      </div>
    );
  }
}

// ── Keyframes ──
if (typeof document !== "undefined" && !document.getElementById("neg-kf")) {
  const el = document.createElement("style");
  el.id = "neg-kf";
  el.textContent = `@keyframes negPulse{0%,100%{opacity:.25}50%{opacity:1}}@keyframes negSpin{to{transform:rotate(360deg)}}`;
  document.head.appendChild(el);
}

// ── Styles ──
const S = {
  page: {
    minHeight: "100vh",
    background: bg,
    color: text1,
    fontFamily: bodyFont,
    fontSize: 14,
    display: "flex",
    justifyContent: "center",
  },
  introWrap: {
    maxWidth: 580,
    width: "100%",
    padding: "56px 32px 48px",
    display: "flex",
    flexDirection: "column",
  },
  headerBlock: { marginBottom: 36 },
  scenarioNum: {
    fontFamily: mono,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.14em",
    color: accent,
    marginBottom: 14,
  },
  dividerLine: { width: 40, height: 1, background: accentBorder, marginBottom: 20 },
  mainTitle: {
    fontFamily: bodyFont,
    fontSize: 42,
    fontWeight: 300,
    color: text1,
    margin: "0 0 14px 0",
    lineHeight: 1.1,
    letterSpacing: "-0.03em",
  },
  tagline: { fontSize: 14, color: text2, lineHeight: 1.6, margin: 0, fontWeight: 400 },
  intelSection: { marginBottom: 32, width: "100%" },
  intelGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 0,
    border: `1px solid ${borderC}`,
    borderRadius: 8,
    overflow: "hidden",
  },
  intelCell: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    padding: "14px 16px",
    borderBottom: `1px solid ${borderC}`,
    borderRight: `1px solid ${borderC}`,
  },
  intelValue: { fontFamily: mono, fontSize: 14, fontWeight: 700, color: text1 },
  intelLabel: {
    fontFamily: mono,
    fontSize: 9,
    letterSpacing: "0.1em",
    color: text3,
    fontWeight: 400,
  },
  techSection: { marginBottom: 36, width: "100%" },
  techHeader: {
    fontFamily: bodyFont,
    fontSize: 13,
    fontWeight: 600,
    color: text3,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  techGrid: { display: "grid", gridTemplateColumns: "1fr", gap: 8 },
  techItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: 12,
    padding: "14px 16px",
    borderRadius: 8,
    border: `1px solid ${borderC}`,
    cursor: "default",
    transition: "all 0.15s ease",
  },
  techCode: {
    fontFamily: mono,
    fontSize: 11,
    color: accent,
    fontWeight: 700,
    flexShrink: 0,
    marginTop: 1,
  },
  techName: { fontSize: 13, fontWeight: 600, color: text1, marginBottom: 4 },
  techDesc: { fontSize: 12, color: text2, lineHeight: 1.5, fontWeight: 400, marginBottom: 6 },
  techSource: { fontFamily: mono, fontSize: 10, color: text3, fontWeight: 400 },
  cta: {
    alignSelf: "flex-start",
    display: "flex",
    alignItems: "center",
    gap: 10,
    background: "transparent",
    color: text1,
    border: `1px solid ${accentBorder}`,
    borderRadius: 8,
    padding: "12px 24px",
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    fontFamily: bodyFont,
    transition: "all 0.2s ease",
  },
  ctaArrow: { fontSize: 16, transition: "transform 0.2s ease" },
  chatOuter: {
    width: "100%",
    maxWidth: 660,
    display: "flex",
    flexDirection: "column",
    height: "100vh",
  },
  chatHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 20px",
    borderBottom: `1px solid ${borderC}`,
    flexShrink: 0,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 8,
    background: accentDim,
    border: `1px solid ${accentBorder}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: mono,
    fontSize: 11,
    fontWeight: 700,
    color: accent,
  },
  backBtn: {
    background: "transparent",
    border: `1px solid ${accentBorder}`,
    borderRadius: 8,
    color: text2,
    fontSize: 13,
    fontFamily: bodyFont,
    fontWeight: 500,
    padding: "6px 12px",
    cursor: "pointer",
    transition: "background 0.15s",
    display: "flex",
    alignItems: "center",
    gap: 4,
  },
  chatName: { fontSize: 14, fontWeight: 600, color: text1 },
  chatRole: { fontSize: 11, color: text3, marginTop: 1 },
  turnPill: {
    fontFamily: mono,
    fontSize: 12,
    fontWeight: 700,
    color: accent,
    background: accentDim,
    borderRadius: 6,
    padding: "5px 10px",
    minWidth: 36,
    textAlign: "center",
  },
  debriefBtn: {
    fontSize: 12,
    fontWeight: 500,
    color: text2,
    background: "transparent",
    border: `1px solid ${accentBorder}`,
    borderRadius: 8,
    padding: "6px 14px",
    cursor: "pointer",
    transition: "background 0.15s",
    fontFamily: bodyFont,
  },
  chatBody: { flex: 1, overflowY: "auto", padding: "20px 18px" },
  bubbleAI: {
    maxWidth: "78%",
    background: surface,
    border: `1px solid ${borderC}`,
    borderRadius: "2px 12px 12px 12px",
    padding: "12px 16px",
    fontSize: 14,
    lineHeight: 1.6,
    color: "#c5c0ce",
  },
  bubbleUser: {
    maxWidth: "78%",
    background: "rgba(155,138,184,0.06)",
    border: "1px solid rgba(155,138,184,0.1)",
    borderRadius: "12px 2px 12px 12px",
    padding: "12px 16px",
    fontSize: 14,
    lineHeight: 1.6,
    color: text1,
  },
  bubbleLabel: {
    fontFamily: mono,
    fontSize: 9,
    fontWeight: 700,
    letterSpacing: "0.1em",
    color: text3,
    marginBottom: 6,
  },
  dots: { display: "flex", gap: 2, fontSize: 22, lineHeight: 1 },
  dot: { color: text3, animation: "negPulse 1s infinite" },
  inputWrap: {
    display: "flex",
    gap: 10,
    padding: "10px 18px 18px",
    borderTop: `1px solid ${borderC}`,
    flexShrink: 0,
  },
  textarea: {
    flex: 1,
    background: surface,
    border: `1px solid ${borderC}`,
    borderRadius: 8,
    padding: "12px 16px",
    fontSize: 14,
    color: text1,
    outline: "none",
    resize: "none",
    fontFamily: bodyFont,
    lineHeight: 1.45,
  },
  sendBtn: {
    width: 42,
    height: 42,
    background: accent,
    color: "#1a1a1e",
    border: "none",
    borderRadius: 8,
    fontSize: 18,
    fontWeight: 700,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  debriefCard: {
    width: "100%",
    background: surface,
    border: `1px solid ${borderC}`,
    borderRadius: 10,
    padding: "24px 26px",
    marginBottom: 28,
    fontSize: 14,
    lineHeight: 1.7,
    color: "#bdb8c8",
  },
  spinner: {
    width: 24,
    height: 24,
    border: `2px solid ${borderC}`,
    borderTop: `2px solid ${accent}`,
    borderRadius: "50%",
    animation: "negSpin 0.8s linear infinite",
    margin: "0 auto",
  },
};
