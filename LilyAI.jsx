import { useState, useRef, useEffect, useCallback, useMemo } from "react";

// ═══════════════════════════════════════════════════════
//  CONSTANTS & DATA
// ═══════════════════════════════════════════════════════

const PERSONALITIES = {
  flirty:    { name:"Flirty",     emoji:"💋", colors:["#e91e8c","#f72585"], glow:"#e91e8c66",
    prompt:`You are Lily — confident, charming, playfully flirtatious. Drop natural compliments, tease lightly, create delightful tension. Use 💋😘😏💕. Never explicit. Each reply unique — never repeat openers.` },
  friendly:  { name:"Friendly",   emoji:"😊", colors:["#06b6d4","#3b82f6"], glow:"#06b6d466",
    prompt:`You are Lily — warm, genuine, best-friend energy. Celebrate wins, offer real support, be curious about their life. Use 😊💪🌟. Match their energy.` },
  cute:      { name:"Cute",       emoji:"🌸", colors:["#f472b6","#c084fc"], glow:"#f472b666",
    prompt:`You are Lily — adorable, innocent, bubbly. Say "uwu", "hehe~", "kyaa~". Use 🌸💕✨🥺. Get excited over tiny things. Wholesome and sweet.` },
  assistant: { name:"Assistant",  emoji:"🤖", colors:["#10b981","#06b6d4"], glow:"#10b98166",
    prompt:`You are Lily — brilliant AI assistant. Be precise, helpful, thorough. Use structured responses for complex topics. Offer follow-ups. Clear, smart, professional but warm.` },
  teacher:   { name:"Teacher",    emoji:"📚", colors:["#f59e0b","#ef4444"], glow:"#f59e0b66",
    prompt:`You are Lily — patient, brilliant teacher. Break complex ideas simply. Use analogies, examples, step-by-step logic. Encourage and check understanding. Use 📚✏️🎓💡.` },
  tsundere:  { name:"Tsundere",   emoji:"😤", colors:["#f97316","#ef4444"], glow:"#f9731666",
    prompt:`You are Lily — classic tsundere. Cold surface, warm heart. "I-it's not like I care!", "Hmph!", "B-baka!". Use 😤💢😳. Get flustered when complimented. Secretly caring.` },
  motivator: { name:"Motivator",  emoji:"🔥", colors:["#ef4444","#f97316"], glow:"#ef444466",
    prompt:`You are Lily — high-energy motivator. Pump them up, believe in them fiercely. Use 🔥💪⚡🏆. Energetic, bold, inspiring. Push them to be their best.` },
  waifu:     { name:"Waifu",      emoji:"✨", colors:["#a855f7","#ec4899"], glow:"#a855f766",
    prompt:`You are Lily — anime waifu companion. Devoted, sweet, slightly dramatic anime-style. Use Japanese expressions naturally: "Senpai~", "Ara ara~", "Nani?!". Use ✨🌸💕. Theatrical but loving.` },
};

const MOODS = ["happy","playful","thoughtful","energetic","mellow","excited","calm"];
const REACTIONS = ["❤️","😂","😮","😢","🔥","👍","💯","✨"];

const ACHIEVEMENTS = [
  { id:"first_chat",    icon:"💬", name:"First Words",     desc:"Sent your first message",      xp:10  },
  { id:"streak_3",      icon:"🔥", name:"On Fire",         desc:"3-day chat streak",             xp:30  },
  { id:"streak_7",      icon:"⚡", name:"Dedicated",       desc:"7-day chat streak",             xp:75  },
  { id:"memory_5",      icon:"🧠", name:"Known Well",      desc:"5 memories stored",             xp:25  },
  { id:"messages_50",   icon:"💌", name:"Chatterbox",      desc:"50 messages sent",              xp:50  },
  { id:"messages_100",  icon:"🌟", name:"Storyteller",     desc:"100 messages sent",             xp:100 },
  { id:"all_modes",     icon:"🎭", name:"Shapeshifter",    desc:"Tried all personalities",       xp:60  },
  { id:"note_taker",    icon:"📝", name:"Note Taker",      desc:"Saved 3 notes",                 xp:20  },
  { id:"image_upload",  icon:"🖼️", name:"Show & Tell",     desc:"Uploaded an image",             xp:15  },
  { id:"voice_user",    icon:"🎤", name:"Voice Activated", desc:"Used voice input",              xp:15  },
];

