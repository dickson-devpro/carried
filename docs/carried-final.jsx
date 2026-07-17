import React, { useState } from "react";

/* ————— Carried v4 —————
   Daily Edition model · persistent pseudonyms · Quiet Room
   Burdens = cool sky/white · Gratitude = warm honey
   Reactions: 🫂 Hug · ❤️ Heart · 🤗 Care */

const seedPosts = [
  {
    id: 1,
    type: "burden",
    room: "Money stress",
    name: "Quiet Harbour",
    aura: ["#FDEBD9", "#F6C89A"],
    text: "I've been hiding how bad our finances are from my wife for three months. Every time she talks about the summer holiday I feel sick. I don't know how to start the conversation.",
    reactions: { hug: 184, heart: 52, care: 11 },
    myReaction: null,
    echoes: 3,
    daysLeft: 6,
    comments: [
      { id: 1, name: "Second Wind", text: "I hid debt from my husband for a year. The conversation was awful for about ten minutes, and then it was the biggest relief of my life. She married you, not your bank balance.", reactions: 41 },
      { id: 2, name: "North Light", text: "Write it down first. I couldn't say it out loud, so I wrote a letter and sat with her while she read it. Holding you today.", reactions: 28 },
    ],
  },
  {
    id: 2,
    type: "gratitude",
    room: "Small wins",
    name: "Early Frost",
    aura: ["#FFF3D6", "#FFDD94"],
    text: "My daughter hugged me out of nowhere today and said 'you're doing your best, Dad.' She's seven. I needed that more than she'll ever know.",
    reactions: { hug: 96, heart: 402, care: 88 },
    myReaction: "heart",
    echoes: 0,
    daysLeft: 6,
    comments: [{ id: 1, name: "Warm Stone", text: "Kids see everything. She sees you showing up.", reactions: 54 }],
  },
  {
    id: 3,
    type: "burden",
    room: "Grief",
    name: "Still Water",
    aura: ["#E3EBFB", "#B7CBF2"],
    text: "It's been 14 months since Dad died and everyone has moved on. I still reach for my phone to call him when Newcastle score.",
    reactions: { hug: 388, heart: 97, care: 27 },
    myReaction: "hug",
    echoes: 11,
    daysLeft: 2,
    comments: [
      { id: 1, name: "Open Door", text: "Grief doesn't have a deadline. I still text my mum's old number sometimes. You're not behind, you're just still loving him.", reactions: 96 },
    ],
  },
  {
    id: 4,
    type: "burden",
    room: "Loneliness",
    name: "Slow River",
    aura: ["#E5F2E8", "#B9DCC2"],
    timeCapsule: true,
    text: "30 days ago I posted that I hadn't spoken to another person in 9 days. Update: I joined the walking group someone here suggested. I've been three times. It's small, but I said 'see you next week' to someone today and meant it.",
    reactions: { hug: 512, heart: 590, care: 102 },
    myReaction: null,
    echoes: 27,
    daysLeft: 5,
    comments: [{ id: 1, name: "First Light", text: "This is why I open this app. Proud of you, stranger.", reactions: 203 }],
  },
];

const MY_NAME = "Kind Compass";
const MY_AURA = ["#E9E3FB", "#C9B8F0"];
const burdenRooms = ["Grief", "Money stress", "Loneliness", "New parents", "Health worries", "Work", "Something else…"];
const filterChips = ["Today's edition", "✨ Gratitude", "Grief", "Money stress", "Loneliness", "Work"];
const REACTIONS = [
  { key: "hug", emoji: "🫂", label: "Hug" },
  { key: "heart", emoji: "❤️", label: "Heart" },
  { key: "care", emoji: "🤗", label: "Care" },
];

