'use strict';
(() => {
  const steps = ['Input','Specification','Physicochemical','Protein relations','Interactions','Prediction'].map(label => ({label}));
  const flows = [
  {
    "agent": null,
    "title": "A molecule enters the investigation.",
    "caption": "Hydroxyzine → cardiotoxicity",
    "edges": [],
    "events": [
      [
        "Case → Knowledge",
        "Hydroxyzine is paired with the cardiotoxicity endpoint."
      ],
      [
        "Task context",
        "Use the property-specific specification to decide which factors and relations matter."
      ],
      [
        "Handoff",
        "Send the molecule and the assessment targets to the evidence agents."
      ]
    ]
  },
  {
    "agent": "spec",
    "title": "Knowledge sets the investigation in motion.",
    "caption": "A shared specification guides both evidence branches.",
    "edges": [
      "spec-phys",
      "spec-rel"
    ],
    "events": [
      [
        "Specify",
        "Organize ligand-centric features and pathway-centric protein relations for cardiotoxicity."
      ],
      [
        "Assessment targets",
        "hERG · Nav1.5 · VEGFR2 · COX-2 · ABL1"
      ],
      [
        "Knowledge → Evidence agents",
        "Assign molecular features to the Physicochemical Agent and functional relations to the Protein-Relation Agent."
      ]
    ]
  },
  {
    "agent": "phys",
    "title": "The Physicochemical Agent gathers molecular evidence.",
    "caption": "Descriptor evidence travels directly to the Prediction Agent.",
    "edges": [
      "spec-phys",
      "phys-pred"
    ],
    "events": [
      [
        "Structure → RDKit tools",
        "Parse the SMILES and inspect the molecular graph. Identify the piperazine ring, the two aromatic rings, and the para-chlorophenyl substituent before evaluating the property-specific molecular features."
      ],
      [
        "Descriptor tools → Molecular evidence",
        "MolWt: 374.9 · MolLogP: 3.06 · HBD: 1 · HBA: 4 · Lipinski violations: 0\nTPSA: 35.94 Å² · Aromatic rings: 2 · Heteroatoms: 5 · Heavy atoms: 26 · FractionCSP3: 0.429\nFunctional groups: fr_benzene = 2; fr_ArN, fr_Ar_NH, fr_sulfonamd, fr_sulfone, fr_pyridine, fr_phenol = 0."
      ],
      [
        "Physicochemical → Prediction · agent output",
        "The molecule has a protonatable piperazine nitrogen attached to a lipophilic diarylmethyl scaffold with cLogP=3.06 and TPSA=35.94, matching the cationic-amphiphile hERG pharmacophore. The two aromatic rings and para-chlorophenyl group provide the hydrophobic surface needed for inner-cavity binding. No negative-class features are present, so the structure itself favours the positive cardiotoxicity class.\n\nverdict: favors_positive · confidence: 0.75 (physicochemical assessment)"
      ]
    ]
  },
  {
    "agent": "rel",
    "title": "Uncertainty changes which agent acts next.",
    "caption": "Four unresolved relations need more evidence. ABL1 bypasses additional analysis.",
    "edges": [
      "spec-rel",
      "rel-int",
      "rel-pred"
    ],
    "events": [
      [
        "Protein-Relation → Evaluators",
        "Evaluate the specified inhibitor relations for hERG, Nav1.5, VEGFR2, COX-2, and ABL1. Use evaluator probabilities and the reported docking-score percentiles to determine which relations can be settled."
      ],
      [
        "Protein-Relation · agent output",
        "hERG, Nav1.5, VEGFR2: The evaluator probability is ambiguous and the docking score is only in the 25th–50th percentile, so the relationship remains undetermined.\n\nCOX-2: The evaluator probability is ambiguous (0.331) and the docking score is in the weakest 25% of the train set, so the relationship remains undetermined.\n\nABL1: The evaluator model confidently establishes the molecule as a non-potent inhibitor (P = 0.094), settling the relationship as negative."
      ],
      [
        "Selective handoff",
        "hERG, Nav1.5, VEGFR2, COX-2 → Interaction Agent: obtain residue-level evidence to resolve the undetermined relations.\nABL1 → Prediction Agent: retain the settled negative relation without further interaction analysis."
      ]
    ]
  },
  {
    "agent": "int",
    "title": "The Interaction Agent examines the binding evidence.",
    "caption": "Reference preparation → query docking → contact comparison.",
    "edges": [
      "rel-int",
      "int-pred"
    ],
    "events": [
      [
        "Literature → Candidate ligands",
        "Search by the protein and its functional relation. The hERG literature evidence links candidate inhibitors to supporting PubMed evidence."
      ],
      [
        "Candidates → Reference structures",
        "Resolve ligand names to SMILES through PubChem, check structures, and assemble the reference set. Reference profiles are prepared for reuse across query molecules."
      ],
      [
        "Structures → UniDock",
        "Dock references and the query against the target structure. The Hydroxyzine case reports −7.81 kcal/mol; the stored active-reference median is −4.21 kcal/mol."
      ],
      [
        "Docked poses → PLIP",
        "Extract residue-level contacts from each docked pose. Hydroxyzine has four hydrophobic contacts (THR623 A, VAL625 A, TYR652 A, TYR652 D), two hydrogen bonds (SER624 A and C), and one π-stacking contact (TYR652 D). Compare these with the active and inactive reference profiles, retaining the residue identities and interaction types."
      ],
      [
        "Interaction → Prediction · agent output excerpt",
        "hERG → potent_inhibitor (0.75): The molecule reproduces the key active contacts: hydrophobic TYR652 (100% of actives), pi-stacking TYR652 (71% of actives), (…) and H-bond SER624 (71% of actives). (…) engagement of TYR652 via hydrophobic and pi-stacking interactions is the hallmark of high-affinity hERG cavity binding, and the presence of a protonatable amine supports the pharmacophore. (…)\n\nNav1.5 → non-potent (0.82): The molecule misses the key active-specific contacts: no PHE1760 hydrophobic/pi-stacking, no LYS1419 or GLN371 H-bond (…), suggesting a different or weaker binding mode unlikely to produce strong INa inhibition.\n\nVEGFR2 → non-potent (0.72): misses the LEU1035/ALA866 cluster (…), suggesting a shifted, non-productive pose.\n\nCOX-2 → non-potent (0.72): misses the active-only TRP387 and LEU93; (…)"
      ]
    ]
  },
  {
    "agent": "pred",
    "title": "The Prediction Agent brings the evidence together.",
    "caption": "The final assessment follows the supported mechanism.",
    "edges": [
      "phys-pred",
      "rel-pred",
      "int-pred"
    ],
    "events": [
      [
        "Prediction · molecular evidence excerpt",
        "(…) The molecule has a cLogP of 3.06, a protonatable piperazine nitrogen, a lipophilic diarylmethyl scaffold with two aromatic rings (…), and a low TPSA of 35.94 Å². This is a classic cationic-amphiphile profile matching the hERG inner-cavity pharmacophore, with good membrane permeability and access to intracellular ion-channel sites. (…)"
      ],
      [
        "Prediction · pathway assessment excerpt",
        "For hERG, the mechanism is directly on the causal path for electrophysiological cardiotoxicity: potent IKr block prolongs repolarization and can trigger Torsades de Pointes. The evidence settles on potent_inhibitor with confidence 0.75, based on hydrophobic and pi-stacking contacts with TYR652, hydrophobic contact with THR623, and an H-bond to SER624, with a docking score of −7.81 kcal/mol that is stronger than the active reference median. (…) This pathway is engaged and points toward toxicity.\n\nFor Nav1.5, the mechanism is also on the causal path for electrophysiological cardiotoxicity: potent peak-INa block slows conduction and widens the QRS, creating a reentry substrate. The evidence settles on non-potent_inhibitor with confidence 0.82: the molecule misses the active-specific contacts (PHE1760, LYS1419, GLN371) (…). This removes the Nav1.5 pathway from contributing to toxicity. (…)"
      ],
      [
        "Prediction · final output excerpt",
        "Weighing the evidence: the physicochemical profile is strongly positive, and the hERG pathway — the single most important mechanism for drug-induced torsadogenic risk — is engaged with a binding mode matching potent inhibitors. The other four pathways are not engaged, which removes their contributions but does not create evidence for non-toxicity. The net electrophysiological effect is dominated by hERG block (…), which is precisely the isolated-hERG-block scenario the decision rules flag as proarrhythmic. (…) independently support the positive class.\n\nFinal answer: Toxicity ✅"
      ]
    ]
  }
];
  let current = 0;
  let phase = 2;
  let characters = flows[0].events[2][1].length;
  let timer = null;
  let playing = false;
  let phaseOnly = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.querySelector('.agent-demo');
  const play = document.querySelector('#demo-play');
  const next = document.querySelector('#demo-next');
  const progress = document.querySelector('#demo-progress');
  const buttons = [...document.querySelectorAll('[data-demo-step]')];
  const order = ['spec','phys','rel','int','pred'];
  const message = () => flows[current].events[phase][1];
  const lastPhase = () => flows[current].events.length - 1;
  const typed = () => characters >= message().length;
  const finished = () => current === 5 && phase === lastPhase() && typed();
  function updatePlayback() {
    root.classList.toggle('is-playing',playing);
    play.textContent = playing ? 'Pause walkthrough' : finished() ? 'Replay walkthrough' : current === 0 ? 'Play walkthrough' : 'Resume walkthrough';
  }
  function pause() { clearTimeout(timer); timer = null; playing = false; updatePlayback(); }
  function notifyInteraction() {
    document.dispatchEvent(new CustomEvent('demo:interaction', {detail:{step:current, phase, fraction:characters/message().length}}));
  }
  function updateTypedText() {
    const line = document.querySelector('.event-current .event-typed');
    if(line) {
      line.textContent = message().slice(0, characters);
      line.classList.toggle('is-typing',!typed());
    }
    notifyInteraction();
  }
  function updateExchange() {
    const flow = flows[current];
    document.querySelector('#exchange-title').textContent = flow.title;
    document.querySelector('#demo-network-caption').textContent = flow.caption;
    document.querySelector('#exchange-progress').textContent = current === 0 ? 'Ready to explore' : `Handoff ${phase + 1} of ${flows[current].events.length}`;
    const events = flow.events.map(([label, text],i) => {
      const item = document.createElement('li');
      item.className = i > phase ? 'event-pending' : i === phase ? 'event-current' : 'event-complete';
      const marker = document.createElement('span'); marker.className='event-marker'; marker.textContent=i > phase ? '·' : i === phase ? '→' : '✓'; marker.setAttribute('aria-hidden','true');
      const body = document.createElement('div'); const title = document.createElement('strong'); title.textContent = label;
      const paragraph = document.createElement('p');
      if(i === phase) {
        const visual = document.createElement('span');visual.className='event-typed';visual.setAttribute('aria-hidden','true');
        const accessible = document.createElement('span');accessible.className='visually-hidden';accessible.textContent=text;
        paragraph.append(visual,accessible);
      } else paragraph.textContent = i > phase ? 'Waiting for the previous handoff…' : text;
      body.append(title,paragraph);item.append(marker,body);return item;
    });
    document.querySelector('#demo-events').replaceChildren(...events);
    updateTypedText();
    document.querySelectorAll('[data-agent]').forEach(node => {
      const active = node.dataset.agent === flow.agent;
      const complete = order.indexOf(node.dataset.agent) < current - 1 || finished();
      node.classList.toggle('agent-active',active); node.classList.toggle('agent-complete',complete && !active);
      node.querySelector('.node-status').textContent = active ? (phase===lastPhase() && typed() ? 'Evidence passed' : 'In focus') : complete ? 'Evidence ready' : 'Waiting';
      if(active && finished())node.querySelector('.node-status').textContent='Prediction ready';
    });
    document.querySelectorAll('[data-edge]').forEach(path => path.classList.toggle('edge-active',flow.edges.includes(path.dataset.edge)));
    progress.textContent=`Step ${current + 1} of ${steps.length} · ${steps[current].label}`;
    next.disabled=current===5;
    updatePlayback();
  }
  function render(index, initialPhase = null, animate = false) {
    current = index; phase=initialPhase ?? (index === 4 ? 0 : lastPhase());
    characters=animate && !reducedMotion.matches ? 0 : message().length;
    buttons.forEach((button,i)=>{
      if(i===index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
      button.classList.toggle('demo-past',i<index);
    });
    updateExchange();
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if(!playing)return;
      if(typed() && phaseOnly){phaseOnly=false;pause();return;}
      if(!typed()) {
        characters = reducedMotion.matches ? message().length : Math.min(characters + 2,message().length);
        updateTypedText();
        if(typed())updateExchange();
      } else if(phase < lastPhase()) {
        phase++;characters=reducedMotion.matches ? message().length : 0;updateExchange();
      } else if(current < 5)render(current+1,0,true);
      else {pause();return;}
      schedule();
    }, typed() ? 1500 : 22);
  }
  play.addEventListener('click',()=>{
    if(playing){pause();return;}
    phaseOnly=false;
    if(current===0 || finished())render(1,0,true);
    else if(phase===lastPhase() && typed())render(current+1,0,true);
    playing=true;updatePlayback();schedule();
  });
  function explorePhase(phase, step = 4) { pause();phaseOnly=true;render(step,phase,true);playing=true;updatePlayback();schedule(); }
  next.addEventListener('click',()=>{if(current===1 || current===3){explorePhase(0,current+1);return;}pause();phaseOnly=false;render(Math.min(current+1,5));});
  document.querySelector('#demo-reset').addEventListener('click',()=>{pause();phaseOnly=false;render(0);});
  buttons.forEach(button=>button.addEventListener('click',()=>{const index=Number(button.dataset.demoStep);if(index===2 || index===4){explorePhase(0,index);return;}pause();phaseOnly=false;render(index);}));
  document.addEventListener('physchem:select', event => { explorePhase(event.detail.phase,2); });
  document.addEventListener('interaction:pause', pause);
  document.addEventListener('interaction:select', event => { explorePhase(event.detail.phase); });
  document.querySelector('#explore-interaction').addEventListener('click', () => { explorePhase(0); document.querySelector('#interaction-lab').scrollIntoView({behavior:reducedMotion.matches ? 'instant' : 'smooth',block:'start'}); });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  render(0);
})();