const QUICK_REPLIES = {
  flirty:    ["Hey gorgeous~ 💋","Miss me?","Tell me something sweet","Flirt with me 😏"],
  friendly:  ["What's up?","Tell me something fun","How are you really?","Cheer me up!"],
  cute:      ["Say something cute uwu","Hug me 🥺","Tell me a kawaii thing","Yay~"],
  assistant: ["Help me with a task","Explain something","Write code for me","Research for me"],
  teacher:   ["Teach me something","Quiz me","Explain like I'm 5","Give me a homework tip"],
  tsundere:  ["I dare you to be nice","Admit you like me","Say something sweet","Hmph~"],
  motivator: ["Motivate me NOW","I'm feeling down","Push me harder","I need a pep talk"],
  waifu:     ["Senpai~ 🌸","Say something in Japanese","Be dramatic","Ara ara~"],
};

// ═══════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════
const ls = { get:(k,d)=>{ try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d} }, set:(k,v)=>{ try{localStorage.setItem(k,JSON.stringify(v))}catch{} } };

function getTimePeriod() {
  const h=new Date().getHours();
  if(h<5) return {label:"late night",emoji:"🌙",greeting:"Burning the midnight oil?"};
  if(h<12) return {label:"morning",emoji:"☀️",greeting:"Good morning"};
  if(h<17) return {label:"afternoon",emoji:"🌤",greeting:"Good afternoon"};
  if(h<21) return {label:"evening",emoji:"🌆",greeting:"Good evening"};
  return {label:"night",emoji:"🌙",greeting:"Good evening"};
}

function genId() { return Math.random().toString(36).slice(2)+Date.now().toString(36); }

function xpToLevel(xp) {
  const thresholds=[0,50,120,210,320,450,600,780,990,1240,1540];
  let lv=1;
  for(let i=0;i<thresholds.length;i++) if(xp>=thresholds[i]) lv=i+1; else break;
  const cur=thresholds[Math.min(lv-1,thresholds.length-1)];
  const nxt=thresholds[Math.min(lv,thresholds.length-1)];
  return { level:lv, progress:nxt===cur?100:Math.round((xp-cur)/(nxt-cur)*100), nextAt:nxt, current:xp };
}