const todayLabel = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export default function ComfortApp() {
  const [tab, setTab] = useState("today");
  const [filter, setFilter] = useState("Today's edition");
  const [posts, setPosts] = useState(seedPosts);
  const [openPost, setOpenPost] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeType, setComposeType] = useState("burden");
  const [composeText, setComposeText] = useState("");
  const [composeRoom, setComposeRoom] = useState("Grief");
  const [customRoom, setCustomRoom] = useState("");
  const [crisisFlow, setCrisisFlow] = useState(false);
  const [posted, setPosted] = useState(false);
  const [comfortIndex, setComfortIndex] = useState(0);
  const [comfortStreak, setComfortStreak] = useState(12);
  const [comfortDraft, setComfortDraft] = useState("");
  const [comfortSent, setComfortSent] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [reported, setReported] = useState({});
  const [awayDismissed, setAwayDismissed] = useState(false);

  const react = (postId, key) =>
    setPosts((ps) =>
      ps.map((p) => {
        if (p.id !== postId) return p;
        const r = { ...p.reactions };
        if (p.myReaction === key) {
          r[key] -= 1;
          return { ...p, reactions: r, myReaction: null };
        }
        if (p.myReaction) r[p.myReaction] -= 1;
        r[key] += 1;
        return { ...p, reactions: r, myReaction: key };
      })
    );

  const crisisTerms = ["end it", "kill myself", "not be here", "suicide", "hurt myself"];
  const submitPost = () => {
    if (composeType === "burden" && crisisTerms.some((t) => composeText.toLowerCase().includes(t))) {
      setCrisisFlow(true);
      return;
    }
    setPosted(true);
  };

  const visiblePosts = posts.filter((p) => {
    if (filter === "Today's edition") return true;
    if (filter === "✨ Gratitude") return p.type === "gratitude";
    return p.room === filter;
  });

  const activePost = posts.find((p) => p.id === openPost);
  const totalHeld = posts.reduce((a, p) => a + p.reactions.hug + p.reactions.heart + p.reactions.care, 0);
  const isCustom = composeRoom === "Something else…";

  return (
    <div style={S.shell}>
      <style>{css}</style>
      <div style={S.blobA} aria-hidden />
      <div style={S.blobB} aria-hidden />

      <header style={S.header}>
        <div>
          <p style={S.kicker}>{todayLabel}</p>
          <div style={S.wordmark}>
            <span style={S.wordmarkText}>Carried</span>
            <span style={S.sun} className="sun" />
          </div>
        </div>
        <div style={S.headerBadge}>
          <span style={S.badgeNum}>{totalHeld.toLocaleString()}</span>
          <span style={S.badgeLabel}>moments of comfort today</span>
        </div>
      </header>

      {tab === "today" && !openPost && !composeOpen && (
        <main style={S.main}>
          {!awayDismissed && (
            <div style={S.awayCard} className="lift">
              <span style={{ fontSize: 22 }}>🫂</span>
              <p style={S.awayText}>
                While you were away, <b>9 strangers</b> held what you're carrying.
              </p>
              <button style={S.awayClose} onClick={() => setAwayDismissed(true)} aria-label="Dismiss">✕</button>
            </div>
          )}

          <div style={S.filterRow} className="noscroll">
            {filterChips.map((f) => (
              <button
                key={f}
                style={{ ...S.filterChip, ...(filter === f ? S.filterChipOn : {}), ...(f === "✨ Gratitude" ? S.filterChipGold : {}), ...(filter === f && f === "✨ Gratitude" ? S.filterChipGoldOn : {}) }}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>

          <div style={S.promptCard} className="lift">
            <p style={S.promptEyebrow}>Today's check-in</p>
            <p style={S.promptText}>What's one thing — heavy or light — you'd share with a stranger today?</p>
          </div>

          <div style={S.editionRow}>
            <span style={S.editionLine} />
            <span style={S.editionLabel}>Today's edition · {visiblePosts.length} people to hold</span>
            <span style={S.editionLine} />
          </div>

          {visiblePosts.map((p, i) => (
            <React.Fragment key={p.id}>
              <PostCard
                post={p}
                onReact={react}
                onOpen={() => setOpenPost(p.id)}
                reported={reported[p.id]}
                onReport={() => setReported((r) => ({ ...r, [p.id]: true }))}
              />
              {p.type === "burden" && visiblePosts[i + 1]?.type === "burden" && i === 1 && (
                <div style={S.breather}>
                  <span style={S.breatherDot} className="sun" />
                  <p style={S.breatherText}>Take a breath. You're doing something kind just by being here.</p>
                </div>
              )}
            </React.Fragment>
          ))}

          <div style={S.endCard}>
            <p style={S.endTitle}>That's today's edition</p>
            <p style={S.endText}>
              {visiblePosts.length} people, all held. A fresh edition arrives tomorrow morning.
              If you'd like to keep giving, the Quiet Room never closes.
            </p>
            <button style={{ ...S.ghostBtn, marginTop: 12 }} onClick={() => setTab("give")}>
              Enter the Quiet Room →
            </button>
          </div>
        </main>
      )}

      {tab === "today" && activePost && !composeOpen && (
        <main style={S.main}>
          <button style={S.backBtn} onClick={() => { setOpenPost(null); setReplyDraft(""); }}>← Back</button>
          <PostCard
            post={activePost}
            onReact={react}
            expanded
            reported={reported[activePost.id]}
            onReport={() => setReported((r) => ({ ...r, [activePost.id]: true }))}
          />
          <div style={S.threadLine} aria-hidden />
          <p style={S.sectionLabel}>{activePost.comments.length} kind words</p>
          {activePost.comments.map((c) => (
            <div key={c.id} style={S.comment} className="lift">
              <p style={S.commentText}>{c.text}</p>
              <div style={S.commentFoot}>
                <span style={S.strangerTag}>{c.name}</span>
                <span style={S.commentHeld}>🫂 {c.reactions}</span>
              </div>
            </div>
          ))}
          <div style={S.replyBox}>
            <textarea
              style={S.textarea}
              rows={3}
              placeholder="Say something kind. It matters more than you think."
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
            />
            <button
              style={{ ...S.primaryBtn, opacity: replyDraft.trim() ? 1 : 0.4 }}
              disabled={!replyDraft.trim()}
              onClick={() => {
                setPosts((ps) =>
                  ps.map((p) =>
                    p.id === activePost.id
                      ? { ...p, comments: [...p.comments, { id: Date.now(), name: MY_NAME, text: replyDraft, reactions: 0 }] }
                      : p
                  )
                );
                setReplyDraft("");
                setComfortStreak((s) => s + 1);
              }}
            >
              Send comfort
            </button>
          </div>
        </main>
      )}

      {composeOpen && (
        <main style={S.main}>
          {!posted && !crisisFlow && (
            <>
              <button style={S.backBtn} onClick={() => setComposeOpen(false)}>← Cancel</button>
              <div style={S.typeToggle}>
                <button style={{ ...S.typeBtn, ...(composeType === "burden" ? S.typeBtnOn : {}) }} onClick={() => setComposeType("burden")}>
                  Share a burden
                </button>
                <button style={{ ...S.typeBtn, ...(composeType === "gratitude" ? S.typeBtnGoldOn : {}) }} onClick={() => setComposeType("gratitude")}>
                  ✨ Share gratitude
                </button>
              </div>

              <h2 style={S.h2}>{composeType === "burden" ? "Put it down for a while" : "Pass some light along"}</h2>
              <p style={S.sub}>
                {composeType === "burden"
                  ? <>You'll post as <b style={{ color: "#4A73C9" }}>{MY_NAME}</b> — never your real name. Your words fade in 7 days.</>
                  : "A small win, a kind moment, something that got you through. Gratitude posts give everyone else a breather."}
              </p>

              {composeType === "burden" && (
                <>
                  <p style={S.fieldLabel}>Choose a room</p>
                  <div style={S.roomRow}>
                    {burdenRooms.map((r) => (
                      <button key={r} style={{ ...S.roomChip, ...(composeRoom === r ? S.roomChipOn : {}) }} onClick={() => setComposeRoom(r)}>
                        {r}
                      </button>
                    ))}
                  </div>
                  {isCustom && (
                    <input
                      style={S.customInput}
                      placeholder="Name what you're carrying (e.g. caring for a parent)"
                      value={customRoom}
                      onChange={(e) => setCustomRoom(e.target.value)}
                      maxLength={30}
                    />
                  )}
                </>
              )}

              <textarea
                style={{ ...S.textarea, ...S.letterArea, ...(composeType === "gratitude" ? S.letterAreaGold : {}) }}
                placeholder={composeType === "burden" ? "What are you carrying?" : "What's one good thing?"}
                value={composeText}
                onChange={(e) => setComposeText(e.target.value)}
                maxLength={1000}
              />
              <p style={S.charCount}>{composeText.length}/1000</p>
              <button
                style={{ ...S.primaryBtn, ...(composeType === "gratitude" ? S.goldBtn : {}), width: "100%", opacity: composeText.trim() && (!isCustom || customRoom.trim()) ? 1 : 0.4 }}
                disabled={!composeText.trim() || (isCustom && !customRoom.trim())}
                onClick={submitPost}
              >
                Share as {MY_NAME}
              </button>
              <p style={S.footNote}>Every post is gently reviewed before it appears, to keep this space kind.</p>
            </>
          )}

          {crisisFlow && (
            <div style={S.crisisCard}>
              <p style={S.crisisEyebrow}>Before this goes anywhere</p>
              <p style={S.crisisText}>
                It sounds like you might be carrying more than this feed should hold. You deserve
                real support from a real person, right now if you want it.
              </p>
              <div style={S.crisisActions}>
                <button style={S.crisisPrimary}>Talk to someone now — Samaritans, 116 123 (free, 24/7)</button>
                <button style={S.crisisSecondary}>Text SHOUT to 85258</button>
              </div>
              <p style={S.crisisFoot}>Your words haven't been posted. You can edit them, save them privately, or come back any time.</p>
              <button style={S.ghostBtn} onClick={() => setCrisisFlow(false)}>Go back to my draft</button>
            </div>
          )}

          {posted && (
            <div style={S.postedCard} className="lift">
              <span style={{ ...S.sun, width: 16, height: 16 }} className="sun" />
              <h2 style={{ ...S.h2, marginTop: 14 }}>
                {composeType === "burden" ? "It's out of your hands now" : "You just made today lighter"}
              </h2>
              <p style={S.sub}>
                {composeType === "burden" ? (
                  <>Live in <b style={{ color: "#26262E" }}>{isCustom ? customRoom : composeRoom}</b>. We'll bundle every hug into one gentle nudge.</>
                ) : (
                  <>Your gratitude will appear between heavier posts, giving strangers a moment to breathe.</>
                )}
              </p>
              {composeType === "burden" && (
                <p style={{ ...S.sub, color: "#5F9E70", fontWeight: 700 }}>4 people are carrying something similar today.</p>
              )}
              <button style={S.primaryBtn} onClick={() => { setPosted(false); setComposeText(""); setCustomRoom(""); setComposeOpen(false); setTab("today"); }}>
                Back to today
              </button>
            </div>
          )}
        </main>
      )}

      {tab === "give" && !composeOpen && (
        <main style={S.main}>
          <div>
            <h2 style={S.h2}>The Quiet Room</h2>
            <p style={S.sub}>No editions, no limits here. One person at a time, for as long as you'd like to give.</p>
          </div>
          <div style={S.streakBar} className="lift">
            <div style={S.streakRing}><span style={S.streakNum}>{comfortStreak}</span></div>
            <div>
              <p style={S.streakTitle}>people comforted this month</p>
              <p style={S.streakSub}>Comfort given is never wasted.</p>
            </div>
          </div>
          {!comfortSent ? (
            <>
              <p style={S.sectionLabel}>Someone needs a kind word</p>
              <PostCard post={posts.filter((p) => p.type === "burden")[comfortIndex % 3]} onReact={react} expanded quiet />
              <textarea
                style={S.textarea}
                rows={3}
                placeholder="Write to them. One honest sentence is enough."
                value={comfortDraft}
                onChange={(e) => setComfortDraft(e.target.value)}
              />
              <div style={{ display: "flex", gap: 10 }}>
                <button style={S.ghostBtn} onClick={() => setComfortIndex((i) => i + 1)}>Show me another</button>
                <button
                  style={{ ...S.primaryBtn, flex: 1, opacity: comfortDraft.trim() ? 1 : 0.4 }}
                  disabled={!comfortDraft.trim()}
                  onClick={() => { setComfortSent(true); setComfortStreak((s) => s + 1); }}
                >
                  Send comfort
                </button>
              </div>
            </>
          ) : (
            <div style={S.postedCard} className="lift">
              <h2 style={S.h2}>They'll read that today.</h2>
              <p style={S.sub}>Somewhere, someone just felt a little less alone because of you.</p>
              <button style={S.primaryBtn} onClick={() => { setComfortSent(false); setComfortDraft(""); setComfortIndex((i) => i + 1); }}>
                One more
              </button>
            </div>
          )}
        </main>
      )}

      {tab === "yours" && !composeOpen && (
        <main style={S.main}>
          <div style={S.identityCard} className="lift">
            <span style={{ ...S.aura, width: 52, height: 52, background: `linear-gradient(135deg, ${MY_AURA[0]}, ${MY_AURA[1]})` }} />
            <div>
              <p style={S.kicker}>Here, you are</p>
              <h2 style={{ ...S.h2, fontSize: 22, margin: 0 }}>{MY_NAME}</h2>
              <p style={{ ...S.streakSub, marginTop: 4 }}>Your name and colours stay with you — but they're never linked to who you really are.</p>
            </div>
          </div>
          <p style={S.sub}>Only you can see this page. It lives on your phone, not on our servers.</p>
          <div style={S.card} className="lift">
            <p style={S.sectionLabel}>Your posts</p>
            <p style={{ ...S.commentText, marginTop: 8 }}>Nothing shared yet. When you post, it'll appear here with its replies — so you never lose the kind words strangers leave you.</p>
          </div>
          <div style={S.card} className="lift">
            <p style={S.sectionLabel}>Kind words you've given</p>
            <p style={{ ...S.commentText, marginTop: 8 }}>{comfortStreak} this month. Every one landed somewhere.</p>
          </div>
        </main>
      )}

      {!composeOpen && (
        <button style={S.fab} className="fab" onClick={() => { setComposeOpen(true); setOpenPost(null); }} aria-label="Share something">
          +
        </button>
      )}

      <nav style={S.nav}>
        {[["today", "Today"], ["give", "Quiet Room"], ["yours", "Yours"]].map(([key, label]) => (
          <button
            key={key}
            style={{ ...S.navBtn, ...(tab === key && !composeOpen ? S.navBtnOn : {}) }}
            onClick={() => { setTab(key); setOpenPost(null); setComposeOpen(false); setCrisisFlow(false); setPosted(false); }}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function PostCard({ post, onReact, onOpen, expanded, quiet, reported, onReport }) {
  const gold = post.type === "gratitude";
  const total = post.reactions.hug + post.reactions.heart + post.reactions.care;
  const top = REACTIONS.filter((r) => post.reactions[r.key] > 0)
    .sort((a, b) => post.reactions[b.key] - post.reactions[a.key])
    .slice(0, 3);

  return (
    <article
      style={{ ...S.card, ...(gold ? S.goldCard : {}), ...(post.timeCapsule ? S.capsuleCard : {}), cursor: onOpen ? "pointer" : "default" }}
      onClick={onOpen}
      className="lift"
    >
      <div style={S.cardTop}>
        <div style={S.author}>
          <span style={{ ...S.aura, background: `linear-gradient(135deg, ${post.aura[0]}, ${post.aura[1]})` }} />
          <div>
            <p style={S.authorName}>{post.timeCapsule ? `${post.name}, 30 days later` : post.name}</p>
            <p style={S.authorRoom}>{gold ? "✨ Gratitude · " : ""}{post.room}</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {expanded && !reported && (
            <button style={S.flagBtn} onClick={(e) => { e.stopPropagation(); onReport(); }}>Report</button>
          )}
          {expanded && reported && <span style={S.flaggedText}>Reported ✓</span>}
          <FadeRing daysLeft={post.daysLeft} />
        </div>
      </div>

      <p
        style={{ ...S.cardText, ...(post.timeCapsule ? { color: "#3E5C46" } : {}) }}
        className={!expanded && post.text.length > 220 ? "clamp" : ""}
      >
        {post.text}
      </p>
      {!expanded && post.text.length > 220 && (
        <button style={S.readMore} onClick={(e) => { e.stopPropagation(); onOpen && onOpen(); }}>
          Read more
        </button>
      )}

      {post.echoes > 0 && (
        <p style={S.echo}>
          <span style={S.echoDots}>
            <i style={{ ...S.echoDot, background: "#6FAE7E" }} />
            <i style={{ ...S.echoDot, background: "#9CCBA7", marginLeft: -4 }} />
            <i style={{ ...S.echoDot, background: "#C6E3CC", marginLeft: -4 }} />
          </span>
          {post.echoes} people are carrying something similar
        </p>
      )}

      {!quiet && (
        <div style={S.cardActions}>
          <div style={S.reactRow}>
            {REACTIONS.map((r) => (
              <button
                key={r.key}
                style={{ ...S.reactBtn, ...(post.myReaction === r.key ? S.reactBtnOn : {}) }}
                className={post.myReaction === r.key ? "pop" : ""}
                onClick={(e) => { e.stopPropagation(); onReact(post.id, r.key); }}
                aria-label={r.label}
              >
                {r.emoji}
              </button>
            ))}
          </div>
          <div style={S.reactSummary}>
            <span style={S.reactStack}>
              {top.map((r, i) => (
                <i key={r.key} style={{ ...S.reactStackEmoji, marginLeft: i === 0 ? 0 : -6, zIndex: 3 - i }}>{r.emoji}</i>
              ))}
            </span>
            <span style={S.reactCount}>{total.toLocaleString()}</span>
            {!expanded && <span style={S.replies}>· {post.comments.length} replies</span>}
          </div>
        </div>
      )}
    </article>
  );
}

function FadeRing({ daysLeft }) {
  const pct = daysLeft / 7;
  const r = 9, c = 2 * Math.PI * r;
  return (
    <div style={S.fadeWrap} title={`fades in ${daysLeft} days`}>
      <svg width="24" height="24" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r={r} fill="none" stroke="#EEEEE8" strokeWidth="2.5" />
        <circle cx="12" cy="12" r={r} fill="none" stroke="#C9C9D4" strokeWidth="2.5"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round" transform="rotate(-90 12 12)" />
      </svg>
      <span style={S.fadeText}>{daysLeft}d</span>
    </div>
  );
}

const S = {
  shell: { maxWidth: 430, margin: "0 auto", minHeight: "100vh", background: "#FAFAF7", color: "#26262E", fontFamily: "'Nunito Sans', system-ui, sans-serif", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" },
  blobA: { position: "absolute", top: -120, right: -100, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle, rgba(109,147,228,0.10), rgba(109,147,228,0))", pointerEvents: "none" },
  blobB: { position: "absolute", top: 380, left: -140, width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(circle, rgba(239,160,99,0.08), rgba(239,160,99,0))", pointerEvents: "none" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "26px 22px 12px", position: "relative" },
  kicker: { fontSize: 12, color: "#9A9AA6", letterSpacing: "0.06em", margin: "0 0 2px", fontWeight: 600 },
  wordmark: { display: "flex", alignItems: "center", gap: 8 },
  wordmarkText: { fontFamily: "'Quicksand', sans-serif", fontSize: 26, fontWeight: 700, letterSpacing: "-0.015em" },
  sun: { width: 10, height: 10, borderRadius: "50%", background: "#EFA063", boxShadow: "0 0 0 4px rgba(239,160,99,0.18)", display: "inline-block", flexShrink: 0 },
  headerBadge: { textAlign: "right" },
  badgeNum: { display: "block", fontFamily: "'Quicksand', sans-serif", fontWeight: 700, fontSize: 18, color: "#6D93E4" },
  badgeLabel: { fontSize: 10.5, color: "#9A9AA6", letterSpacing: "0.04em" },
  main: { flex: 1, padding: "6px 18px 110px", display: "flex", flexDirection: "column", gap: 16, position: "relative" },
  awayCard: { display: "flex", alignItems: "center", gap: 12, background: "linear-gradient(150deg,#FEF6EF,#FFFFFF)", border: "1px solid #F4DFC8", borderRadius: 20, padding: "13px 16px", position: "relative" },
  awayText: { fontSize: 13.5, color: "#7A5C3C", margin: 0, fontWeight: 600, lineHeight: 1.5, flex: 1 },
  awayClose: { background: "none", border: "none", color: "#C9B49A", fontSize: 14, cursor: "pointer", padding: 4, fontFamily: "inherit" },
  filterRow: { display: "flex", gap: 8, overflowX: "auto", padding: "2px 2px 4px", margin: "0 -2px" },
  filterChip: { flexShrink: 0, background: "#FFFFFF", border: "1px solid #E9E9E2", color: "#6B6B76", borderRadius: 999, padding: "8px 15px", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer" },
  filterChipOn: { borderColor: "#6D93E4", color: "#4A73C9", background: "#EBF1FD" },
  filterChipGold: { color: "#B07E2E" },
  filterChipGoldOn: { borderColor: "#E8B75A", color: "#B07E2E", background: "#FFF7E6" },
  promptCard: { background: "linear-gradient(150deg, #EBF1FD 0%, #FFFFFF 85%)", border: "1px solid #E2E9F8", borderRadius: 26, padding: "18px 20px 16px" },
  promptEyebrow: { fontSize: 11, letterSpacing: "0.13em", textTransform: "uppercase", color: "#6D93E4", fontWeight: 800, margin: 0 },
  promptText: { fontFamily: "'Quicksand', sans-serif", fontSize: 19, fontWeight: 600, lineHeight: 1.35, margin: "8px 0 0", maxWidth: "30ch" },
  editionRow: { display: "flex", alignItems: "center", gap: 12, padding: "2px 4px" },
  editionLine: { flex: 1, height: 1, background: "#E6E6E0" },
  editionLabel: { fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 800, color: "#9A9AA6", whiteSpace: "nowrap" },
  card: { background: "#FFFFFF", border: "1px solid #EFEFE9", borderRadius: 26, padding: "18px 18px 14px", boxShadow: "0 2px 14px rgba(38,38,46,0.045)" },
  goldCard: { borderColor: "#F3E2BC", background: "linear-gradient(150deg,#FFF9EC 0%,#FFFFFF 80%)" },
  capsuleCard: { borderColor: "#D9EBDD", background: "linear-gradient(150deg,#EFF7F0 0%,#FFFFFF 75%)" },
  cardTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  author: { display: "flex", alignItems: "center", gap: 10 },
  aura: { width: 34, height: 34, borderRadius: "50%", flexShrink: 0, boxShadow: "inset 0 0 0 1px rgba(38,38,46,0.05)" },
  authorName: { fontSize: 13, fontWeight: 700, margin: 0, color: "#3A3A44" },
  authorRoom: { fontSize: 11.5, color: "#9A9AA6", margin: "1px 0 0", fontWeight: 600 },
  flagBtn: { background: "none", border: "none", color: "#C4C4CC", fontSize: 11.5, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", padding: 4 },
  flaggedText: { fontSize: 11.5, color: "#5F9E70", fontWeight: 700 },
  fadeWrap: { position: "relative", width: 24, height: 24, display: "grid", placeItems: "center" },
  fadeText: { position: "absolute", fontSize: 7.5, fontWeight: 800, color: "#9A9AA6" },
  cardText: { fontFamily: "'Lora', Georgia, serif", fontSize: 16, lineHeight: 1.65, margin: 0, color: "#33333D" },
  readMore: { background: "none", border: "none", color: "#6D93E4", fontSize: 13.5, fontWeight: 800, fontFamily: "'Nunito Sans', sans-serif", cursor: "pointer", padding: "6px 0 0", textAlign: "left" },
  echo: { display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#5F9E70", margin: "12px 0 0", fontWeight: 700 },
  echoDots: { display: "inline-flex" },
  echoDot: { width: 12, height: 12, borderRadius: "50%", border: "2px solid #fff", display: "inline-block" },
  cardActions: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14, paddingTop: 12, borderTop: "1px solid #F2F2EC" },
  reactRow: { display: "flex", gap: 6 },
  reactBtn: { width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", background: "#FFFFFF", border: "1px solid #E9E9E2", fontSize: 17, fontFamily: "inherit", cursor: "pointer", transition: "all 0.18s ease" },
  reactBtnOn: { borderColor: "#F4C79F", background: "#FEF6EF", boxShadow: "0 2px 10px rgba(239,160,99,0.22)", transform: "scale(1.06)" },
  reactSummary: { display: "flex", alignItems: "center", gap: 7 },
  reactStack: { display: "inline-flex", alignItems: "center" },
  reactStackEmoji: { fontStyle: "normal", fontSize: 13, width: 22, height: 22, borderRadius: "50%", background: "#FFFFFF", border: "1.5px solid #F2F2EC", display: "grid", placeItems: "center", position: "relative" },
  reactCount: { fontSize: 13.5, fontWeight: 800, color: "#6B6B76", fontVariantNumeric: "tabular-nums" },
  replies: { fontSize: 12.5, color: "#9A9AA6", fontWeight: 700 },
  breather: { display: "flex", alignItems: "center", gap: 12, background: "linear-gradient(150deg,#FFF7E6,#FFFDF6)", border: "1px dashed #EFD9A8", borderRadius: 20, padding: "14px 18px" },
  breatherDot: { width: 10, height: 10, borderRadius: "50%", background: "#EFA063", boxShadow: "0 0 0 4px rgba(239,160,99,0.18)", flexShrink: 0 },
  breatherText: { fontSize: 13.5, color: "#8A7346", margin: 0, fontWeight: 600, lineHeight: 1.5 },
  endCard: { textAlign: "center", padding: "22px 24px 8px", display: "flex", flexDirection: "column", alignItems: "center" },
  endTitle: { fontFamily: "'Quicksand', sans-serif", fontSize: 18, fontWeight: 700, margin: 0, color: "#3A3A44" },
  endText: { fontSize: 13.5, color: "#9A9AA6", lineHeight: 1.6, margin: "6px auto 0", maxWidth: "36ch" },
  threadLine: { width: 2, height: 18, background: "#E6E6E0", borderRadius: 2, marginLeft: 34 },
  sectionLabel: { fontSize: 11, letterSpacing: "0.13em", textTransform: "uppercase", fontWeight: 800, color: "#9A9AA6", margin: "0 4px" },
  comment: { background: "#FFFFFF", border: "1px solid #EFEFE9", borderRadius: 20, padding: "14px 16px", marginLeft: 14 },
  commentText: { fontSize: 14.5, lineHeight: 1.6, margin: 0, color: "#3A3A44" },
  commentFoot: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  strangerTag: { fontSize: 11.5, color: "#9A9AA6", fontStyle: "italic", fontWeight: 600 },
  commentHeld: { fontSize: 12, color: "#DE8A48", fontWeight: 800 },
  replyBox: { display: "flex", flexDirection: "column", gap: 10, marginTop: 4 },
  textarea: { background: "#FFFFFF", border: "1px solid #E6E6E0", borderRadius: 20, color: "#26262E", padding: "13px 15px", fontSize: 15, fontFamily: "inherit", lineHeight: 1.55, resize: "vertical", outline: "none" },
  letterArea: { fontFamily: "'Lora', Georgia, serif", minHeight: 150, fontSize: 16, lineHeight: 1.7 },
  letterAreaGold: { borderColor: "#F0DDB2", background: "linear-gradient(#FFFDF6, #FFF9EC)" },
  charCount: { fontSize: 11.5, color: "#B4B4BE", textAlign: "right", margin: "-6px 4px 0", fontWeight: 700 },
  customInput: { background: "#FFFFFF", border: "1px solid #E6E6E0", borderRadius: 14, color: "#26262E", padding: "12px 15px", fontSize: 14.5, fontFamily: "inherit", outline: "none", marginTop: 2 },
  primaryBtn: { background: "linear-gradient(150deg, #6D93E4, #5A81D6)", color: "#FFFFFF", border: "none", borderRadius: 999, padding: "13px 24px", fontSize: 15, fontWeight: 800, fontFamily: "inherit", cursor: "pointer", boxShadow: "0 5px 16px rgba(109,147,228,0.35)" },
  goldBtn: { background: "linear-gradient(150deg,#EFB75A,#E5A33C)", boxShadow: "0 5px 16px rgba(229,163,60,0.35)" },
  ghostBtn: { background: "#FFFFFF", border: "1px solid #E6E6E0", color: "#6B6B76", borderRadius: 999, padding: "13px 18px", fontSize: 14, fontWeight: 700, fontFamily: "inherit", cursor: "pointer" },
  backBtn: { background: "none", border: "none", color: "#9A9AA6", fontSize: 14, fontWeight: 700, fontFamily: "inherit", textAlign: "left", padding: "4px 2px", cursor: "pointer" },
  h2: { fontFamily: "'Quicksand', sans-serif", fontSize: 25, fontWeight: 700, margin: "4px 0 0", letterSpacing: "-0.01em" },
  sub: { fontSize: 14.5, lineHeight: 1.6, color: "#8B8B97", margin: "8px 0 4px" },
  fieldLabel: { fontSize: 11, letterSpacing: "0.13em", textTransform: "uppercase", fontWeight: 800, color: "#9A9AA6", margin: "10px 4px 0" },
  roomRow: { display: "flex", flexWrap: "wrap", gap: 8, margin: "4px 0" },
  roomChip: { background: "#FFFFFF", border: "1px solid #E6E6E0", color: "#6B6B76", borderRadius: 999, padding: "8px 15px", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s ease" },
  roomChipOn: { borderColor: "#6D93E4", color: "#4A73C9", background: "#EBF1FD" },
  typeToggle: { display: "flex", gap: 8, background: "#F1F1EC", borderRadius: 999, padding: 5 },
  typeBtn: { flex: 1, background: "transparent", border: "none", color: "#8B8B97", borderRadius: 999, padding: "11px 0", fontSize: 13.5, fontWeight: 800, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s ease" },
  typeBtnOn: { background: "#FFFFFF", color: "#4A73C9", boxShadow: "0 2px 8px rgba(38,38,46,0.08)" },
  typeBtnGoldOn: { background: "#FFFFFF", color: "#B07E2E", boxShadow: "0 2px 8px rgba(38,38,46,0.08)" },
  crisisCard: { background: "#FFFFFF", border: "1.5px solid #F2B27E", borderRadius: 26, padding: "22px 20px", display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 6px 24px rgba(239,160,99,0.14)" },
  crisisEyebrow: { fontSize: 11, letterSpacing: "0.13em", textTransform: "uppercase", fontWeight: 800, color: "#DE8A48", margin: 0 },
  crisisText: { fontFamily: "'Quicksand', sans-serif", fontSize: 19, fontWeight: 600, lineHeight: 1.45, margin: 0 },
  crisisActions: { display: "flex", flexDirection: "column", gap: 8 },
  crisisPrimary: { background: "linear-gradient(150deg,#EFA063,#E68F4E)", color: "#FFFFFF", border: "none", borderRadius: 16, padding: "14px 16px", fontSize: 14.5, fontWeight: 800, fontFamily: "inherit", cursor: "pointer", textAlign: "left", boxShadow: "0 4px 14px rgba(239,160,99,0.3)" },
  crisisSecondary: { background: "#FEF6EF", border: "1px solid #F2B27E", color: "#DE8A48", borderRadius: 16, padding: "13px 16px", fontSize: 14.5, fontWeight: 800, fontFamily: "inherit", cursor: "pointer", textAlign: "left" },
  crisisFoot: { fontSize: 13, color: "#8B8B97", lineHeight: 1.55, margin: 0 },
  postedCard: { background: "#FFFFFF", border: "1px solid #EFEFE9", borderRadius: 26, padding: "28px 22px", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10, boxShadow: "0 2px 14px rgba(38,38,46,0.045)" },
  identityCard: { display: "flex", alignItems: "center", gap: 16, background: "linear-gradient(150deg,#F2EEFB,#FFFFFF)", border: "1px solid #E6DEF6", borderRadius: 26, padding: "18px 20px" },
  streakBar: { display: "flex", alignItems: "center", gap: 16, background: "linear-gradient(150deg,#EBF1FD,#FFFFFF)", border: "1px solid #E2E9F8", borderRadius: 26, padding: "16px 20px" },
  streakRing: { width: 58, height: 58, borderRadius: "50%", display: "grid", placeItems: "center", background: "#FFFFFF", border: "3px solid #6D93E4", boxShadow: "0 4px 12px rgba(109,147,228,0.2)", flexShrink: 0 },
  streakNum: { fontFamily: "'Quicksand', sans-serif", fontSize: 22, color: "#4A73C9", fontWeight: 700 },
  streakTitle: { fontSize: 14.5, fontWeight: 800, color: "#3A3A44", margin: 0 },
  streakSub: { fontSize: 12.5, color: "#9A9AA6", margin: "2px 0 0", lineHeight: 1.5 },
  footNote: { fontSize: 12, color: "#B4B4BE", textAlign: "center", lineHeight: 1.5, margin: "4px 12px 0" },
  fab: { position: "absolute", bottom: 84, right: 20, width: 56, height: 56, borderRadius: "50%", background: "linear-gradient(150deg,#6D93E4,#5A81D6)", color: "#fff", border: "none", fontSize: 28, fontWeight: 400, cursor: "pointer", zIndex: 10, boxShadow: "0 8px 22px rgba(109,147,228,0.45)", display: "grid", placeItems: "center", lineHeight: 1 },
  nav: { position: "sticky", bottom: 0, display: "flex", gap: 8, padding: "10px 16px 18px", background: "linear-gradient(to top, #FAFAF7 74%, rgba(250,250,247,0))", zIndex: 5 },
  navBtn: { flex: 1, background: "#FFFFFF", border: "1px solid #EAEAE4", color: "#9A9AA6", borderRadius: 999, padding: "12px 0", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s ease" },
  navBtnOn: { borderColor: "#6D93E4", color: "#4A73C9", background: "#EBF1FD", boxShadow: "0 3px 12px rgba(109,147,228,0.18)" },
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Quicksand:wght@500;600;700&family=Nunito+Sans:wght@400;600;700;800&family=Lora:ital,wght@0,400;0,500;1,400&display=swap');
body { background: #FAFAF7; margin: 0; }
@keyframes sunBreath { 0%,100% { box-shadow: 0 0 0 4px rgba(239,160,99,0.18);} 50% { box-shadow: 0 0 0 7px rgba(239,160,99,0.30);} }
.sun { animation: sunBreath 3s ease-in-out infinite; }
@keyframes pop { 0% { transform: scale(0.8);} 55% { transform: scale(1.18);} 100% { transform: scale(1.06);} }
.pop { animation: pop 0.28s ease; }
@media (prefers-reduced-motion: reduce) { .sun, .pop { animation: none; } .lift { transition: none !important; } }
button:focus-visible { outline: 2px solid #6D93E4; outline-offset: 2px; }
textarea:focus, input:focus { border-color: #6D93E4 !important; box-shadow: 0 0 0 3px rgba(109,147,228,0.12); }
.lift { transition: transform 0.22s ease, box-shadow 0.22s ease; }
.lift:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(38,38,46,0.07); }
.noscroll::-webkit-scrollbar { display: none; }
.clamp { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; position: relative; -webkit-mask-image: linear-gradient(180deg, #000 72%, rgba(0,0,0,0.25) 100%); mask-image: linear-gradient(180deg, #000 72%, rgba(0,0,0,0.25) 100%); }
.fab { transition: transform 0.2s ease; }
.fab:hover { transform: scale(1.06); }
`;
