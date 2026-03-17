import { useState, useEffect, useRef } from "react";

// ── SUPABASE CONFIG ──────────────────────────────────────────────────────
const SUPABASE_URL = "https://ddvqhuyqsdzbpjnizjcl.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkdnFodXlxc2R6YnBqbml6amNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3MjM4MjgsImV4cCI6MjA4OTI5OTgyOH0.UB8gXYRJqdL8OrNNTXNc_87dEsjHfmsgdc6dF27DzjM";

const sb = {
  async get(table, filters = "") {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filters}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    return res.json();
  },
  async post(table, body) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(body)
    });
    return res.json();
  },
  async patch(table, filters, body) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filters}`, {
      method: "PATCH",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(body)
    });
    return res.json();
  },
  async delete(table, filters) {
    await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filters}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
  }
};

// ── CATEGORIES ───────────────────────────────────────────────────────────
const CATEGORIES = [
  { id:"hygiene",     label:"Hygiene & Grooming",        icon:"✦", color:"#e8c49a", items:["Uniform clean & pressed","Hair neat & styled","Nails clean & trimmed","Fresh appearance & scent","Proper PPE worn"] },
  { id:"punctuality", label:"Punctuality & Attendance",   icon:"◈", color:"#9ac4b0", items:["Arrived on time","Ready at station before shift","Returned from breaks on time","Proper absence notification","Completed full shift"] },
  { id:"client",      label:"Client Interaction",         icon:"◇", color:"#c49ab8", items:["Greeted clients warmly","Active listening demonstrated","Addressed requests promptly","Professional tone maintained","Followed up appropriately"] },
  { id:"cleanliness", label:"Room / Station Cleanliness", icon:"▣", color:"#9ab0c4", items:["Station set up correctly","Surfaces wiped between clients","Tools sanitized properly","Waste disposed promptly","End-of-shift cleanup done"] },
  { id:"teamwork",    label:"Teamwork & Attitude",        icon:"❋", color:"#c4c09a", items:["Supported colleagues","Positive energy maintained","Communicated clearly","Handled feedback well","Contributed to team goals"] },
  { id:"equipment",   label:"Equipment & Tool Care",      icon:"⬡", color:"#b09ac4", items:["Tools inspected before use","Equipment handled with care","Reported issues promptly","Stored items correctly","Restocked supplies used"] },
];

const BADGES = [
  { id:"bronze",   label:"Bronze",   min:0,  color:"#cd7f32", icon:"🥉" },
  { id:"silver",   label:"Silver",   min:40, color:"#b8b8b8", icon:"🥈" },
  { id:"gold",     label:"Gold",     min:70, color:"#d4a843", icon:"🥇" },
  { id:"platinum", label:"Platinum", min:90, color:"#dcdcdc", icon:"💎" },
];

const LEVELS = [
  { label:"Trainee",      min:0,    max:199  },
  { label:"Associate",    min:200,  max:499  },
  { label:"Professional", min:500,  max:999  },
  { label:"Senior",       min:1000, max:1999 },
  { label:"Champion",     min:2000, max:Infinity },
];

const INCENTIVE_MIN = 100;
const WARNING_MAX   = 60;

function getStatus(score) {
  if (score === null || score === undefined) return null;
  if (score >= INCENTIVE_MIN) return "incentive";
  if (score < WARNING_MAX)    return "warning";
  return "good";
}

const STATUS_CONFIG = {
  incentive: { color:"#4ade80", bg:"#4ade8018", border:"#4ade8044", icon:"🌟", label:"Incentive Earned",    desc:`Score ${INCENTIVE_MIN}+ — eligible for reward!` },
  warning:   { color:"#f87171", bg:"#f8717118", border:"#f8717144", icon:"⚠️", label:"Performance Warning", desc:`Score below ${WARNING_MAX} — follow-up required.` },
  good:      { color:"#c9b99a", bg:"#c9b99a14", border:"#c9b99a33", icon:"✓",  label:"Meets Standard",      desc:`Good standing.` },
};

function getBadge(score) { return [...BADGES].reverse().find(b=>score>=b.min)||BADGES[0]; }
function getLevel(pts)   { return LEVELS.find(l=>pts>=l.min&&pts<=l.max)||LEVELS[0]; }
function todayKey()      { return new Date().toISOString().split("T")[0]; }
function fmtDate(d)      { return new Date(d+"T00:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"}); }
function initials(name)  { return (name||"").split(" ").map(w=>w[0]||"").join("").toUpperCase().slice(0,2)||"?"; }

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=Jost:wght@300;400;500;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
  body{background:#0c0c0b}
  @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  @keyframes popIn{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
  @keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
  @keyframes spin{to{transform:rotate(360deg)}}
  .spin{animation:spin 1s linear infinite}
`;

// ── COMPONENTS ───────────────────────────────────────────────────────────
function Spinner() {
  return <div style={{display:"flex",justifyContent:"center",alignItems:"center",padding:40}}>
    <div className="spin" style={{width:28,height:28,border:"2px solid #2e2e28",borderTopColor:"#c9b99a",borderRadius:"50%"}}/>
  </div>;
}

