"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

type Athlete = { id: string; name: string; photo_url: string | null; seed: number; active: boolean };
type Score = { athlete_id: string; round: number; score: number; qualified: boolean };
type User = { lineUserId: string; displayName: string; pictureUrl?: string; isAdmin: boolean } | null;
export default function ContestApp({ initialAthletes, initialScores, predictionsCount, setupError, user }: { initialAthletes: Athlete[]; initialScores: Score[]; predictionsCount: number; setupError: string; user: User }) {
  const [athletes, setAthletes] = useState(initialAthletes), [scores, setScores] = useState(initialScores);
  const [round, setRound] = useState(1), [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState(predictionsCount), [notice, setNotice] = useState(""), [wheel, setWheel] = useState(false);
  const [winner, setWinner] = useState(""), [spinning, setSpinning] = useState(false);
  const [wheelNames, setWheelNames] = useState<string[]>([]);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [adminName, setAdminName] = useState(""), [adminPhoto, setAdminPhoto] = useState("");
  const [adminScore, setAdminScore] = useState<Record<string,string>>({});
  const [saving, setSaving] = useState(false), [copiedLineId, setCopiedLineId] = useState(false);
  const maxPicks = 1;
  async function copyLineUserId() {
    if (!user?.lineUserId) return;
    try {
      await navigator.clipboard.writeText(user.lineUserId);
      setCopiedLineId(true);
      window.setTimeout(() => setCopiedLineId(false), 2200);
    } catch {
      setNotice("คัดลอกไม่ได้ กรุณาเลือกและคัดลอก LINE User ID ด้วยตนเอง");
    }
  }
  const currentScores = scores.filter(s => s.round === round);
  const ranked = useMemo(() => [...athletes].filter(a=>a.active).map(a=>({...a, score: currentScores.find(s=>s.athlete_id===a.id)?.score ?? 0})).sort((a,b)=>b.score-a.score), [athletes,currentScores]);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    const supabase = createClient(url,key);
    const channel = supabase.channel("contest-live")
      .on("postgres_changes",{event:"*",schema:"public",table:"round_scores"}, payload=>{
        setScores(old=>{ const row=payload.new as Score; if(!row?.athlete_id)return old; return [...old.filter(x=>!(x.athlete_id===row.athlete_id&&x.round===row.round)),row]; });
      })
      .on("postgres_changes",{event:"*",schema:"public",table:"athletes"},()=>{ fetch("/api/public/athletes").then(r=>r.json()).then(d=>d.athletes&&setAthletes(d.athletes)); })
      .subscribe();
    return ()=>{ supabase.removeChannel(channel); };
  }, []);
  const toggle = (id:string) => setSelected(old=>old.includes(id)?old.filter(x=>x!==id):old.length<maxPicks?[...old,id]:old);
  async function submitPrediction() {
    if (!user) { location.href="/api/auth/line"; return; }
    if (selected.length!==1) { setNotice("กรุณาเลือกผู้เข้าแข่งขันที่คิดว่าจะเป็นแชมป์ 1 คน"); return; }
    setSaving(true); setNotice("");
    try {
      const res=await fetch("/api/predictions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({round:3,athleteIds:selected})});
      const data=await res.json(); if(!res.ok) throw new Error(data.error||"บันทึกไม่สำเร็จ");
      setNotice("ส่งคำทายเรียบร้อยแล้ว"); setCount(x=>x+1); setSelected([]);
    } catch(e) { setNotice(e instanceof Error?e.message:"เกิดข้อผิดพลาด"); } finally { setSaving(false); }
  }
  async function addAthlete() {
    const res=await fetch("/api/admin/athletes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:adminName,photoUrl:adminPhoto})});
    const data=await res.json(); if(!res.ok){setNotice(data.error||"เพิ่มผู้แข่งขันไม่สำเร็จ");return;}
    setAthletes(old=>[...old,data.athlete]);setAdminName("");setAdminPhoto("");setNotice("เพิ่มผู้แข่งขันแล้ว");
  }
  async function saveScores() {
    const payload=athletes.map(a=>({athleteId:a.id,score:Number(adminScore[a.id]??scores.find(s=>s.athlete_id===a.id&&s.round===round)?.score??0)}));
    const res=await fetch("/api/admin/scores",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({round,scores:payload})});
    const data=await res.json(); if(!res.ok){setNotice(data.error||"บันทึกคะแนนไม่สำเร็จ");return;}
    setScores(data.scores);setNotice("อัปเดตคะแนนแล้ว");
  }
  async function drawWheel() {
    setSpinning(true);setWinner("");setNotice("");setWheelNames([]);
    try {
      const res=await fetch("/api/admin/draw-winner",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({round:3})});
      const data=await res.json(); if(!res.ok) throw new Error(data.error||"สุ่มไม่สำเร็จ");
      const names:string[]=Array.isArray(data.eligibleNames)?data.eligibleNames:[];
      const winnerIndex=Number(data.winnerIndex);
      if(!names.length || !Number.isInteger(winnerIndex) || winnerIndex<0 || winnerIndex>=names.length) {
        throw new Error("ข้อมูลผู้มีสิทธิ์สุ่มไม่ถูกต้อง กรุณาลองใหม่");
      }
      setWheelNames(names);
      const segment=360/names.length;
      const targetOffset=(360-((winnerIndex+0.5)*segment)%360)%360;
      // Let the wheel render at its starting angle before applying the spin target.
      window.requestAnimationFrame(()=>{
        setWheelRotation(current=>current+(6*360)+targetOffset-(current%360));
      });
      window.setTimeout(()=>{setWinner(data.winner.display_name);setSpinning(false);},5350);
    } catch(e){setNotice(e instanceof Error?e.message:"เกิดข้อผิดพลาด");setSpinning(false);}
  }
  return <main className="shell">
    <header className="topbar"><a className="brand" href="#"><span className="ball">◉</span><span><b>DANSAMRONG 32</b><small>MORNING BASKETBALL CLUB</small></span></a><div className="top-actions">{user?<><span className="user-label">{user.displayName}</span><a className="login small" href="/api/auth/logout">ออกจากระบบ</a></>:<a className="login" href="/api/auth/line">เข้าสู่ระบบด้วย LINE</a>}</div></header>
    <section className="hero"><div className="hero-copy"><span className="eyebrow">THE COMMUNITY 3-POINT CONTEST</span><h1>3PT <em>CHALLENGE</em></h1><p>ใครจะเป็นมือชู้ตสามแต้มแห่ง Basketball Dansamrong 32?</p><div className="hero-tags"><span>24 PLAYERS</span><span>3 ROUNDS</span><span>ONE CHAMPION</span></div></div><div className="hero-ball">🏀</div></section>
    <section className="stats"><div><b>24</b><span>รอบแรก</span></div><div><b>06</b><span>เข้ารอบสอง</span></div><div><b>03</b><span>รอบชิงชนะเลิศ</span></div><div><b>{count}</b><span>ผู้ร่วมทาย</span></div></section>
    {setupError&&<div className="alert">ระบบฐานข้อมูลยังไม่พร้อม: {setupError}. กรุณาตั้งค่า .env.local และรัน SQL ในโฟลเดอร์ supabase</div>}
    <nav className="round-tabs">{[1,2,3].map(n=><button key={n} className={round===n?"active":""} onClick={()=>{setRound(n);setSelected([]);setNotice("");}}><small>ROUND 0{n}</small><b>{["รอบคัดเลือก 24 → 6","รอบรองชนะเลิศ 6 → 3","รอบชิงชนะเลิศ"][n-1]}</b></button>)}</nav>
    <section className="content-grid"><div className="panel"><div className="section-head"><div><span className="eyebrow">PICK THE CHAMPION</span><h2>ทายแชมป์คนเดียว</h2></div><span className="pick-count">{selected.length}/1</span></div><p className="muted">เลือกผู้เข้าแข่งขัน 1 คนจากทั้งหมด 24 คน ที่คิดว่าจะคว้าแชมป์การแข่งขัน</p>
    <div className="athlete-grid">{athletes.filter(a=>a.active).map((a,i)=><button key={a.id} className={`athlete ${selected.includes(a.id)?"chosen":""}`} onClick={()=>toggle(a.id)}><span className="athlete-photo">{a.photo_url?<img src={a.photo_url} alt={a.name}/>:<span>🏀</span>}</span><span className="athlete-info"><small>PLAYER {String(a.seed||i+1).padStart(2,"0")}</small><b>{a.name}</b></span><span className="check">{selected.includes(a.id)?"✓":"＋"}</span></button>)}</div>
    {!athletes.length&&<div className="empty">ยังไม่มีรายชื่อผู้แข่งขัน กรุณารอผู้ดูแลเพิ่มรายชื่อ</div>}
    <button className="primary full" disabled={saving||athletes.length===0} onClick={submitPrediction}>{saving?"กำลังบันทึก...":user?"ยืนยันคำทาย":"เข้าสู่ระบบ LINE เพื่อร่วมทาย"}</button>
    <p className="fine">1 บัญชี LINE ทายแชมป์ได้เพียง 1 ครั้งตลอดการแข่งขัน · ยืนยันแล้วไม่สามารถเปลี่ยนคำตอบได้</p>{notice&&<div className="notice">{notice}</div>}</div>
    <aside className="panel live-panel"><div className="section-head"><div><span className="eyebrow">LIVE LEADERBOARD</span><h2>ตารางคะแนน</h2></div><span className="live-dot">LIVE</span></div><div className="score-list">{ranked.slice(0,8).map((a,i)=><div className="score-row" key={a.id}><span className="rank">{i+1}</span><span className="mini-photo">{a.photo_url?<img src={a.photo_url} alt=""/>:"🏀"}</span><b>{a.name}</b><strong>{a.score}</strong></div>)}</div><p className="fine">คะแนนอัปเดตแบบ Real-time เมื่อผู้ดูแลบันทึกผล</p></aside></section>
    {user?.isAdmin&&<section className="panel admin"><div className="section-head"><div><span className="eyebrow">CONTROL ROOM</span><h2>ผู้ดูแลการแข่งขัน</h2></div><span className="admin-pill">ADMIN</span></div><div className="admin-grid"><div><h3>เพิ่มผู้แข่งขัน</h3><input placeholder="ชื่อผู้แข่งขัน" value={adminName} onChange={e=>setAdminName(e.target.value)}/><input placeholder="URL รูปภาพ (https://...)" value={adminPhoto} onChange={e=>setAdminPhoto(e.target.value)}/><button className="primary" onClick={addAthlete}>＋ เพิ่มรายชื่อ</button></div><div><h3>อัปเดตคะแนน · รอบ {round}</h3><div className="score-editor">{athletes.map(a=><label key={a.id}><span>{a.name}</span><input type="number" min="0" value={adminScore[a.id]??scores.find(s=>s.athlete_id===a.id&&s.round===round)?.score??0} onChange={e=>setAdminScore(x=>({...x,[a.id]:e.target.value}))}/></label>)}</div><button className="primary" onClick={saveScores}>บันทึกคะแนนทั้งหมด</button></div></div><div className="wheel-box"><div><h3>Lucky Wheel</h3><p className="muted">สุ่มผู้โชคดีจากผู้ที่ทายแชมป์ถูกต้อง หลังจบรอบชิงชนะเลิศ</p></div><button className="wheel-button" disabled={spinning} onClick={drawWheel}>{spinning?"กำลังหมุน...":"🎡 หมุนวงล้อ"}</button>
      {wheelNames.length>0&&<div className="wheel-stage"><div className="wheel-lights" aria-hidden="true"></div><div className="wheel-pointer"><span>▼</span></div><div className="wheel-disc" style={{transform:`rotate(${wheelRotation}deg)`,background:`conic-gradient(${wheelNames.map((_,i)=>{const colors=["#18c978","#0b2116","#31e58d","#123d29","#087a43","#16231b"];return `${colors[i%colors.length]} ${i*100/wheelNames.length}% ${(i+1)*100/wheelNames.length}%`;}).join(",")})`}}>{wheelNames.map((name,i)=>{const angle=(i+.5)*360/wheelNames.length;return <span key={`${name}-${i}`} className="wheel-name" style={{transform:`translate(-50%,-50%) rotate(${angle}deg) translateY(-104px) rotate(${-angle}deg)`}}>{name}</span>})}<span className="wheel-hub"><b>3PT</b><small>LUCKY</small></span></div></div>}
      {winner&&<div className="winner">🏆 ผู้โชคดี: <b>{winner}</b></div>}</div></section>}
    <footer><b>BASKETBALL DANSAMRONG 32</b><span>PLAY HARD · SHOOT YOUR SHOT · HAVE FUN</span></footer>
  </main>;
}