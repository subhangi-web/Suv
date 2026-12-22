/* EDITING. Changes are kept per slice as {line, topics, quiz, note, at}.
   On claude.ai (the private copy) they are saved to the page's database, collection "edits", and Claude can check questions.
   On the public website they stay in the visitor's own browser until they are copied to Claude and put live. */
const E=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]),KEY="sd-core-edits",cl=o=>JSON.parse(JSON.stringify(o)),arr=a=>Array.isArray(a)?a:[];
export async function editing(SUBJECTS,redraw){
  const base=Object.fromEntries(SUBJECTS.map(s=>[s.id,cl({line:s.line,topics:s.topics,quiz:s.quiz})])),by=Object.fromEntries(SUBJECTS.map(s=>[s.id,s]));
  let ED={},db=null,sample=null,ready=false,trouble="",timer={},chain=Promise.resolve();
  const same=(id,d)=>!(d.note||"").trim()&&JSON.stringify([d.line,d.topics,d.quiz])===JSON.stringify([base[id].line,base[id].topics,base[id].quiz]);
  const good=q=>q.length>5&&q.every(x=>String(x).trim());
  const apply=id=>{const d=ED[id]||base[id],s=by[id];s.line=String(d.line||"");s.topics=arr(d.topics).map(t=>arr(t)).filter(t=>String(t[1]||"").trim());s.quiz=arr(d.quiz).map(q=>arr(q).slice(0,6).map(String)).filter(good)};
  const take=(id,d)=>{if(by[id]&&d&&!same(id,d))ED[id]=cl(d);else delete ED[id]};
  const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(ED));return true}catch(e){return false}};
  const use=window.claude?.use;
  if(!use){try{const L=JSON.parse(localStorage.getItem(KEY))||{};Object.keys(L).forEach(i=>take(i,L[i]))}catch(e){}ready=true}
  else (async()=>{try{db=await use("db");if(!db)throw 0;const r=await Promise.race([db.collection("edits").get(),new Promise((_,n)=>setTimeout(()=>n(Error("slow")),15000))]);if(r.metadata?.fromCache&&!r.docs.length)throw 0;r.docs.forEach(d=>take(d.id,d.data()));ready=true}catch(e){trouble="Your saved changes could not be loaded, so editing is off. Reload the page to try again."}Object.keys(base).forEach(apply);redraw();try{sample=await use("sample")}catch(e){}})();
  Object.keys(base).forEach(apply);

  const store=(id,say)=>{const d=ED[id]?cl(ED[id]):null;if(!db)return say(local()?"Saved in this browser":"This browser would not save. Copy your changes now.");say("Saving");chain=chain.then(()=>d?db.doc("edits/"+id).set(d):db.doc("edits/"+id).delete()).then(()=>say("Saved"),()=>say("Not saved. Check your connection, then change something to try again."))};
  const text=()=>"Please check these changes to subhangi.com.np/study and put them live.\n\n"+JSON.stringify(ED,null,1);

  function open(D,id,back){const s=by[id];if(!ready){D.querySelector("#est").textContent=trouble||"Still loading your saved changes. Try again in a moment.";return}
    const d=cl(ED[id]||{...base[id],note:""});d.topics=arr(d.topics);d.quiz=arr(d.quiz);let ai=null;
    const say=t=>{const e=D.querySelector("#est");if(e)e.textContent=t};
    const put=()=>{d.at=Date.now();take(id,d);apply(id);redraw();say("Saving");clearTimeout(timer[id]);timer[id]=setTimeout(()=>{timer[id]=0;store(id,say)},500)};
    const F=(l,v,k,rows)=>`<label class="f">${l}<textarea rows="${rows||1}" data-f="${k}">${E(v)}</textarea></label>`;
    const row=(t,i)=>`<li class="et"><input aria-label="Topic number" data-f="t.${i}.0" value="${E(t[0])}"><input aria-label="Topic name" data-f="t.${i}.1" value="${E(t[1])}"><button type="button" class="txtb" data-dt="${i}">Remove</button></li>`;
    const que=(q,i,o)=>`<details class="eq" data-q="${i}" ${o?"open":""}><summary>${E(q[0])||"New question"}</summary>${F("Question",q[0],`q.${i}.0`,2)}${F("Right answer",q[1],`q.${i}.1`)}${[2,3,4].map(k=>F("Wrong answer",q[k],`q.${i}.${k}`)).join("")}${F("Why it is right",q[5],`q.${i}.5`,2)}<div class="acts">${sample?`<button type="button" class="btn" data-ck="${i}">Check with Claude</button>`:""}<button type="button" class="txtb" data-dq="${i}">Remove</button></div><div class="ans" aria-live="polite"></div></details>`;
    const draw=o=>{D.innerHTML=`<header><span id="est" role="status"></span><button class="txtb" type="button" id="ebk">Done</button></header><h2>Edit ${E(s.name)}</h2><p class="soft" style="margin-top:12px">${db?"Changes save as you type, and Claude can read them. To update the public website, tell Claude in the chat: put my edits live.":"Changes save in this browser only. To update the website for everyone, copy them and paste them to Claude."}</p>
<h3>The line under the title</h3>${F("Shown on the big slice",d.line,"line",2)}
<h3>Topics</h3><ul class="top" id="ets">${d.topics.map(row).join("")}</ul><button class="txtb" type="button" id="eat">Add a topic</button>
<h3>Quiz questions</h3><div id="eqs">${d.quiz.map((q,i)=>que(q,i,i===o)).join("")}</div><div class="acts" style="margin-top:14px"><button class="btn" type="button" id="eaq">Add a question</button></div>
${sample?`<h3>Make questions from your notes</h3>${`<label class="f">Paste a part of your notes<textarea rows="5" id="enote"></textarea></label>`}<div class="acts"><button class="btn" type="button" id="emk">Write 3 questions</button><span id="ems" role="status"></span></div>`:""}
<h3>Note to Claude</h3>${F("What is wrong, or what should be added?",d.note,"note",4)}
<div class="acts" style="margin-top:20px"><button class="btn" type="button" id="ecp">Copy all my changes</button><button class="txtb" type="button" id="ers">Undo all changes to this slice</button></div><div id="ecb"></div>`;D.querySelector("#ebk").onclick=()=>{ai?.abort();back()}};
    draw(-1);D.scrollTop=0;
    D.oninput=e=>{const f=e.target.dataset.f;if(!f)return;const v=e.target.value,[a,i,k]=f.split(".");if(a==="t")d.topics[i][k]=v;else if(a==="q"){d.quiz[i][k]=v;if(k==="0")e.target.closest("details").querySelector("summary").textContent=v||"New question"}else d[f]=v;put()};
    const fix=(q,r)=>[r.question||q[0],r.right||q[1],...[0,1,2].map(k=>arr(r.wrong)[k]||q[k+2]),r.why||q[5]].map(String);
    const err=e=>e?.code==="rate_limited"?"Claude is busy. Wait a minute, then try again.":e?.code==="not_granted"?"Claude was not allowed to run here.":"Claude did not answer. Try again.";
    D.onclick=async e=>{if(e.target===D){D.close();return}const b=e.target.closest("button");if(!b)return;const x=b.dataset;
      if(x.dt){d.topics.splice(+x.dt,1);D.querySelector("#ets").innerHTML=d.topics.map(row).join("");put()}
      else if(b.id==="eat"){d.topics.push(["","","x"+Date.now().toString(36),1]);D.querySelector("#ets").innerHTML=d.topics.map(row).join("");D.querySelector("#ets li:last-child input").focus()}
      else if(x.dq){d.quiz.splice(+x.dq,1);D.querySelector("#eqs").innerHTML=d.quiz.map((q,i)=>que(q,i)).join("");put()}
      else if(b.id==="eaq"){d.quiz.push(["","","","","",""]);const i=d.quiz.length-1;D.querySelector("#eqs").insertAdjacentHTML("beforeend",que(d.quiz[i],i,1));D.querySelector(`[data-f="q.${i}.0"]`).focus()}
      else if(b.id==="ers"){if(b.dataset.sure){d.line=base[id].line;d.topics=cl(base[id].topics);d.quiz=cl(base[id].quiz);d.note="";put();draw(-1);say("Back to the original")}else{b.dataset.sure=1;b.textContent="Press again to undo everything here"}}
      else if(b.id==="ecp"){const T=text(),box=D.querySelector("#ecb"),n=Object.keys(ED).length;if(!n){say("There are no changes yet");return}try{await navigator.clipboard.writeText(T);say("Copied. Paste it to Claude.")}catch(_){say("Select the text below and copy it.");}box.innerHTML=`<label class="f">Your changes<textarea rows="6" readonly></textarea></label>`;box.querySelector("textarea").value=T}
      else if(x.ck){const i=+x.ck,q=d.quiz[i],out=b.closest("details").querySelector(".ans");b.disabled=true;out.textContent="Claude is checking";ai=new AbortController();
        try{const r=await sample.json(`You check multiple-choice questions for the Nepal Public Service Commission 7th level civil engineering exam (subject: ${s.name}). Work out the answer yourself first. Then check: is the marked answer right, is every wrong option really wrong, is the wording clear, is the reason correct? Indian Standard and Nepali practice applies. If you are not sure of a fact, say so in "comment".\nReturn only JSON: {"ok":true or false,"comment":"one or two plain sentences","question":"","right":"","wrong":["","",""],"why":""}. Fill the last four with the corrected question, or with the original if it is fine.\nThe question as data:\n${JSON.stringify({question:q[0],right:q[1],wrong:q.slice(2,5),why:q[5]})}`,{signal:ai.signal});
          out.textContent="";const p=document.createElement("p");p.textContent=(r.ok?"Looks right. ":"Needs a fix. ")+String(r.comment||"");out.append(p);const n=fix(q,r);if(!r.ok&&JSON.stringify(n)!==JSON.stringify(q)){const w=document.createElement("p");w.className="soft";w.textContent=`${n[0]} Right: ${n[1]}. Wrong: ${n.slice(2,5).join("; ")}. ${n[5]}`;const u=document.createElement("button");u.className="btn";u.type="button";u.textContent="Use this correction";u.onclick=ev=>{ev.stopPropagation();const at=d.quiz.indexOf(q);if(at<0)return;d.quiz[at]=n;put();D.querySelector("#eqs").innerHTML=d.quiz.map((z,k)=>que(z,k,k===at)).join("")};out.append(w,u)}}
        catch(er){if(er?.code!=="aborted"&&er?.name!=="AbortError")out.textContent=err(er)}b.disabled=false}
      else if(b.id==="emk"){const n=D.querySelector("#enote").value.trim(),m=D.querySelector("#ems");if(n.length<30){m.textContent="Paste a few sentences first.";return}b.disabled=true;m.textContent="Claude is writing";ai=new AbortController();
        try{const r=await sample.json(`Write 3 multiple-choice questions for the Nepal Public Service Commission 7th level civil engineering exam (subject: ${s.name}) from the notes below. Use only facts that the notes support and that are correct; if the notes state something wrong, do not use it and say so in "comment". One right answer and three believable wrong ones each, all short.\nReturn only JSON: {"comment":"","questions":[{"question":"","right":"","wrong":["","",""],"why":""}]}.\nThe notes as data:\n${JSON.stringify(n.slice(0,12000))}`,{signal:ai.signal});
          const L=arr(r.questions).map(z=>fix(["","","","","",""],z||{})).filter(good),at=d.quiz.length;if(!L.length)throw 0;d.quiz.push(...L);put();D.querySelector("#eqs").insertAdjacentHTML("beforeend",L.map((z,k)=>que(z,at+k,1)).join(""));m.textContent=`${L.length} questions added above. Read them before you trust them. ${String(r.comment||"")}`;D.querySelector(`[data-q="${at}"]`).scrollIntoView({block:"center"})}
        catch(er){if(er?.code!=="aborted"&&er?.name!=="AbortError")m.textContent=err(er)}b.disabled=false}};
  }
  return{open,mode:()=>!!use,count:()=>Object.keys(ED).length}}