function AvatarEl({s, size=44, bg}) {
  const bgCol=bg||"#1e1e1b";
  return s?.photo_url
    ? <div style={{width:size,height:size,borderRadius:size*.22,overflow:"hidden",flexShrink:0}}><img src={s.photo_url} alt={s.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/></div>
    : <div style={{width:size,height:size,borderRadius:size*.22,background:bgCol,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*.28,fontWeight:700,color:bg?"#0c0c0b":"#555",flexShrink:0,fontFamily:"'Jost',sans-serif"}}>{s?.avatar||initials(s?.name||"")}</div>;
}

function StatusPill({score, small=false}) {
  const st=getStatus(score); if(!st) return null;
  const cfg=STATUS_CONFIG[st];
  return <div style={{display:"inline-flex",alignItems:"center",gap:5,background:cfg.bg,border:`1px solid ${cfg.border}`,borderRadius:20,padding:small?"3px 9px":"5px 13px"}}>
    <span style={{fontSize:small?10:13}}>{cfg.icon}</span>
    <span style={{fontSize:small?9:10,fontWeight:700,color:cfg.color,letterSpacing:1,textTransform:"uppercase"}}>{cfg.label}</span>
  </div>;
}

// ── MAIN APP ─────────────────────────────────────────────────────────────
export default function App() {
  const [currentUser, setCurrentUser] = useState(null); // logged-in staff object
  const [staffList,   setStaffList]   = useState([]);
  const [scoresMap,   setScoresMap]   = useState({}); // { staff_id: { date: scoreRow } }
  const [loading,     setLoading]     = useState(false);
  const [view,        setView]        = useState("dashboard");

  // Login state
  const [pinInput,    setPinInput]    = useState("");
  const [pinError,    setPinError]    = useState("");
  const [pinLoading,  setPinLoading]  = useState(false);

  // Scoring state
  const [checks,      setChecks]      = useState({});
  const [animScore,   setAnimScore]   = useState(0);

  // Manager override state
  const [overrideTarget,  setOverrideTarget]  = useState(null);
  const [overrideNote,    setOverrideNote]    = useState("");
  const [overrideScore,   setOverrideScore]   = useState("");
  const [overrideLoading, setOverrideLoading] = useState(false);

  // Report state
  const [reportDate, setReportDate] = useState(todayKey());

  const today = todayKey();
  const isManager = currentUser?.is_manager === true;

  // ── FETCH DATA ──
  async function fetchAll() {
    setLoading(true);
    try {
      const [staffData, scoresData] = await Promise.all([
        sb.get("staff", "order=name"),
        sb.get("scores", "order=date.desc")
      ]);
      setStaffList(Array.isArray(staffData) ? staffData : []);
      // Build scoresMap: { staff_id: { date: row } }
      const map = {};
      if (Array.isArray(scoresData)) {
        scoresData.forEach(row => {
          if (!map[row.staff_id]) map[row.staff_id] = {};
          map[row.staff_id][row.date] = row;
        });
      }
      setScoresMap(map);
    } catch(e) { console.error(e); }
    setLoading(false);
  }

  useEffect(() => { fetchAll(); }, []);

  // ── HELPERS ──
  function getScoreRow(staffId, date) { return scoresMap[staffId]?.[date] || null; }
  function getTodayRow(staffId)       { return getScoreRow(staffId, today); }
  function getTodayScore(staffId)     { return getTodayRow(staffId)?.score ?? null; }
  function getTotalPoints(staffId) {
    if (!scoresMap[staffId]) return 0;
    return Object.values(scoresMap[staffId]).reduce((a,b) => a + (b.overridden && b.score===null ? 0 : (b.score||0)), 0);
  }
  const countChecked = () => Object.values(checks).filter(Boolean).length;

  function nav(page) { setView(page); window.scrollTo(0,0); }

  // ── LOGIN ──
  async function handleLogin() {
    const pin = pinInput.trim();
    if (!pin) return;
    setPinLoading(true); setPinError("");
    const results = await sb.get("staff", `pin=eq.${pin}&limit=1`);
    if (Array.isArray(results) && results.length > 0) {
      setCurrentUser(results[0]);
      setPinInput("");
    } else {
      setPinError("Incorrect PIN. Please try again.");
    }
    setPinLoading(false);
  }

  function handleLogout() {
    setCurrentUser(null); setPinInput(""); setPinError("");
    setView("dashboard"); setChecks({});
  }

  // ── SCORING ──
  function toggle(catId, idx) {
    const key=`${catId}-${idx}`; setChecks(prev=>({...prev,[key]:!prev[key]}));
  }

  async function submitScore() {
    const pts = countChecked()*4;
    const checksData = {};
    CATEGORIES.forEach(cat => {
      cat.items.forEach((_,i) => { checksData[`${cat.id}-${i}`] = !!checks[`${cat.id}-${i}`]; });
    });
    const status = getStatus(pts);
    const existing = getTodayRow(currentUser.id);

    try {
      if (existing) {
        await sb.patch("scores", `staff_id=eq.${currentUser.id}&date=eq.${today}`, { score:pts, checks:checksData, status, overridden:false, override_note:null, submitted_at:new Date().toISOString() });
      } else {
        await sb.post("scores", { staff_id:currentUser.id, date:today, score:pts, checks:checksData, status });
      }
      await fetchAll();
      let count=0; setAnimScore(0); nav("result");
      const iv=setInterval(()=>{count=Math.min(count+3,pts);setAnimScore(count);if(count>=pts)clearInterval(iv);},18);
    } catch(e) { console.error(e); }
  }

  // ── MANAGER OVERRIDE ──
  async function applyOverride(type) {
    // type: "override" (change score) | "discard" (delete score)
    setOverrideLoading(true);
    try {
      if (type === "discard") {
        await sb.delete("scores", `staff_id=eq.${overrideTarget.id}&date=eq.${today}`);
      } else {
        const newScore = parseInt(overrideScore);
        if (isNaN(newScore) || newScore < 0 || newScore > 120) return;
        const status = getStatus(newScore);
        await sb.patch("scores", `staff_id=eq.${overrideTarget.id}&date=eq.${today}`, {
          score: newScore, status, overridden: true, override_note: overrideNote, submitted_at: new Date().toISOString()
        });
      }
      await fetchAll();
      setOverrideTarget(null); setOverrideNote(""); setOverrideScore("");
    } catch(e) { console.error(e); }
    setOverrideLoading(false);
  }

  const liveScore   = countChecked()*4;
  const liveBadge   = getBadge(liveScore);
  const resultRow   = currentUser ? getTodayRow(currentUser.id) : null;
  const resultPts   = resultRow?.score ?? 0;
  const resultBadge = getBadge(resultPts);
  const resultCfg   = getStatus(resultPts) ? STATUS_CONFIG[getStatus(resultPts)] : null;

  // Report data
  const reportData = staffList.filter(s=>!s.is_manager).map(s => {
    const row = getScoreRow(s.id, reportDate);
    return { ...s, scoreRow:row, score:row?.score??null, status:getStatus(row?.score??null), badge:getBadge(row?.score??0) };
  });

  const allDates = [...new Set(
    Object.values(scoresMap).flatMap(m => Object.keys(m))
  )].sort().reverse();

  // Manager dashboard: all non-manager staff
  const managerStaff = staffList.filter(s=>!s.is_manager).map(s => ({
    ...s,
    todayRow:   getTodayRow(s.id),
    todayScore: getTodayScore(s.id),
    total:      getTotalPoints(s.id),
    badge:      getBadge(getTodayScore(s.id)??0),
    level:      getLevel(getTotalPoints(s.id)),
    status:     getStatus(getTodayScore(s.id)),
  })).sort((a,b)=>(b.todayScore??-1)-(a.todayScore??-1));

  const V = view;

  // ══════════════════════════════════════════════════════════════════════
  // LOGIN SCREEN
  // ══════════════════════════════════════════════════════════════════════
  if (!currentUser) return (
    <div style={{background:"#0c0c0b",minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Jost',sans-serif",padding:20}}>
      <style>{css}</style>
      <div style={{width:"100%",maxWidth:360,animation:"fadeUp .4s ease"}}>
        <div style={{textAlign:"center",marginBottom:40}}>
          <div style={{fontSize:36,color:"#c9b99a",marginBottom:12}}>⬡</div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:32,fontWeight:400,letterSpacing:4,color:"#e8e2d6"}}>ELEVATE</div>
          <div style={{fontSize:9,letterSpacing:4,color:"#555048",textTransform:"uppercase",marginTop:4}}>Staff Excellence Tracker</div>
        </div>

        <div style={{background:"#141412",border:"1px solid #252520",borderRadius:16,padding:28}}>
          <div style={{fontSize:11,letterSpacing:2,color:"#555",textTransform:"uppercase",marginBottom:20,textAlign:"center"}}>Enter Your PIN</div>

          {/* PIN dots */}
          <div style={{display:"flex",justifyContent:"center",gap:12,marginBottom:24}}>
            {[0,1,2,3].map(i=>(
              <div key={i} style={{width:14,height:14,borderRadius:"50%",background:pinInput.length>i?"#c9b99a":"#252520",border:`1px solid ${pinInput.length>i?"#c9b99a":"#2e2e28"}`,transition:"all .15s"}}/>
            ))}
          </div>

          {/* Keypad */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
            {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((k,i)=>(
              <button key={i} onClick={()=>{
                if(k==="⌫") setPinInput(p=>p.slice(0,-1));
                else if(k!=="" && pinInput.length<4) setPinInput(p=>p+k);
              }} style={{background:k===""?"transparent":"#1e1e1b",border:`1px solid ${k===""?"transparent":"#2e2e28"}`,color:k==="⌫"?"#c9b99a":"#e8e2d6",padding:"16px",borderRadius:10,fontSize:18,fontFamily:"'Jost',sans-serif",cursor:k===""?"default":"pointer",fontWeight:k==="⌫"?700:400}}>
                {k}
              </button>
            ))}
          </div>

          <button onClick={handleLogin} disabled={pinInput.length<4||pinLoading}
            style={{width:"100%",background:pinInput.length===4?"#c9b99a":"#1e1e1b",color:pinInput.length===4?"#0c0c0b":"#555",border:"none",padding:"13px",borderRadius:10,cursor:pinInput.length===4?"pointer":"default",fontWeight:700,fontSize:14,fontFamily:"'Jost',sans-serif",transition:"all .2s"}}>
            {pinLoading?"Checking...":"Sign In →"}
          </button>

          {pinError&&<div style={{color:"#f87171",fontSize:12,textAlign:"center",marginTop:12}}>{pinError}</div>}
        </div>

        <div style={{textAlign:"center",marginTop:20,color:"#333",fontSize:11,letterSpacing:1}}>
          Each staff member has a unique 4-digit PIN
        </div>
      </div>
    </div>
  );

  // ══════════════════════════════════════════════════════════════════════
  // MAIN APP (logged in)
  // ══════════════════════════════════════════════════════════════════════
  return (
    <div style={{background:"#0c0c0b",minHeight:"100vh",color:"#e8e2d6",fontFamily:"'Jost',sans-serif"}}>
      <style>{css}</style>

      {/* HEADER */}
      <div style={{position:"sticky",top:0,zIndex:50,background:"#0c0c0bdd",backdropFilter:"blur(12px)",borderBottom:"1px solid #252520",padding:"12px 16px"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:isManager?8:0}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:18,color:"#c9b99a"}}>⬡</span>
            <div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,letterSpacing:3,fontWeight:600}}>ELEVATE</div>
              <div style={{fontSize:8,letterSpacing:2,color:"#555048",textTransform:"uppercase"}}>Staff Excellence</div>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{textAlign:"right"}}>
              <div style={{fontSize:12,fontWeight:500}}>{currentUser.name}</div>
              <div style={{fontSize:9,color:isManager?"#c9b99a":"#555",letterSpacing:1,textTransform:"uppercase"}}>{isManager?"Manager":"Staff"}</div>
            </div>
            <button onClick={handleLogout} style={{background:"none",border:"1px solid #2e2e28",color:"#555",padding:"5px 10px",borderRadius:6,cursor:"pointer",fontSize:10,letterSpacing:1,fontFamily:"'Jost',sans-serif"}}>Out</button>
          </div>
        </div>

        {/* Nav — manager sees more tabs */}
        {isManager && (
          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
            {[["dashboard","Overview"],["report","Report"],["leaderboard","Board"]].map(([pg,lbl])=>(
              <button key={pg} onClick={()=>nav(pg)} style={{background:V===pg?"#c9b99a0f":"transparent",border:`1px solid ${V===pg?"#c9b99a":"#2e2e28"}`,color:V===pg?"#c9b99a":"#555048",padding:"5px 10px",borderRadius:4,fontSize:9,letterSpacing:2,textTransform:"uppercase",fontFamily:"'Jost',sans-serif",cursor:"pointer"}}>{lbl}</button>
            ))}
          </div>
        )}
      </div>

      <div style={{maxWidth:680,margin:"0 auto",padding:"22px 14px 80px"}}>

        {/* ══ STAFF: DAILY SELF-SCORING ══ */}
        {!isManager && V==="dashboard" && (
          <div style={{animation:"fadeUp .3s ease"}}>
            {(() => {
              const todayRow = getTodayRow(currentUser.id);
              const done = todayRow !== null;
              const score = todayRow?.score ?? null;
              const cfg = getStatus(score) ? STATUS_CONFIG[getStatus(score)] : null;
              const badge = getBadge(score??0);
              const total = getTotalPoints(currentUser.id);
              const level = getLevel(total);

              return <>
                <div style={{marginBottom:22}}>
                  <div style={{display:"inline-block",background:"#c9b99a14",color:"#c9b99a",fontSize:9,letterSpacing:3,padding:"4px 12px",borderRadius:20,marginBottom:10,textTransform:"uppercase"}}>
                    {new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}
                  </div>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:26,fontWeight:400,letterSpacing:1,marginBottom:4}}>Good day, {currentUser.name} 👋</div>
                  <div style={{color:"#555048",fontSize:12,fontWeight:300}}>{done?"Your score has been submitted for today.":"Complete your self-assessment below."}</div>
                </div>

                {/* Today's status card */}
                {done && (
                  <div style={{background:"#141412",border:`1px solid ${cfg?cfg.border:"#252520"}`,borderRadius:14,padding:20,marginBottom:20}}>
                    {todayRow.overridden && (
                      <div style={{background:"#c9b99a14",border:"1px solid #c9b99a33",borderRadius:8,padding:"8px 12px",marginBottom:14,fontSize:11,color:"#c9b99a"}}>
                        ✎ Score overridden by manager{todayRow.override_note?`: "${todayRow.override_note}"`:""}
                      </div>
                    )}
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                      <div>
                        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:52,fontWeight:300,lineHeight:1,color:cfg?cfg.color:"#e8e2d6"}}>{score}</div>
                        <div style={{fontSize:10,color:"#555",letterSpacing:1,textTransform:"uppercase",marginTop:2}}>out of 120</div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:28}}>{badge.icon}</div>
                        <div style={{fontSize:11,fontWeight:700,color:badge.color,letterSpacing:1}}>{badge.label}</div>
                      </div>
                    </div>
                    {cfg&&<div style={{background:cfg.bg,border:`1px solid ${cfg.border}`,borderRadius:10,padding:"12px 14px",marginBottom:14}}>
                      <div style={{fontSize:13,fontWeight:700,color:cfg.color,marginBottom:3}}>{cfg.icon} {cfg.label}</div>
                      <div style={{fontSize:11,color:cfg.color,opacity:.75,fontWeight:300}}>{cfg.desc}</div>
                    </div>}
                    <div style={{height:3,background:"#1e1e1b",borderRadius:2,overflow:"hidden",marginBottom:14}}>
                      <div style={{height:"100%",width:`${(score/120)*100}%`,background:cfg?cfg.color:badge.color,borderRadius:2}}/>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#555"}}>
                      <span>Total: <strong style={{color:"#e8e2d6"}}>{total} pts</strong></span>
                      <span>Level: <strong style={{color:"#e8e2d6"}}>{level.label}</strong></span>
                    </div>
                  </div>
                )}

                {/* Scoring form */}
                {!done && (
                  <>
                    {/* Live hint */}
                    <div style={{marginBottom:14,padding:"10px 14px",borderRadius:10,background:liveScore>=INCENTIVE_MIN?"#4ade8018":liveScore>0&&liveScore<WARNING_MAX?"#f8717118":"#1e1e1b",border:`1px solid ${liveScore>=INCENTIVE_MIN?"#4ade8044":liveScore>0&&liveScore<WARNING_MAX?"#f8717144":"#2e2e28"}`,fontSize:12,color:liveScore>=INCENTIVE_MIN?"#4ade80":liveScore>0&&liveScore<WARNING_MAX?"#f87171":"#555",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <span>
                        {liveScore>=INCENTIVE_MIN?"🌟 Incentive threshold reached!":
                         liveScore>0&&liveScore<WARNING_MAX?`⚠️ Below warning level (${WARNING_MAX})`:
                         liveScore===0?"Check items to begin...":
                         `${INCENTIVE_MIN-liveScore} more pts for incentive`}
                      </span>
                      <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:300,color:liveScore>=INCENTIVE_MIN?"#4ade80":liveScore>0&&liveScore<WARNING_MAX?"#f87171":"#888"}}>{liveScore}<span style={{fontSize:12,color:"#555"}}>/120</span></span>
                    </div>

                    <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:18}}>
                      {CATEGORIES.map(cat=>{
                        const catDone=cat.items.filter((_,i)=>checks[`${cat.id}-${i}`]).length;
                        return <div key={cat.id} style={{background:"#141412",border:"1px solid #252520",borderRadius:10,overflow:"hidden"}}>
                          <div style={{display:"flex",alignItems:"center",gap:10,padding:"11px 14px",background:`${cat.color}18`}}>
                            <span style={{color:cat.color,fontSize:14}}>{cat.icon}</span>
                            <span style={{fontSize:11,fontWeight:500,letterSpacing:.5,flex:1}}>{cat.label}</span>
                            <span style={{fontSize:10,color:"#555"}}>{catDone}/{cat.items.length}</span>
                          </div>
                          {cat.items.map((item,i)=>{
                            const key=`${cat.id}-${i}`; const checked=!!checks[key];
                            return <div key={i} onClick={()=>toggle(cat.id,i)} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",cursor:"pointer",borderTop:"1px solid #1e1e1b"}}>
                              <div style={{width:18,height:18,border:`1.5px solid ${checked?cat.color:"#2e2e28"}`,borderRadius:4,background:checked?cat.color:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                                {checked&&<span style={{fontSize:11,color:"#0c0c0b",fontWeight:900}}>✓</span>}
                              </div>
                              <span style={{fontSize:12,color:checked?"#e8e2d6":"#777",fontWeight:300}}>{item}</span>
                            </div>;
                          })}
                        </div>;
                      })}
                    </div>

                    <div style={{background:"#141412",border:"1px solid #252520",borderRadius:10,padding:"14px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div style={{fontSize:13,color:"#888"}}><strong>{liveScore}</strong> pts · {liveBadge.icon} {liveBadge.label}</div>
                      <button onClick={submitScore} style={{background:"#c9b99a",color:"#0c0c0b",border:"none",padding:"11px 22px",borderRadius:8,cursor:"pointer",fontWeight:700,fontSize:13,letterSpacing:1,fontFamily:"'Jost',sans-serif"}}>Submit →</button>
                    </div>
                  </>
                )}
              </>;
            })()}
          </div>
        )}

        {/* ══ STAFF: RESULT ══ */}
        {!isManager && V==="result" && currentUser && (
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",paddingTop:16,animation:"fadeUp .3s ease"}}>
            <div style={{background:"#141412",border:`1px solid ${resultCfg?resultCfg.border:"#2e2e28"}`,borderRadius:20,padding:"36px 26px",textAlign:"center",maxWidth:360,width:"100%",position:"relative",overflow:"hidden"}}>
              <div style={{position:"absolute",inset:0,background:`radial-gradient(ellipse at 50% 0%,${resultCfg?resultCfg.bg:"#c9b99a14"} 0%,transparent 65%)`,pointerEvents:"none"}}/>
              <div style={{fontSize:50,marginBottom:8,animation:"popIn .4s cubic-bezier(.34,1.56,.64,1)"}}>{resultBadge.icon}</div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:68,fontWeight:300,lineHeight:1,color:resultCfg?resultCfg.color:"#e8e2d6"}}>{animScore}</div>
              <div style={{color:"#555",fontSize:12,marginBottom:10}}>out of 120 points</div>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:4,textTransform:"uppercase",color:resultBadge.color,marginBottom:16}}>{resultBadge.label} Level</div>
              <div style={{fontSize:18,fontWeight:500,marginBottom:14}}>{currentUser.name}</div>
              {resultCfg&&<div style={{background:resultCfg.bg,border:`1px solid ${resultCfg.border}`,borderRadius:12,padding:"12px 14px",marginBottom:16,textAlign:"left"}}>
                <div style={{fontSize:13,fontWeight:700,color:resultCfg.color,marginBottom:4}}>{resultCfg.icon} {resultCfg.label}</div>
                <div style={{fontSize:12,color:resultCfg.color,opacity:.75,fontWeight:300}}>{resultCfg.desc}</div>
              </div>}
              <div style={{color:"#555",fontSize:12,marginBottom:24}}>
                Total: <strong>{getTotalPoints(currentUser.id)}</strong> pts · <strong>{getLevel(getTotalPoints(currentUser.id)).label}</strong>
              </div>
              <button onClick={()=>nav("dashboard")} style={{background:"#c9b99a",color:"#0c0c0b",border:"none",padding:"12px 28px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:700,fontFamily:"'Jost',sans-serif"}}>
                View My Score →
              </button>
            </div>
          </div>
        )}

        {/* ══ MANAGER: OVERVIEW DASHBOARD ══ */}
        {isManager && V==="dashboard" && (
          <div style={{animation:"fadeUp .3s ease"}}>
            <div style={{marginBottom:20}}>
              <div style={{display:"inline-block",background:"#c9b99a14",color:"#c9b99a",fontSize:9,letterSpacing:3,padding:"4px 12px",borderRadius:20,marginBottom:10,textTransform:"uppercase"}}>
                {new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}
              </div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:26,fontWeight:400,letterSpacing:1,marginBottom:4}}>Manager Overview</div>
              <div style={{color:"#555048",fontSize:12,fontWeight:300}}>Tap any staff card to override or discard their score.</div>
            </div>

            {/* Summary */}
            {(() => {
              const scored    = managerStaff.filter(s=>s.todayScore!==null).length;
              const incentive = managerStaff.filter(s=>s.status==="incentive").length;
              const warning   = managerStaff.filter(s=>s.status==="warning").length;
              return <div style={{display:"flex",gap:10,marginBottom:20}}>
                {[
                  {val:incentive, color:"#4ade80", label:"🌟 Incentives"},
                  {val:warning,   color:"#f87171", label:"⚠️ Warnings"},
                  {val:`${scored}/${managerStaff.length}`, color:"#c9b99a", label:"✓ Scored"},
                ].map((item,i)=>(
                  <div key={i} style={{flex:1,background:`${item.color}18`,border:`1px solid ${item.color}33`,borderRadius:10,padding:"10px 12px"}}>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:26,fontWeight:300,color:item.color}}>{item.val}</div>
                    <div style={{fontSize:9,color:item.color,letterSpacing:1,textTransform:"uppercase",marginTop:2}}>{item.label}</div>
                  </div>
                ))}
              </div>;
            })()}

            {loading?<Spinner/>:<div style={{display:"flex",flexDirection:"column",gap:12}}>
              {managerStaff.map(s=>{
                const done = s.todayScore!==null;
                const cfg  = s.status?STATUS_CONFIG[s.status]:null;
                return <div key={s.id} style={{background:"#141412",border:`1px solid ${done&&cfg?cfg.border:"#252520"}`,borderRadius:12,padding:16}}>
                  <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:done?14:0}}>
                    <AvatarEl s={s} size={44} bg={done?s.badge.color:undefined}/>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:500,fontSize:14}}>{s.name}</div>
                      <div style={{color:"#555048",fontSize:11,letterSpacing:1}}>{s.role} · {s.level.label}</div>
                    </div>
                    {done&&cfg?<StatusPill score={s.todayScore} small/>:<div style={{fontSize:10,color:"#444",letterSpacing:1}}>Not scored</div>}
                  </div>

                  {done&&<>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                      <div>
                        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:26,fontWeight:300,color:cfg?cfg.color:"#e8e2d6"}}>{s.todayScore}<span style={{fontSize:13,color:"#444"}}>/120</span></div>
                        <div style={{fontSize:9,color:"#555",letterSpacing:1,textTransform:"uppercase"}}>Today{s.todayRow?.overridden?" · overridden":""}</div>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                        <span style={{fontSize:20}}>{s.badge.icon}</span>
                        <span style={{fontSize:10,fontWeight:700,color:s.badge.color}}>{s.badge.label}</span>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:15,fontWeight:500}}>{s.total}</div>
                        <div style={{fontSize:9,color:"#555",letterSpacing:1,textTransform:"uppercase"}}>total pts</div>
                      </div>
                    </div>
                    <div style={{height:2,background:"#1e1e1b",borderRadius:2,overflow:"hidden",marginBottom:12}}>
                      <div style={{height:"100%",width:`${(s.todayScore/120)*100}%`,background:cfg?cfg.color:s.badge.color,borderRadius:2}}/>
                    </div>
                  </>}

                  {/* Manager actions */}
                  <div style={{display:"flex",gap:8,marginTop:done?0:4}}>
                    {done&&<button onClick={()=>{setOverrideTarget(s);setOverrideScore(String(s.todayScore));setOverrideNote("");}} style={{flex:1,background:"#c9b99a14",border:"1px solid #c9b99a33",color:"#c9b99a",padding:"8px",borderRadius:7,cursor:"pointer",fontSize:11,fontFamily:"'Jost',sans-serif",letterSpacing:.5}}>
                      ✎ Override Score
                    </button>}
                    {done&&<button onClick={()=>{ if(window.confirm(`Discard ${s.name}'s score for today?`)){setOverrideTarget(s);applyOverride("discard");}}} style={{background:"#f8717114",border:"1px solid #f8717133",color:"#f87171",padding:"8px 12px",borderRadius:7,cursor:"pointer",fontSize:11,fontFamily:"'Jost',sans-serif"}}>
                      ✕ Discard
                    </button>}
                    {!done&&<div style={{fontSize:11,color:"#333",padding:"8px 0"}}>Waiting for staff to submit...</div>}
                  </div>
                </div>;
              })}
            </div>}
          </div>
        )}

        {/* ══ MANAGER: REPORT ══ */}
        {isManager && V==="report" && (
          <div style={{animation:"fadeUp .3s ease"}}>
            <div style={{marginBottom:20}}>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:26,fontWeight:400,letterSpacing:1,marginBottom:4}}>Performance Report</div>
              <div style={{color:"#555048",fontSize:12,fontWeight:300}}>Incentives & warnings by date.</div>
            </div>

            <div style={{marginBottom:16}}>
              <div style={{fontSize:9,letterSpacing:2,color:"#555",textTransform:"uppercase",marginBottom:8}}>Select Date</div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <button onClick={()=>setReportDate(today)} style={{background:reportDate===today?"#c9b99a":"#141412",border:`1px solid ${reportDate===today?"#c9b99a":"#2e2e28"}`,color:reportDate===today?"#0c0c0b":"#888",padding:"7px 14px",borderRadius:20,cursor:"pointer",fontSize:11,fontFamily:"'Jost',sans-serif"}}>Today</button>
                {allDates.filter(d=>d!==today).slice(0,7).map(d=>(
                  <button key={d} onClick={()=>setReportDate(d)} style={{background:reportDate===d?"#c9b99a":"#141412",border:`1px solid ${reportDate===d?"#c9b99a":"#2e2e28"}`,color:reportDate===d?"#0c0c0b":"#888",padding:"7px 14px",borderRadius:20,cursor:"pointer",fontSize:11,fontFamily:"'Jost',sans-serif"}}>{fmtDate(d)}</button>
                ))}
              </div>
            </div>

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:18}}>
              {[
                {val:reportData.filter(s=>s.status==="incentive").length, color:"#4ade80", label:"🌟 Incentives"},
                {val:reportData.filter(s=>s.status==="warning").length,   color:"#f87171", label:"⚠️ Warnings"},
                {val:`${reportData.filter(s=>s.score!==null).length}/${reportData.length}`, color:"#c9b99a", label:"✓ Scored"},
              ].map((item,i)=>(
                <div key={i} style={{background:`${item.color}18`,border:`1px solid ${item.color}33`,borderRadius:10,padding:"12px 12px"}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:28,fontWeight:300,color:item.color}}>{item.val}</div>
                  <div style={{fontSize:9,color:item.color,letterSpacing:1,textTransform:"uppercase",marginTop:2}}>{item.label}</div>
                </div>
              ))}
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:20}}>
              {reportData.map(s=>{
                const cfg=s.status?STATUS_CONFIG[s.status]:null;
                const notScored=s.score===null;
                return <div key={s.id} style={{background:"#141412",border:`1px solid ${cfg?cfg.border:"#252520"}`,borderRadius:12,padding:16,opacity:notScored?.55:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:cfg&&!notScored?12:0}}>
                    <AvatarEl s={s} size={42} bg={!notScored&&cfg?cfg.color:undefined}/>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:500,fontSize:14}}>{s.name}</div>
                      <div style={{color:"#555",fontSize:11,marginTop:2}}>{s.role}{s.scoreRow?.overridden?" · manager override":""}</div>
                    </div>
                    <div style={{textAlign:"right"}}>
                      {notScored
                        ?<div style={{fontSize:11,color:"#444"}}>Not scored</div>
                        :<>
                          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:300,color:cfg?cfg.color:"#e8e2d6"}}>{s.score}<span style={{fontSize:11,color:"#555"}}>/120</span></div>
                          <div style={{fontSize:10,color:"#555"}}>{s.badge.icon} {s.badge.label}</div>
                        </>
                      }
                    </div>
                  </div>
                  {cfg&&!notScored&&<div style={{background:cfg.bg,border:`1px solid ${cfg.border}`,borderRadius:8,padding:"8px 12px",display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:14}}>{cfg.icon}</span>
                    <div>
                      <div style={{fontSize:11,fontWeight:700,color:cfg.color}}>{cfg.label}</div>
                      <div style={{fontSize:10,color:cfg.color,opacity:.7,fontWeight:300}}>{cfg.desc}</div>
                    </div>
                  </div>}
                  {s.scoreRow?.override_note&&<div style={{marginTop:8,fontSize:11,color:"#c9b99a",fontStyle:"italic"}}>Note: "{s.scoreRow.override_note}"</div>}
                </div>;
              })}
            </div>

            <div style={{background:"#141412",border:"1px solid #252520",borderRadius:10,padding:14}}>
              <div style={{fontSize:9,letterSpacing:3,color:"#555",textTransform:"uppercase",marginBottom:10}}>Rules</div>
              <div style={{display:"flex",flexDirection:"column",gap:5}}>
                <div style={{fontSize:12,color:"#4ade80"}}>🌟 <strong>{INCENTIVE_MIN}+</strong> / 120 → Incentive earned</div>
                <div style={{fontSize:12,color:"#f87171"}}>⚠️ Below <strong>{WARNING_MAX}</strong> / 120 → Performance warning</div>
                <div style={{fontSize:12,color:"#c9b99a"}}>✓ <strong>{WARNING_MAX}–{INCENTIVE_MIN-1}</strong> → Meets standard</div>
              </div>
            </div>
          </div>
        )}

        {/* ══ MANAGER: LEADERBOARD ══ */}
        {isManager && V==="leaderboard" && (
          <div style={{animation:"fadeUp .3s ease"}}>
            <div style={{marginBottom:20}}>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:26,fontWeight:400,letterSpacing:1,marginBottom:4}}>Leaderboard</div>
              <div style={{color:"#555048",fontSize:12,fontWeight:300}}>All-time rankings based on total accumulated points.</div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {managerStaff.sort((a,b)=>b.total-a.total).map((s,i)=>{
                const cfg=s.status?STATUS_CONFIG[s.status]:null;
                return <div key={s.id} style={{background:i===0?"#1a1916":"#141412",border:`1px solid ${i===0?"#c9b99a33":"#252520"}`,borderRadius:10,padding:"13px 14px",position:"relative",overflow:"hidden",display:"flex",alignItems:"center",gap:12}}>
                  <div style={{fontSize:10,color:"#555",width:20,textAlign:"center",fontWeight:700}}>#{i+1}</div>
                  <AvatarEl s={s} size={38} bg={s.todayScore>0?s.badge.color:undefined}/>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:500,fontSize:14}}>{s.name}</div>
                    <div style={{color:"#555",fontSize:11}}>{s.role} · {s.level.label}</div>
                  </div>
                  <div style={{textAlign:"right",marginRight:6}}>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:300,color:cfg?cfg.color:"#e8e2d6"}}>{s.todayScore??<span style={{color:"#444",fontSize:13}}>—</span>}<span style={{fontSize:10,color:"#555"}}>/120</span></div>
                    <div style={{fontSize:10,color:"#555"}}>{s.total} total pts</div>
                  </div>
                  {s.status&&<span style={{fontSize:18}}>{STATUS_CONFIG[s.status].icon}</span>}
                  <div style={{position:"absolute",bottom:0,left:0,right:0,height:2,background:"#1a1a17"}}>
                    <div style={{height:"100%",width:`${((s.todayScore??0)/120)*100}%`,background:cfg?cfg.color:s.badge.color}}/>
                  </div>
                </div>;
              })}
            </div>
          </div>
        )}

      </div>

      {/* ══ OVERRIDE MODAL ══ */}
      {overrideTarget&&!overrideLoading&&(
        <div onClick={e=>e.target===e.currentTarget&&setOverrideTarget(null)} style={{position:"fixed",inset:0,background:"#0c0c0bcc",backdropFilter:"blur(8px)",zIndex:200,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#1a1a17",borderTop:"1px solid #2e2e28",borderRadius:"16px 16px 0 0",padding:"24px 20px 36px",width:"100%",maxWidth:500,animation:"slideUp .3s ease"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:400}}>Override Score — {overrideTarget.name}</div>
              <button onClick={()=>setOverrideTarget(null)} style={{background:"none",border:"none",color:"#555",fontSize:20,cursor:"pointer",lineHeight:1}}>✕</button>
            </div>
            <div style={{marginBottom:16}}>
              <div style={{fontSize:9,letterSpacing:2,color:"#555",textTransform:"uppercase",marginBottom:8}}>New Score (0–120)</div>
              <input type="number" min="0" max="120" value={overrideScore} onChange={e=>setOverrideScore(e.target.value)}
                style={{width:"100%",background:"#252520",border:"1px solid #2e2e28",color:"#e8e2d6",padding:"11px 14px",borderRadius:8,fontFamily:"'Jost',sans-serif",fontSize:18,outline:"none"}}/>
              {overrideScore&&<div style={{marginTop:6,fontSize:11,color:getStatus(parseInt(overrideScore))?STATUS_CONFIG[getStatus(parseInt(overrideScore))].color:"#555"}}>
                {getStatus(parseInt(overrideScore))?`${STATUS_CONFIG[getStatus(parseInt(overrideScore))].icon} ${STATUS_CONFIG[getStatus(parseInt(overrideScore))].label}`:""}
              </div>}
            </div>
            <div style={{marginBottom:22}}>
              <div style={{fontSize:9,letterSpacing:2,color:"#555",textTransform:"uppercase",marginBottom:8}}>Note (optional)</div>
              <input type="text" value={overrideNote} onChange={e=>setOverrideNote(e.target.value)} placeholder="Reason for override..."
                style={{width:"100%",background:"#252520",border:"1px solid #2e2e28",color:"#e8e2d6",padding:"11px 14px",borderRadius:8,fontFamily:"'Jost',sans-serif",fontSize:13,outline:"none"}}/>
            </div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setOverrideTarget(null)} style={{flex:1,background:"none",border:"1px solid #2e2e28",color:"#777",padding:"12px",borderRadius:8,cursor:"pointer",fontSize:13,fontFamily:"'Jost',sans-serif"}}>Cancel</button>
              <button onClick={()=>applyOverride("override")} style={{flex:2,background:"#c9b99a",color:"#0c0c0b",border:"none",padding:"12px",borderRadius:8,cursor:"pointer",fontWeight:700,fontSize:13,fontFamily:"'Jost',sans-serif"}}>Apply Override</button>
            </div>
          </div>
        </div>
      )}
      {overrideLoading&&<div style={{position:"fixed",inset:0,background:"#0c0c0baa",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center"}}><Spinner/></div>}
    </div>
  );
}

