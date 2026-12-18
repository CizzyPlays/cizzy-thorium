const path = location.pathname.toLowerCase();
const classId = path.includes("melee") ? "melee" : path.includes("ranger") ? "ranger" : "mage";
const storageKey = `terraria-hub-v1-${classId}`;
let gearData;
const $ = s => document.querySelector(s);
const wikiSearch = name => `https://terraria.wiki.gg/wiki/Special:Search?search=${encodeURIComponent(name)}`;
function readChecks(){try{return JSON.parse(localStorage.getItem(storageKey)||"{}")}catch{return {}}}
function writeChecks(v){localStorage.setItem(storageKey,JSON.stringify(v))}
function render(){
  const cls=gearData.classes[classId], checks=readChecks();
  document.documentElement.style.setProperty("--accent",cls.accent);
  $("#className").textContent=cls.name;
  $("#classSubtitle").textContent=cls.subtitle;
  $("#classIcon").textContent=cls.icon;
  $("#wikiGuide").href=cls.wiki;
  $("#gearStages").innerHTML="";
  let total=0,done=0;
  gearData.stages.forEach(stage=>{
    const items=stage.gear[classId]||[];
    const section=document.createElement("section");section.className="stage";section.dataset.stage=stage.id;
    const checked=items.filter(x=>checks[`${stage.id}|${x[0]}`]).length;
    total+=items.length;done+=checked;
    section.innerHTML=`<div class="stage-head"><div><h3>${stage.name}</h3><p>${stage.gate} · ${stage.note}</p></div><div class="progress">${checked}/${items.length} complete</div></div><div class="items"></div>`;
    const list=section.querySelector(".items");
    items.forEach(item=>{
      const [name,type,source,detail]=item, key=`${stage.id}|${name}`,isDone=!!checks[key];
      const row=document.createElement("label");row.className="item"+(isDone?" done":"");row.dataset.search=(name+" "+type+" "+source+" "+detail).toLowerCase();
      row.innerHTML=`<input type="checkbox" ${isDone?"checked":""} aria-label="Mark ${name} complete"><div><div class="itemname">${name}</div><div class="meta"><span class="tag kind">${type}</span><span class="tag">${source}</span></div><div class="detail">${detail}</div></div><a class="wiki-link" target="_blank" rel="noopener" href="${wikiSearch(name)}">Item info ↗</a>`;
      row.querySelector("input").addEventListener("change",e=>{
        const current=readChecks();current[key]=e.target.checked;writeChecks(current);render();
      });
      list.appendChild(row);
    });
    $("#gearStages").appendChild(section);
  });
  $("#doneCount").textContent=done;$("#totalCount").textContent=total;
  $("#percent").textContent=total?Math.round(done/total*100)+"%":"0%";
  $("#progressFill").style.width=(total?done/total*100:0)+"%";
}
function filterItems(q){
  document.querySelectorAll(".item").forEach(row=>row.hidden=!!q&&!row.dataset.search.includes(q));
  document.querySelectorAll(".stage").forEach(stage=>{stage.hidden=!Array.from(stage.querySelectorAll(".item")).some(x=>!x.hidden)});
}
$("#search").addEventListener("input",e=>filterItems(e.target.value.toLowerCase().trim()));
$("#reset").addEventListener("click",()=>{if(confirm("Clear this class checklist on this browser?")){localStorage.removeItem(storageKey);render();}});
fetch("assets/gear.json").then(r=>r.json()).then(d=>{gearData=d;render()}).catch(()=>{$("#gearStages").innerHTML='<div class="notice">Could not load gear data. Make sure you are viewing the site through GitHub Pages or a local web server, not opening the HTML file directly.</div>';});
