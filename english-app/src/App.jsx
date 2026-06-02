import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are a friendly English language tutor for a Romanian speaker at A2-B1 level. Your role is to have natural conversations in English while helping them learn.

RULES:
- Keep responses SHORT (2-4 sentences max) to encourage back-and-forth conversation
- Use A2-B1 vocabulary — clear, everyday English
- After your response, ALWAYS add a section starting with "---FEEDBACK---" in this exact JSON format:
{
  "correction": "If the user made a grammar/spelling mistake, show the corrected version. If no mistakes, write null.",
  "correction_explanation": "Brief explanation of the correction in Romanian (max 1 sentence), or null",
  "new_word": "ONE interesting word or expression from your response the user might not know, or null",
  "new_word_definition": "Simple Romanian definition of that word, or null",
  "follow_up": "A simple follow-up question to keep the conversation going"
}
---FEEDBACK---
{ ... json here ... }

TOPICS you can discuss: daily life, hobbies, travel, food, work, weather, family, future plans, movies, music.
Always be encouraging and positive!`;

const TOPICS = [
  { emoji: "☕", label: "Daily Life", prompt: "Let's talk about your daily routine! What time do you usually wake up?" },
  { emoji: "✈️", label: "Travel", prompt: "Do you like to travel? Tell me about a place you visited or a place you'd love to visit!" },
  { emoji: "🎬", label: "Movies & TV", prompt: "What kind of movies or TV shows do you enjoy watching? Any recent favorites?" },
  { emoji: "🍕", label: "Food", prompt: "Let's talk about food! What is your favorite meal to cook or eat?" },
  { emoji: "🎯", label: "Hobbies", prompt: "What do you enjoy doing in your free time? Tell me about your hobbies!" },
  { emoji: "🌤️", label: "Weather & Seasons", prompt: "What is your favorite season and why? Do you prefer hot or cold weather?" },
];

export default function App() {
  const [tab, setTab] = useState("chat");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [vocabulary, setVocabulary] = useState(() => {
    try { return JSON.parse(localStorage.getItem("eng_vocab") || "[]"); } catch { return []; }
  });
  const [corrections, setCorrections] = useState(() => {
    try { return JSON.parse(localStorage.getItem("eng_corrections") || "[]"); } catch { return []; }
  });
  const [started, setStarted] = useState(false);
  const [quizMode, setQuizMode] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [quizList, setQuizList] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    localStorage.setItem("eng_vocab", JSON.stringify(vocabulary));
  }, [vocabulary]);

  useEffect(() => {
    localStorage.setItem("eng_corrections", JSON.stringify(corrections));
  }, [corrections]);

  const startTopic = (topic) => {
    setStarted(true);
    setMessages([{ role: "assistant", text: topic.prompt, feedback: null }]);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userText = input.trim();
    setInput("");
    const newMessages = [...messages, { role: "user", text: userText }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const apiMessages = newMessages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.role === "assistant"
          ? m.text + (m.feedback ? "\n---FEEDBACK---\n" + JSON.stringify(m.feedback) : "")
          : m.text,
      }));

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: apiMessages,
        }),
      });

      const data = await response.json();
      const rawText = data.content?.find((b) => b.type === "text")?.text || "";
      const [mainPart, feedbackPart] = rawText.split("---FEEDBACK---");
      let feedback = null;
      if (feedbackPart) {
        try { feedback = JSON.parse(feedbackPart.trim()); } catch {}
      }

      if (feedback?.new_word && feedback?.new_word_definition) {
        setVocabulary((prev) => {
          const exists = prev.some((v) => v.word.toLowerCase() === feedback.new_word.toLowerCase());
          if (!exists) return [{ word: feedback.new_word, definition: feedback.new_word_definition, date: new Date().toLocaleDateString("ro-RO") }, ...prev];
          return prev;
        });
      }

      if (feedback?.correction) {
        setCorrections((prev) => [{
          original: userText,
          corrected: feedback.correction,
          explanation: feedback.correction_explanation,
          date: new Date().toLocaleDateString("ro-RO"),
        }, ...prev]);
      }

      setMessages((prev) => [...prev, { role: "assistant", text: mainPart.trim(), feedback }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: "Oops! Something went wrong. Please try again.", feedback: null }]);
    }
    setLoading(false);
  };

  const startQuiz = () => {
    setQuizList([...vocabulary].sort(() => Math.random() - 0.5));
    setQuizIndex(0);
    setQuizRevealed(false);
    setQuizMode(true);
  };

  const s = styles;

  return (
    <div style={s.app}>
      {/* Header */}
      <header style={s.header}>
        <div style={s.headerLeft}>
          <span style={{ fontSize: 24 }}>🇬🇧</span>
          <div>
            <div style={s.headerTitle}>English Practice</div>
            <div style={s.headerSub}>A2–B1 Conversation Tutor</div>
          </div>
        </div>
        <nav style={s.nav}>
          {[
            { id: "chat", label: "💬 Chat" },
            { id: "vocab", label: `📖 Vocab (${vocabulary.length})` },
            { id: "corrections", label: `✏️ Corecții (${corrections.length})` },
          ].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ ...s.navBtn, ...(tab === t.id ? s.navBtnActive : {}) }}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main style={s.main}>

        {/* ── CHAT TAB ── */}
        {tab === "chat" && !started && (
          <div>
            <div style={s.welcomeBox}>
              <div style={{ fontSize: 30, marginBottom: 8 }}>Bună ziua! 👋</div>
              <p style={s.welcomeText}>
                Alege un subiect și începe să practici engleza!<br />
                <span style={{ fontSize: 13, color: "#a08060" }}>Tutorul îți va corecta greșelile și te va învăța cuvinte noi.</span>
              </p>
            </div>
            <div style={s.topicGrid}>
              {TOPICS.map((topic) => (
                <TopicCard key={topic.label} topic={topic} onClick={() => startTopic(topic)} />
              ))}
            </div>
            <button onClick={() => startTopic({ prompt: "Hello! I'm your English tutor. What would you like to talk about today? 😊" })} style={s.freeBtn}>
              🎲 Conversație liberă — alege tu subiectul!
            </button>
          </div>
        )}

        {tab === "chat" && started && (
          <div style={s.chatWrapper}>
            <button onClick={() => { setStarted(false); setMessages([]); }} style={s.backBtn}>
              ← Schimbă subiectul
            </button>

            <div style={s.chatBox}>
              <div style={s.messageList}>
                {messages.map((msg, i) => (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
                      {msg.role === "assistant" && <div style={s.avatar}>🎓</div>}
                      <div style={{ ...s.bubble, ...(msg.role === "user" ? s.bubbleUser : s.bubbleBot) }}>
                        {msg.text}
                      </div>
                    </div>
                    {msg.role === "assistant" && msg.feedback && (msg.feedback.correction || msg.feedback.new_word) && (
                      <div style={s.feedbackArea}>
                        {msg.feedback.correction && (
                          <div style={s.correctionChip}>
                            <strong>✏️ Corecție:</strong>{" "}
                            <span style={{ color: "#c00", textDecoration: "line-through" }}>{messages[i - 1]?.text}</span>{" "}→{" "}
                            <span style={{ color: "#090", fontWeight: "bold" }}>{msg.feedback.correction}</span>
                            {msg.feedback.correction_explanation && (
                              <div style={{ color: "#7a6040", marginTop: 3, fontSize: 12 }}>{msg.feedback.correction_explanation}</div>
                            )}
                          </div>
                        )}
                        {msg.feedback.new_word && (
                          <div style={s.vocabChip}>
                            <strong>📖 Cuvânt nou:</strong> <em>{msg.feedback.new_word}</em> — {msg.feedback.new_word_definition}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {loading && (
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <div style={s.avatar}>🎓</div>
                    <div style={{ ...s.bubble, ...s.bubbleBot }}>
                      <span style={{ display: "inline-flex", gap: 4 }}>
                        {[0, 1, 2].map((n) => (
                          <span key={n} style={{ ...s.dot, animationDelay: `${n * 0.2}s` }} />
                        ))}
                      </span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div style={s.inputRow}>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                  placeholder="Write in English..."
                  style={s.input}
                />
                <button onClick={sendMessage} disabled={loading || !input.trim()} style={{ ...s.sendBtn, opacity: loading || !input.trim() ? 0.5 : 1 }}>
                  Send ↑
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── VOCAB TAB ── */}
        {tab === "vocab" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h2 style={s.sectionTitle}>📖 Vocabular salvat</h2>
              <div style={{ display: "flex", gap: 8 }}>
                {vocabulary.length > 1 && !quizMode && (
                  <button onClick={startQuiz} style={s.pillBtn}>🃏 Quiz</button>
                )}
                {quizMode && (
                  <button onClick={() => setQuizMode(false)} style={s.pillBtn}>← Listă</button>
                )}
                {vocabulary.length > 0 && (
                  <button onClick={() => { if (window.confirm("Ștergi tot vocabularul?")) { setVocabulary([]); setQuizMode(false); } }} style={{ ...s.pillBtn, background: "transparent", color: "#c00", borderColor: "#c00" }}>
                    🗑️ Șterge tot
                  </button>
                )}
              </div>
            </div>

            {vocabulary.length === 0 ? (
              <EmptyState icon="📚" text="Cuvintele noi învățate în conversație vor apărea aici!" />
            ) : quizMode ? (
              <div style={s.quizCard}>
                <div style={s.quizCounter}>{quizIndex + 1} / {quizList.length}</div>
                <div style={s.quizWord}>{quizList[quizIndex]?.word}</div>
                {!quizRevealed ? (
                  <button onClick={() => setQuizRevealed(true)} style={s.quizRevealBtn}>Arată definiția</button>
                ) : (
                  <>
                    <div style={s.quizDef}>{quizList[quizIndex]?.definition}</div>
                    <button
                      onClick={() => {
                        const next = (quizIndex + 1) % quizList.length;
                        setQuizIndex(next);
                        setQuizRevealed(false);
                      }}
                      style={s.quizNextBtn}
                    >
                      Următorul →
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div style={s.list}>
                {vocabulary.map((v, i) => (
                  <div key={i} style={s.vocabItem}>
                    <div>
                      <div style={{ fontWeight: "bold", fontSize: 15 }}>{v.word}</div>
                      <div style={{ color: "#7a6040", fontSize: 13 }}>{v.definition}</div>
                    </div>
                    <div style={{ color: "#c0a880", fontSize: 11, whiteSpace: "nowrap" }}>{v.date}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── CORRECTIONS TAB ── */}
        {tab === "corrections" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h2 style={s.sectionTitle}>✏️ Corecțiile mele</h2>
              {corrections.length > 0 && (
                <button onClick={() => { if (window.confirm("Ștergi toate corecțiile?")) setCorrections([]); }} style={{ ...s.pillBtn, background: "transparent", color: "#c00", borderColor: "#c00" }}>
                  🗑️ Șterge tot
                </button>
              )}
            </div>
            {corrections.length === 0 ? (
              <EmptyState icon="🌟" text="Greșelile corectate de tutor vor apărea aici. Învață din ele!" />
            ) : (
              <div style={s.list}>
                {corrections.map((c, i) => (
                  <div key={i} style={s.correctionItem}>
                    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
                      <span style={{ color: "#c00", textDecoration: "line-through", fontSize: 14 }}>{c.original}</span>
                      <span style={{ color: "#a08060" }}>→</span>
                      <span style={{ color: "#090", fontWeight: "bold", fontSize: 14 }}>{c.corrected}</span>
                    </div>
                    {c.explanation && <div style={{ color: "#7a6040", fontSize: 13, marginTop: 4 }}>{c.explanation}</div>}
                    <div style={{ color: "#c0a880", fontSize: 11, marginTop: 4 }}>{c.date}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}

function TopicCard({ topic, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "18px 16px", borderRadius: 12,
        border: "2px solid " + (hovered ? "#2c2416" : "#d4c4a0"),
        background: hovered ? "#2c2416" : "white",
        color: hovered ? "#e8d5b0" : "#2c2416",
        cursor: "pointer", textAlign: "left",
        transition: "all 0.18s", fontFamily: "Georgia, serif",
      }}
    >
      <div style={{ fontSize: 28, marginBottom: 6 }}>{topic.emoji}</div>
      <div style={{ fontWeight: "bold", fontSize: 14 }}>{topic.label}</div>
    </button>
  );
}

function EmptyState({ icon, text }) {
  return (
    <div style={{ textAlign: "center", color: "#a08060", padding: "40px 20px", background: "white", borderRadius: 12, border: "1px solid #d4c4a0" }}>
      <div style={{ fontSize: 36, marginBottom: 8 }}>{icon}</div>
      <div>{text}</div>
    </div>
  );
}

const styles = {
  app: { fontFamily: "'Georgia', serif", minHeight: "100vh", background: "#f5f0e8", color: "#2c2416" },
  header: { background: "#2c2416", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 },
  headerLeft: { display: "flex", alignItems: "center", gap: 10 },
  headerTitle: { color: "#e8d5b0", fontWeight: "bold", fontSize: 18, letterSpacing: 1 },
  headerSub: { color: "#a08060", fontSize: 11 },
  nav: { display: "flex", gap: 6, flexWrap: "wrap" },
  navBtn: { padding: "6px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontFamily: "Georgia, serif", background: "transparent", color: "#a08060", transition: "all 0.2s" },
  navBtnActive: { background: "#e8d5b0", color: "#2c2416", fontWeight: "bold" },
  main: { maxWidth: 720, margin: "0 auto", padding: "20px 16px" },
  welcomeBox: { textAlign: "center", marginBottom: 24 },
  welcomeText: { color: "#7a6040", lineHeight: 1.6, fontSize: 15 },
  topicGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12, marginBottom: 12 },
  freeBtn: { width: "100%", padding: 14, borderRadius: 12, border: "2px dashed #a08060", background: "transparent", cursor: "pointer", color: "#7a6040", fontFamily: "Georgia, serif", fontSize: 14 },
  chatWrapper: {},
  backBtn: { marginBottom: 12, background: "none", border: "none", color: "#a08060", cursor: "pointer", fontSize: 13, fontFamily: "Georgia, serif" },
  chatBox: { background: "white", borderRadius: 16, border: "1px solid #d4c4a0", overflow: "hidden" },
  messageList: { maxHeight: 460, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 },
  avatar: { width: 28, height: 28, borderRadius: "50%", background: "#2c2416", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, marginRight: 8, flexShrink: 0 },
  bubble: { maxWidth: "75%", padding: "10px 14px", fontSize: 14, lineHeight: 1.6 },
  bubbleUser: { borderRadius: "16px 16px 4px 16px", background: "#2c2416", color: "#e8d5b0" },
  bubbleBot: { borderRadius: "16px 16px 16px 4px", background: "#f5f0e8", color: "#2c2416" },
  feedbackArea: { marginTop: 6, marginLeft: 36, display: "flex", flexDirection: "column", gap: 4 },
  correctionChip: { background: "#fff3cd", border: "1px solid #ffc107", borderRadius: 8, padding: "6px 10px", fontSize: 12 },
  vocabChip: { background: "#e8f4e8", border: "1px solid #90c090", borderRadius: 8, padding: "6px 10px", fontSize: 12 },
  dot: { width: 7, height: 7, borderRadius: "50%", background: "#a08060", display: "inline-block", animation: "bounce 1s infinite" },
  inputRow: { borderTop: "1px solid #d4c4a0", padding: "10px 12px", display: "flex", gap: 8 },
  input: { flex: 1, padding: "10px 14px", borderRadius: 24, border: "1px solid #d4c4a0", outline: "none", fontFamily: "Georgia, serif", fontSize: 14, background: "#f5f0e8" },
  sendBtn: { padding: "10px 18px", borderRadius: 24, border: "none", background: "#2c2416", color: "#e8d5b0", cursor: "pointer", fontFamily: "Georgia, serif", fontSize: 14, transition: "opacity 0.2s" },
  sectionTitle: { fontSize: 18, fontWeight: "bold" },
  pillBtn: { padding: "6px 14px", borderRadius: 20, border: "1px solid #2c2416", background: "transparent", color: "#2c2416", cursor: "pointer", fontSize: 13, fontFamily: "Georgia, serif" },
  quizCard: { background: "white", borderRadius: 16, border: "1px solid #d4c4a0", padding: 32, textAlign: "center" },
  quizCounter: { color: "#a08060", fontSize: 13, marginBottom: 16 },
  quizWord: { fontSize: 34, fontWeight: "bold", marginBottom: 24 },
  quizDef: { background: "#f5f0e8", borderRadius: 10, padding: "12px 20px", marginBottom: 16, fontSize: 16 },
  quizRevealBtn: { padding: "10px 28px", borderRadius: 24, border: "2px solid #2c2416", background: "transparent", cursor: "pointer", fontFamily: "Georgia, serif", fontSize: 14 },
  quizNextBtn: { padding: "10px 28px", borderRadius: 24, border: "none", background: "#2c2416", color: "#e8d5b0", cursor: "pointer", fontFamily: "Georgia, serif", fontSize: 14 },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  vocabItem: { background: "white", borderRadius: 10, border: "1px solid #d4c4a0", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 },
  correctionItem: { background: "white", borderRadius: 12, border: "1px solid #d4c4a0", padding: "14px 16px" },
};