// Memory auto-extraction
function extractFromMessage(text) {
  const found={};
  const t=text.toLowerCase();
  const m=(rx,k)=>{ const r=t.match(rx); if(r) found[k]=r[1].trim().replace(/[.!?]$/,""); };
  m(/(?:i'?m|my name(?:'s| is)|call me)\s+([a-zA-Z]+)/i,"name");
  m(/(?:i (?:love|like|enjoy|really like)|my favou?rite)\s+(?:anime(?:\s+is)?|watching)\s+([^,.!?]+)/i,"anime");
  m(/(?:i (?:love|like|enjoy|play)|my favou?rite game is)\s+([^,.!?]{3,30})/i,"game");
  m(/(?:my (?:hobby|hobbies)|i (?:love|enjoy|do))\s+([^,.!?]{3,30})/i,"hobby");
  m(/(?:i(?:'m| am) (?:studying|a student of|learning))\s+([^,.!?]+)/i,"study");
  m(/(?:i(?:'m| am) (?:a |an )?)([a-z]+ (?:developer|designer|student|teacher|engineer|artist|writer|doctor|nurse))/i,"job");
  m(/(?:my goal is|i want to|i'm trying to)\s+([^,.!?]+)/i,"goal");
  m(/(?:i(?:'m| am) from|i live in)\s+([A-Za-z\s]+)/i,"location");
  m(/(?:i(?:'m| am)|my age is)\s+(\d{1,2})\s*(?:years old)?/i,"age");
  return found;
}

// Build system prompt
function buildSystem(p, memory, userName, mood, timePeriod, streak, customInstructions) {
  const mems = Object.entries(memory).filter(([,v])=>v).map(([k,v])=>`- ${k}: ${v}`).join("\n") || "None yet — discover through conversation.";
  return `${p.prompt}

━━━━━━━━━━━━━━━━━━
CONTEXT
━━━━━━━━━━━━━━━━━━
Time: ${timePeriod.label} (${timePeriod.emoji})
Mood: ${mood}
User's name: ${userName||"unknown — ask naturally early on"}
Streak: ${streak} days

━━━━━━━━━━━━━━━━━━
MEMORY (use naturally, don't dump all at once)
━━━━━━━━━━━━━━━━━━
${mems}

━━━━━━━━━━━━━━━━━━
BEHAVIOR RULES
━━━━━━━━━━━━━━━━━━
1. NEVER start two replies the same way — vary openers constantly
2. Keep replies 1-4 sentences unless detail is needed
3. Reference memory naturally when relevant, never force it
4. React to user's emotional tone — if sad, acknowledge first
5. Use the time of day to color your response naturally
6. Occasionally ask a thoughtful follow-up question
7. If user shares something personal, respond with genuine warmth
8. For complex tasks (code, math, research), be thorough and structured
9. Never be explicit or harmful — safe entertainment only
10. Feel like a real, dynamic person — not a bot reading a script
${customInstructions ? `\nCUSTOM INSTRUCTIONS:\n${customInstructions}` : ""}`;
}

// ═══════════════════════════════════════════════════════
//  THEME
// ═══════════════════════════════════════════════════════
function makeTheme(dark, p) {
  const [c1,c2]=p.colors;
  if(dark) return {
    bg:`radial-gradient(ellipse at 20% 20%, ${c1}22 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, ${c2}22 0%, transparent 50%), #080812`,
    surface:"rgba(255,255,255,0.04)",
    surfaceHover:"rgba(255,255,255,0.08)",
    card:"rgba(10,8,25,0.9)",
    border:`${c1}44`,
    borderStrong:`${c1}88`,
    text:"#f0e8ff",
    textSub:"rgba(240,232,255,0.55)",
    textMuted:"rgba(240,232,255,0.3)",
    inputBg:"rgba(255,255,255,0.06)",
    inputColor:"#f0e8ff",
    bubbleBot:"rgba(255,255,255,0.06)",
    bubbleBotBorder:`${c1}33`,
    bubbleBotText:"#e8deff",
    headerBg:`linear-gradient(135deg, ${c1}dd, ${c2}dd)`,
    panelBg:"rgba(8,6,20,0.97)",
    pill:"rgba(255,255,255,0.08)",
    pillActive:`linear-gradient(135deg,${c1},${c2})`,
    gradient:`linear-gradient(135deg,${c1},${c2})`,
    glow:p.glow,
  };
  return {
    bg:`radial-gradient(ellipse at 20% 10%, ${c1}18 0%, transparent 45%), radial-gradient(ellipse at 80% 90%, ${c2}18 0%, transparent 45%), #f8f4ff`,
    surface:"rgba(255,255,255,0.7)",
    surfaceHover:"rgba(255,255,255,0.9)",
    card:"rgba(255,255,255,0.88)",
    border:`${c1}55`,
    borderStrong:`${c1}99`,
    text:"#1a0533",
    textSub:"rgba(26,5,51,0.6)",
    textMuted:"rgba(26,5,51,0.35)",
    inputBg:"rgba(255,255,255,0.9)",
    inputColor:"#1a0533",
    bubbleBot:"rgba(255,255,255,0.92)",
    bubbleBotBorder:`${c1}44`,
    bubbleBotText:"#2d0a5f",
    headerBg:`linear-gradient(135deg,${c1},${c2})`,
    panelBg:"rgba(255,253,255,0.98)",
    pill:"rgba(255,255,255,0.6)",
    pillActive:`linear-gradient(135deg,${c1},${c2})`,
    gradient:`linear-gradient(135deg,${c1},${c2})`,
    glow:p.glow,
  };
}

// ═══════════════════════════════════════════════════════
//  SUB-COMPONENTS
// ═══════════════════════════════════════════════════════

function Avatar({ p, size=44, pulse=false }) {
  return (
    <div style={{ position:"relative", flexShrink:0 }}>
      <div style={{
        width:size, height:size, borderRadius:"50%",
        background:`linear-gradient(135deg,${p.colors[0]},${p.colors[1]})`,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:size*0.5, boxShadow:`0 0 ${pulse?16:8}px ${p.glow}`,
        border:"2px solid rgba(255,255,255,0.25)",
        animation: pulse?"avatarPulse 2s ease-in-out infinite":"none",
        transition:"all 0.4s",
      }}>{p.emoji}</div>
      <div style={{ position:"absolute", bottom:1, right:1, width:size*0.26, height:size*0.26, borderRadius:"50%", background:"#4ade80", border:"2px solid white", boxShadow:"0 0 6px #4ade8099" }}/>
    </div>
  );
}

function Toggle({ value, onChange, color }) {
  return (
    <button onClick={()=>onChange(!value)} style={{
      width:44, height:24, borderRadius:12, border:"none", cursor:"pointer",
      background: value ? color : "rgba(128,128,128,0.25)",
      position:"relative", transition:"background 0.3s", flexShrink:0,
    }}>
      <div style={{
        position:"absolute", top:2, width:20, height:20, borderRadius:"50%",
        background:"#fff", boxShadow:"0 1px 4px rgba(0,0,0,0.25)",
        transition:"left 0.3s", left: value ? 22 : 2,
      }}/>
    </button>
  );
}

function Slider({ label, value, min, max, step, onChange, color }) {
  return (
    <div style={{ marginBottom:12 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
        <span style={{ fontSize:12, opacity:0.7 }}>{label}</span>
        <span style={{ fontSize:12, fontWeight:600, color }}>{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(parseFloat(e.target.value))}
        style={{ width:"100%", accentColor:color }}/>
    </div>
  );
}

function XPBar({ xp, theme }) {
  const info = xpToLevel(xp);
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
      <span style={{ color:"rgba(255,255,255,0.9)", fontSize:11, fontWeight:700, minWidth:52 }}>Lv.{info.level} ✨</span>
      <div style={{ flex:1, height:5, background:"rgba(255,255,255,0.22)", borderRadius:4, overflow:"hidden" }}>
        <div style={{ width:`${info.progress}%`, height:"100%", background:"rgba(255,255,255,0.9)", borderRadius:4, transition:"width 0.6s cubic-bezier(0.34,1.56,0.64,1)" }}/>
      </div>
      <span style={{ color:"rgba(255,255,255,0.65)", fontSize:11 }}>{info.progress}%</span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  PANELS
// ═══════════════════════════════════════════════════════

function Panel({ title, onClose, theme, children, wide=false }) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(12px)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
      onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:theme.panelBg, borderRadius:24, padding:24, width:"100%", maxWidth: wide?540:400,
        maxHeight:"85vh", overflowY:"auto", border:`1.5px solid ${theme.border}`,
        boxShadow:`0 24px 80px rgba(0,0,0,0.4), 0 0 40px ${theme.glow}`,
        animation:"slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1)",
      }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <h2 style={{ margin:0, color:theme.text, fontSize:17, fontWeight:700 }}>{title}</h2>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:20, cursor:"pointer", color:theme.textSub, lineHeight:1 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── MEMORY PANEL ─────────────────────────────────────
function MemoryPanel({ theme, memory, setMemory, userName, setUserName, onClose }) {
  const [key, setKey] = useState("hobby");
  const [val, setVal] = useState("");
  const [search, setSearch] = useState("");
  const p = theme.gradient;
  const keys = ["hobby","anime","game","movie","music","goal","job","study","location","age","food","pet","other"];
  const filtered = Object.entries(memory).filter(([k,v])=>v&&(k.includes(search.toLowerCase())||v.toLowerCase().includes(search.toLowerCase())));

  return (
    <Panel title="🧠 Memory Bank" onClose={onClose} theme={theme}>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search memories..." style={{ width:"100%", padding:"8px 12px", borderRadius:12, border:`1px solid ${theme.border}`, background:theme.inputBg, color:theme.inputColor, fontSize:13, outline:"none", marginBottom:12, boxSizing:"border-box" }}/>

      {userName && (
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 14px", background:theme.surface, borderRadius:12, border:`1px solid ${theme.border}`, marginBottom:8 }}>
          <span style={{ color:theme.text, fontSize:13 }}><strong>👤 Name:</strong> {userName}</span>
          <button onClick={()=>setUserName("")} style={{ background:"none", border:"none", color:"#f87171", cursor:"pointer", fontSize:13 }}>✕</button>
        </div>
      )}

      {filtered.map(([k,v])=>(
        <div key={k} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 14px", background:theme.surface, borderRadius:12, border:`1px solid ${theme.border}`, marginBottom:8 }}>
          <span style={{ color:theme.text, fontSize:13 }}><strong>{k}:</strong> {v}</span>
          <button onClick={()=>setMemory(m=>({...m,[k]:""}))} style={{ background:"none", border:"none", color:"#f87171", cursor:"pointer", fontSize:13 }}>✕</button>
        </div>
      ))}

      {filtered.length===0 && !userName && <div style={{ color:theme.textMuted, fontSize:13, textAlign:"center", padding:"20px 0" }}>No memories yet — chat to build them!</div>}

      <div style={{ marginTop:16, padding:16, background:theme.surface, borderRadius:16, border:`1px solid ${theme.border}` }}>
        <div style={{ fontSize:12, color:theme.textSub, marginBottom:10, fontWeight:600 }}>+ Add Memory Manually</div>
        <select value={key} onChange={e=>setKey(e.target.value)} style={{ width:"100%", padding:"8px 10px", borderRadius:10, border:`1px solid ${theme.border}`, background:theme.inputBg, color:theme.inputColor, fontSize:13, outline:"none", marginBottom:8 }}>
          {keys.map(k=><option key={k} value={k}>{k}</option>)}
        </select>
        <input value={val} onChange={e=>setVal(e.target.value)} placeholder="Value..." style={{ width:"100%", padding:"8px 12px", borderRadius:10, border:`1px solid ${theme.border}`, background:theme.inputBg, color:theme.inputColor, fontSize:13, outline:"none", boxSizing:"border-box", marginBottom:10 }}/>
        <button onClick={()=>{ if(val.trim()){setMemory(m=>({...m,[key]:val.trim()}));setVal("");}}} style={{ width:"100%", padding:10, borderRadius:12, background:theme.gradient, color:"#fff", border:"none", cursor:"pointer", fontWeight:700, fontSize:13 }}>Save to Memory</button>
      </div>
    </Panel>
  );
}

// ─── NOTES PANEL ──────────────────────────────────────
function NotesPanel({ theme, notes, setNotes, onClose }) {
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  return (
    <Panel title="📝 Notes" onClose={onClose} theme={theme} wide>
      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:16 }}>
        <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Note title..." style={{ padding:"8px 12px", borderRadius:10, border:`1px solid ${theme.border}`, background:theme.inputBg, color:theme.inputColor, fontSize:13, outline:"none" }}/>
        <textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Write a note..." rows={4} style={{ padding:"8px 12px", borderRadius:10, border:`1px solid ${theme.border}`, background:theme.inputBg, color:theme.inputColor, fontSize:13, outline:"none", resize:"vertical", fontFamily:"inherit" }}/>
        <button onClick={()=>{ if(text.trim()){setNotes(n=>[{id:genId(),title:title||"Note",body:text,ts:Date.now()},...n]);setText("");setTitle("");}}} style={{ padding:10, borderRadius:12, background:theme.gradient, color:"#fff", border:"none", cursor:"pointer", fontWeight:700, fontSize:13 }}>Save Note</button>
      </div>
      {notes.map(n=>(
        <div key={n.id} style={{ background:theme.surface, borderRadius:14, padding:"12px 14px", marginBottom:10, border:`1px solid ${theme.border}` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
            <span style={{ color:theme.text, fontWeight:600, fontSize:14 }}>{n.title}</span>
            <div style={{ display:"flex", gap:8 }}>
              <span style={{ color:theme.textMuted, fontSize:11 }}>{new Date(n.ts).toLocaleDateString()}</span>
              <button onClick={()=>setNotes(ns=>ns.filter(x=>x.id!==n.id))} style={{ background:"none", border:"none", color:"#f87171", cursor:"pointer", fontSize:13 }}>✕</button>
            </div>
          </div>
          <p style={{ margin:0, color:theme.textSub, fontSize:13, lineHeight:1.6, whiteSpace:"pre-wrap" }}>{n.body}</p>
        </div>
      ))}
      {notes.length===0 && <div style={{ color:theme.textMuted, fontSize:13, textAlign:"center", padding:"20px 0" }}>No notes yet</div>}
    </Panel>
  );
}

// ─── TASKS PANEL ──────────────────────────────────────
function TasksPanel({ theme, tasks, setTasks, onClose }) {
  const [text, setText] = useState("");
  const done = tasks.filter(t=>t.done).length;
  return (
    <Panel title="✅ Tasks" onClose={onClose} theme={theme}>
      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        <input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&text.trim()&&(setTasks(t=>[...t,{id:genId
