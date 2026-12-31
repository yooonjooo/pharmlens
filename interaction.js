'use strict';
(() => {
  const data = window.PHARMLENS_INTERACTION;
  const lab = document.querySelector('#interaction-lab');
  const discovery = document.querySelector('#lab-discovery');
  const structure = document.querySelector('#lab-structure');
  const analysis = document.querySelector('#lab-analysis');
  let canvas = document.querySelector('#pocket-canvas');
  let context = canvas.getContext('2d');
  let model = data.model;
  const colors = {hydrophobic:'#129897',hbond:'#4266d3',pi:'#c58a24'};
  const names = {hydrophobic:'Hydrophobic',hbond:'H-bond (D–A)',pi:'π-stacking (centers)'};
  let currentPhase = -1;
  let revealCount = -1;
  let showContacts = false;
  let selected = -1;
  let angleX = -.35, angleY = .5, zoom = 1;
  let dragging = null;
  const referenceCard = ref => `<article class="reference-card"><span class="reference-type">Reference inhibitor</span><img src="assets/interaction/${ref.asset}" width="480" height="240" alt="Molecular structure of ${ref.name}"><h4>${ref.name}</h4><span class="reference-pmid">PMID ${ref.pmid}</span></article>`;
  function literature() {
    const entries=[['25911606','Ivabradine','The abstract reports hERG-current inhibition for the 1a and 1a/1b channel isoforms.'],['42453393','Rilpivirine','The literature evidence identifies rilpivirine as a hERG inhibitor with a reported IC50 of 0.50 μmol/L.']];
    return `<div class="literature-query"><span>PubMed · example query</span><code>(hERG OR KCNH2) AND (inhibitor OR blocker)</code></div>
      <div class="discovery-status" id="discovery-status" role="status">Forming the literature query…</div>
      <div class="paper-cards">${entries.map(([pmid,name,evidence],i)=>`<div class="paper-slot"><article data-reveal="${i}" hidden><div class="paper-icon" aria-hidden="true">≡</div><div><span>Literature evidence · PMID ${pmid}</span><h4>${name} → hERG inhibition</h4><p>${evidence}</p><strong>Candidate ligand: ${name}</strong></div></article><div data-pending="${i}" class="discovery-placeholder"><span class="lookup-indicator" aria-hidden="true"></span><strong>${i===0?'Search the literature':'Identify another candidate'}</strong><small>${i===0?'First relevant evidence appears here.':'Additional evidence follows the first result.'}</small></div></div>`).join('')}</div>
      <div class="lab-process-strip"><span>Protein + relation</span><b aria-hidden="true">→</b><span>Relevant abstracts</span><b aria-hidden="true">→</b><span>Evidence-linked ligand names</span></div><p class="lab-note" data-after-discovery hidden>Two examples from ${data.nAbstracts} retrieved abstracts. Cards summarize the evidence associated with each candidate.</p>`;
  }
  function references() {
    return `<div class="lab-process-strip reference-process"><span>Ligand names</span><b aria-hidden="true">→</b><span>PubChem → SMILES</span><b aria-hidden="true">→</b><span>Structure checks</span><b aria-hidden="true">→</b><span>Reference preparation</span></div>
      <div class="discovery-status" id="discovery-status" role="status">Resolving the first candidate structure…</div>
      <div class="reference-grid">${data.references.map((ref,i)=>`<div class="reference-slot"><div data-reveal="${i}" hidden>${referenceCard(ref)}</div><div class="discovery-placeholder" data-pending="${i}"><span class="lookup-indicator" aria-hidden="true"></span><strong>${i===0?'Resolve the first candidate':'Next candidate'}</strong><small>${i===0?'Name → SMILES → structure check':'Waiting for the first structure.'}</small></div></div>`).join('')}<article class="reference-card query-card"><span class="reference-type">Query molecule · provided</span><img src="assets/interaction/hydroxyzine.svg" width="480" height="240" alt="Molecular structure of Hydroxyzine"><h4>Hydroxyzine</h4><span class="reference-pmid">Held separate from the reference pool</span></article></div>
      <p class="lab-note" data-after-discovery hidden>References are prepared once per target/relation and reused. The local profile contains 14 active and 15 inactive references; this reference pool includes literature-derived and dataset-derived candidates.</p>`;
  }
  const dockingCases = [...data.references.map(ref => ({name:ref.name,role:'Reference inhibitor',score:ref.score,model:ref.pose})),{name:'Hydroxyzine',role:'Query molecule',score:-7.81,model:data.model}];
  let dockCount = -1;
  function docking() {
    return `<p>Dock the reference inhibitors and query molecule into the same hERG pocket, then pass their poses to PLIP for contact comparison.</p><div class="docking-gallery">${dockingCases.map((item,i)=>`<figure class="docking-case"><figcaption><span>${item.role}</span><strong>${item.name}</strong></figcaption><div class="docking-pose"><canvas data-dock-pose="${i}" tabindex="0" role="img" aria-label="${item.name} docked in hERG. Drag or use arrow keys to rotate; plus or minus to zoom." hidden></canvas><p data-dock-wait="${i}">Waiting for docking…</p></div><div class="docking-result"><span>UniDock · kcal/mol</span><strong data-dock-score="${i}">—</strong></div></figure>`).join('')}</div><div class="docking-controls"><span>Drag any pose to rotate all views · Arrow keys to rotate · + / − to zoom</span><button type="button" data-dock-reset>Reset views</button></div><p class="lab-note">Active-reference median: −4.21 kcal/mol (14 active references). Two reference examples are shown alongside the query. Docking scores and poses are saved results; scores alone do not establish potency.</p><div class="next-analysis">Reference poses + query pose → PLIP contact analysis → reference-profile comparison</div>`;
  }
  function updateDocking(fraction) {
    const count = fraction >= .85 ? 3 : fraction >= .5 ? 2 : fraction >= .2 ? 1 : 0;
    if(count===dockCount)return;
    dockCount=count;
    analysis.querySelectorAll('[data-dock-pose]').forEach((view,i)=>{view.hidden=i>=count;});
    analysis.querySelectorAll('[data-dock-wait]').forEach((note,i)=>{note.hidden=i<count;note.textContent=i===count?'Docking '+dockingCases[i].name+'…':'Waiting for docking…';});
    analysis.querySelectorAll('[data-dock-score]').forEach((score,i)=>{score.textContent=i<count?dockingCases[i].score.toFixed(2):'—';});
    draw();
  }
  function contacts() {
    return `<span class="tool-name">PLIP · archived contact report</span><h4>Turn the pose into residue-level evidence.</h4><p>Select a contact to highlight its endpoints in the 3D pocket.</p><div class="contact-buttons">${model.contacts.map((c,i)=>`<button type="button" data-contact="${i}" aria-pressed="false"><i style="background:${colors[c.kind]}"></i><span><strong>${c.residue} · chain ${c.chain}</strong><small>${names[c.kind]}</small></span><b>${c.distance.toFixed(2)} Å</b></button>`).join('')}</div><p class="lab-note">Distances come directly from the archived PLIP report. Hydrogen-bond distances are donor–acceptor distances; π-stacking uses ring centers.</p>`;
  }
  function comparison() {
    const rows=[['TYR652','Hydrophobic',100,100],['THR623','Hydrophobic',79,67],['SER624','H-bond',71,73],['TYR652','π-stacking',71,47]];
    return `<span class="tool-name">Query ↔ reference profile</span><h4>Compare the pattern, not one isolated contact.</h4><div class="contact-matrix-wrap"><table class="contact-matrix"><thead><tr><th scope="col">Contact</th><th scope="col">Query</th><th scope="col">Active<br>n = 14</th><th scope="col">Inactive<br>n = 15</th></tr></thead><tbody>${rows.map(([res,type,a,b])=>`<tr><th scope="row">${res}<small>${type}</small></th><td><span class="match-check" aria-label="Present">✓</span></td><td><span class="frequency" style="--frequency:${a}%">${a}%</span></td><td><span class="frequency neutral" style="--frequency:${b}%">${b}%</span></td></tr>`).join('')}</tbody></table></div><p class="lab-note">Reference percentages are contact frequencies, aggregated by residue identity. Several contacts also occur in inactive references; overlap alone does not establish potency.</p><div class="relation-verdict"><span>Reported case assessment</span><strong>hERG · potent inhibitor</strong><p>Relation confidence 0.75</p></div><div class="next-analysis">Structural evidence + relation evidence → Prediction Agent</div>`;
  }
  function setPhase(phase) {
    if(currentPhase===phase)return;
    currentPhase=phase;revealCount=-1;dockCount=-1;selected=-1;showContacts=phase>=3;
    document.querySelectorAll('[data-lab-step]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.labStep)===phase)));
    structure.classList.toggle('docking-overview',phase===2);
    discovery.hidden=phase>=2;structure.hidden=phase<2;
    if(phase<2)discovery.innerHTML=phase===0?literature():references();
    else analysis.innerHTML=phase===2?docking():phase===3?contacts():comparison();
    if(phase===2)updateDocking(0);
    draw();
  }
  function updateDiscovery(fraction) {
    if(currentPhase===2){updateDocking(fraction);return;}
    if(currentPhase>1)return;
    const count=fraction>=.8?2:fraction>=.35?1:0;
    if(count===revealCount)return;
    revealCount=count;
    discovery.querySelectorAll('[data-reveal]').forEach(card=>{card.hidden=Number(card.dataset.reveal)>=count;});
    discovery.querySelectorAll('[data-pending]').forEach(card=>{card.hidden=Number(card.dataset.pending)<count;});
    discovery.querySelectorAll('[data-after-discovery]').forEach(note=>{note.hidden=count<2;});
    const status=discovery.querySelector('#discovery-status');
    if(status)status.textContent=currentPhase===0 ? ['Searching for evidence-linked candidate ligands…','1 candidate identified · reviewing the next result…','2 candidate ligands identified'][count] : ['Resolving the first candidate structure…','1 reference structure resolved · checking the next candidate…','2 reference structures resolved · ready for docking'][count];
    discovery.querySelectorAll('.reference-process>span').forEach((item,i)=>item.classList.toggle('process-complete',i<=count+(count===2?1:0)));
  }
  document.addEventListener('demo:interaction',event=>{
    lab.hidden=event.detail.step!==4;
    if(!lab.hidden){const phase=Math.min(event.detail.phase,4),changed=phase!==currentPhase;setPhase(phase);updateDiscovery(event.detail.fraction ?? 0);if(changed)requestAnimationFrame(draw);}
    else {currentPhase=-1;revealCount=-1;}
  });
  document.querySelectorAll('[data-lab-step]').forEach(button=>button.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('interaction:select',{detail:{phase:Number(button.dataset.labStep)}}))));
  const pauseReplay = () => document.dispatchEvent(new Event('interaction:pause'));
  analysis.addEventListener('click',event=>{
    const button=event.target.closest('[data-contact]');if(!button)return;
    pauseReplay();
    selected=selected===Number(button.dataset.contact)?-1:Number(button.dataset.contact);
    analysis.querySelectorAll('[data-contact]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.contact)===selected)));
    draw();
  });
  // Smooth-shaded backbone ribbon mesh, derived from the receptor coordinates.
  const surface = window.PHARMLENS_CARTOON;
  const surfaceCanvas = document.createElement('canvas');
  const surfaceRaster = document.createElement('canvas');
  const surfaceRasterContext = surfaceRaster.getContext('2d');
  const gl = surfaceCanvas.getContext('webgl', {alpha:true, antialias:true, preserveDrawingBuffer:true});
  let surfaceProgram = null;
  let surfaceBuffers = null;
  surfaceCanvas.addEventListener('webglcontextlost', () => { surfaceProgram = null; requestAnimationFrame(draw); });
  if(gl && surface) {
    const compile = (type, source) => {
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null;return shader;
    };
    const vertex=compile(gl.VERTEX_SHADER, `
      attribute vec3 position; attribute vec3 normal;
      uniform mat3 rotation; uniform vec2 projection;
      varying vec3 vNormal; varying float vDepth;
      void main(){ vec3 p=rotation*position; vNormal=rotation*normal; vDepth=p.z;
        gl_Position=vec4(p.x*projection.x,p.y*projection.y,-p.z/60.0,1.0); }
    `);
    const fragment=compile(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 vNormal; varying float vDepth;
      void main(){
        vec3 n=normalize(vNormal); if(!gl_FrontFacing)n=-n;
        vec3 light=normalize(vec3(-0.45,0.65,1.0));
        float diffuse=abs(dot(n,light));
        float rim=pow(1.0-abs(n.z),2.0);
        vec3 base=vec3(0.70,0.73,0.77);
        vec3 shade=base*(0.65+0.35*diffuse)-vec3(0.075)*rim;
        float spec=pow(abs(dot(n,normalize(light+vec3(0.,0.,1.)))),22.0)*0.14;
        gl_FragColor=vec4(shade+vec3(spec),1.0);
      }
    `);
    if(vertex && fragment){
      surfaceProgram=gl.createProgram();gl.attachShader(surfaceProgram,vertex);gl.attachShader(surfaceProgram,fragment);gl.linkProgram(surfaceProgram);
      if(!gl.getProgramParameter(surfaceProgram,gl.LINK_STATUS))surfaceProgram=null;
    }
    if(surfaceProgram){
      const buffer=(target,values)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,values,gl.STATIC_DRAW);return b;};
      surfaceBuffers={positions:buffer(gl.ARRAY_BUFFER,new Float32Array(surface.positions)),normals:buffer(gl.ARRAY_BUFFER,new Float32Array(surface.normals)),indices:buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(surface.indices))};
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
    }
  }
  function drawProteinSurface(w,h,dpr) {
    if(!surface)return;
    if(surfaceProgram && !gl.isContextLost()){
      if(surfaceCanvas.width!==canvas.width || surfaceCanvas.height!==canvas.height){surfaceCanvas.width=canvas.width;surfaceCanvas.height=canvas.height;}
      gl.viewport(0,0,surfaceCanvas.width,surfaceCanvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(surfaceProgram);
      for(const [name,buffer] of [['position',surfaceBuffers.positions],['normal',surfaceBuffers.normals]]){
        const attribute=gl.getAttribLocation(surfaceProgram,name);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,3,gl.FLOAT,false,0,0);
      }
      const cy=Math.cos(angleY),sy=Math.sin(angleY),cx=Math.cos(angleX),sx=Math.sin(angleX);
      gl.uniformMatrix3fv(gl.getUniformLocation(surfaceProgram,'rotation'),false,new Float32Array([cy,sx*sy,-cx*sy,0,cx,sx,sy,-sx*cy,cx*cy]));
      const scale=Math.min(w/32,h/30)*zoom;
      gl.uniform2f(gl.getUniformLocation(surfaceProgram,'projection'),2*scale/w,2*scale/h);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,surfaceBuffers.indices);gl.drawElements(gl.TRIANGLES,surface.indices.length,gl.UNSIGNED_SHORT,0);
      context.drawImage(surfaceCanvas,0,0,w,h);return;
    }
    // Smooth z-buffered fallback for software-only and embedded browsers.
    const rw=Math.min(500,Math.round(w)),rh=Math.round(h*rw/w),scale=rw/w;
    const image=surfaceRasterContext.createImageData(rw,rh),pixels=image.data;
    const depth=new Float32Array(rw*rh);depth.fill(-Infinity);
    const projected=[],normals=[];
    const cy=Math.cos(angleY),sy=Math.sin(angleY),cx=Math.cos(angleX),sx=Math.sin(angleX);
    for(let i=0;i<surface.positions.length;i+=3){
      const p=transform(surface.positions.slice(i,i+3),w,h);projected.push([p.x*scale,p.y*scale,p.z]);
      const nx=surface.normals[i],ny=surface.normals[i+1],nz=surface.normals[i+2];
      const x=nx*cy+nz*sy,z=-nx*sy+nz*cy;normals.push([x,ny*cx-z*sx,ny*sx+z*cx]);
    }
    for(let k=0;k<surface.indices.length;k+=3){
      const ia=surface.indices[k],ib=surface.indices[k+1],ic=surface.indices[k+2];
      const a=projected[ia],b=projected[ib],c=projected[ic];
      const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(rw-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(rh-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      const denominator=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(denominator)<.00001)continue;
      const na=normals[ia],nb=normals[ib],nc=normals[ic];
      for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
        const wa=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/denominator;
        const wb=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/denominator;
        const wc=1-wa-wb;if(wa<0 || wb<0 || wc<0)continue;
        const z=wa*a[2]+wb*b[2]+wc*c[2],index=y*rw+x;if(z<=depth[index])continue;
        depth[index]=z;
        let nx=wa*na[0]+wb*nb[0]+wc*nc[0],ny=wa*na[1]+wb*nb[1]+wc*nc[1],nz=wa*na[2]+wb*nb[2]+wc*nc[2];
        const length=Math.hypot(nx,ny,nz)||1;nx/=length;ny/=length;nz/=length;
        const diffuse=Math.abs(-.353*nx+.510*ny+.785*nz),rim=(1-Math.abs(nz))**2;
        const illumination=.65+.35*diffuse,highlight=Math.abs(-.187*nx+.270*ny+.945*nz)**22*36;
        const p=index*4;pixels[p]=178*illumination-19*rim+highlight;pixels[p+1]=186*illumination-19*rim+highlight;pixels[p+2]=196*illumination-19*rim+highlight;pixels[p+3]=255;
      }
    }
    surfaceRaster.width=rw;surfaceRaster.height=rh;surfaceRasterContext.putImageData(image,0,0);context.drawImage(surfaceRaster,0,0,w,h);

  }

  // Orthographic coordinates shared by surface and ligand rendering.
  function transform(p,w,h) {
    const x=p[0]*Math.cos(angleY)+p[2]*Math.sin(angleY), z=-p[0]*Math.sin(angleY)+p[2]*Math.cos(angleY);
    const y=p[1]*Math.cos(angleX)-z*Math.sin(angleX), depth=p[1]*Math.sin(angleX)+z*Math.cos(angleX);
    const scale=Math.min(w/32,h/30)*zoom;
    return {x:w/2+x*scale,y:h/2-y*scale,z:depth};
  }
  function draw() {
    if(currentPhase!==2){drawSingle();return;}
    const originalCanvas=canvas,originalContext=context,originalModel=model;
    try {
      analysis.querySelectorAll('[data-dock-pose]').forEach(view=>{
        if(view.hidden)return;
        canvas=view;context=view.getContext('2d');model=dockingCases[Number(view.dataset.dockPose)].model;
        drawSingle();
      });
    } finally {canvas=originalCanvas;context=originalContext;model=originalModel;}
  }
  function drawSingle() {
    if(lab.hidden || structure.hidden || !context)return;
    const rect=canvas.getBoundingClientRect();if(!rect.width)return;
    const w=rect.width,h=rect.height,dpr=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);
    const gradient=context.createRadialGradient(w*.5,h*.48,10,w*.5,h*.48,w*.7);gradient.addColorStop(0,'#fff');gradient.addColorStop(1,'#eff3f9');context.fillStyle=gradient;context.fillRect(0,0,w,h);
    const points=model.atoms.map(a=>transform(a.p,w,h));
    function line(a,b,color,width,dash=[]){context.beginPath();context.strokeStyle=color;context.lineWidth=width;context.lineCap='round';context.setLineDash(dash);context.moveTo(a.x,a.y);context.lineTo(b.x,b.y);context.stroke();context.setLineDash([]);}
    drawProteinSurface(w,h,dpr);
    const bonds=model.bonds.map(([a,b])=>({a,b,z:(points[a].z+points[b].z)/2})).sort((a,b)=>a.z-b.z);
    for(const bond of bonds){const ligand=model.atoms[bond.a].ligand;if(!ligand && !showContacts)continue;line(points[bond.a],points[bond.b],ligand?'#3eab98':'#aebccf',ligand?4.6:2.5);}
    const atomOrder=points.map((p,i)=>({p,i})).sort((a,b)=>a.p.z-b.p.z);
    const elementColors={N:'#5275dd',O:'#e46c77',Cl:'#55b66e',CL:'#55b66e',S:'#cfaa46'};
    for(const {p,i} of atomOrder){const atom=model.atoms[i];if(!atom.ligand && !showContacts)continue;const radius=(atom.ligand?3.9:2.1)*Math.sqrt(zoom);context.beginPath();context.arc(p.x,p.y,radius,0,Math.PI*2);context.fillStyle=elementColors[atom.e]||(atom.ligand?'#3eab98':'#afbed0');context.fill();if(atom.ligand){context.strokeStyle='#ffffff99';context.lineWidth=.6;context.stroke();}}
    if(showContacts){
      model.contacts.forEach((contact,i)=>{
        const a=transform(contact.a,w,h),b=transform(contact.b,w,h),muted=selected>=0 && selected!==i;
        context.globalAlpha=muted?.2:1;line(a,b,colors[contact.kind],selected===i?3:1.8,[4,4]);
        if(selected===i){for(const point of [a,b]){context.beginPath();context.arc(point.x,point.y,7,0,Math.PI*2);context.strokeStyle=colors[contact.kind];context.lineWidth=2;context.stroke();}
          label(`${contact.distance.toFixed(2)} Å`,(a.x+b.x)/2,(a.y+b.y)/2-12,colors[contact.kind]);}
        context.globalAlpha=1;
      });
    }
    function label(text,x,y,color){context.font='600 11px Arial';const width=context.measureText(text).width+12;x=Math.max(width/2+5,Math.min(w-width/2-5,x));y=Math.max(18,Math.min(h-10,y));context.fillStyle='rgba(255,255,255,.92)';context.fillRect(x-width/2,y-13,width,19);context.fillStyle=color;context.textAlign='center';context.fillText(text,x,y);}
    const labeled=new Set();(showContacts ? model.contacts : []).forEach((c,i)=>{const key=c.residue+c.chain;if(labeled.has(key)||selected>=0 && selected!==i)return;labeled.add(key);const point=transform(c.b,w,h);label(c.residue+' · '+c.chain,point.x+(point.x>w/2?35:-35),point.y+(point.y>h/2?21:-17),'#526987');});
    context.font='11px Arial';context.fillStyle='#7b8798';context.textAlign='left';context.fillText('hERG · backbone ribbon / helix',14,h-15);
  }
  function reset(){angleX=-.35;angleY=.5;zoom=1;selected=-1;analysis.querySelectorAll('[data-contact]').forEach(b=>b.setAttribute('aria-pressed','false'));draw();}
  function changeZoom(delta){zoom=Math.max(.6,Math.min(2.4,zoom+delta));draw();}
  canvas.addEventListener('pointerdown',event=>{pauseReplay();dragging={x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{if(!dragging)return;angleY+=(event.clientX-dragging.x)*.012;angleX+=(event.clientY-dragging.y)*.012;dragging={x:event.clientX,y:event.clientY};draw();});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{dragging=null;});
  canvas.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(event.key))return;event.preventDefault();pauseReplay();if(event.key==='Home')reset();else if(event.key==='+'||event.key==='=')changeZoom(.15);else if(event.key==='-')changeZoom(-.15);else{if(event.key==='ArrowLeft')angleY-=.15;if(event.key==='ArrowRight')angleY+=.15;if(event.key==='ArrowUp')angleX-=.15;if(event.key==='ArrowDown')angleX+=.15;draw();}});
  document.querySelector('#pocket-reset').addEventListener('click',()=>{pauseReplay();reset();});
  document.querySelector('#pocket-zoom-in').addEventListener('click',()=>{pauseReplay();changeZoom(.15);});
  document.querySelector('#pocket-zoom-out').addEventListener('click',()=>{pauseReplay();changeZoom(-.15);});
  analysis.addEventListener('pointerdown',event=>{
    if(!event.target.matches('[data-dock-pose]'))return;
    pauseReplay();dragging={x:event.clientX,y:event.clientY};event.target.setPointerCapture(event.pointerId);
  });
  analysis.addEventListener('pointermove',event=>{
    if(!dragging || !event.target.matches('[data-dock-pose]'))return;
    angleY+=(event.clientX-dragging.x)*.012;angleX+=(event.clientY-dragging.y)*.012;dragging={x:event.clientX,y:event.clientY};draw();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])analysis.addEventListener(type,()=>{dragging=null;});
  analysis.addEventListener('keydown',event=>{
    if(!event.target.matches('[data-dock-pose]') || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(event.key))return;
    event.preventDefault();pauseReplay();
    if(event.key==='Home')reset();else if(event.key==='+'||event.key==='=')changeZoom(.15);else if(event.key==='-')changeZoom(-.15);
    else{if(event.key==='ArrowLeft')angleY-=.15;if(event.key==='ArrowRight')angleY+=.15;if(event.key==='ArrowUp')angleX-=.15;if(event.key==='ArrowDown')angleX+=.15;draw();}
  });
  analysis.addEventListener('click',event=>{if(event.target.closest('[data-dock-reset]')){pauseReplay();reset();}});
  new ResizeObserver(draw).observe(structure);
})();
