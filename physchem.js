'use strict';
(() => {
  const lab = document.querySelector('#physchem-lab');
  const results = document.querySelector('#physchem-results');
  const picture = document.querySelector('#physchem-structure');
  const caption = document.querySelector('#physchem-caption');
  const buttons = [...document.querySelectorAll('[data-phys-phase]')];
  const descriptors = [['MolWt','374.9'],['MolLogP','3.06'],['HBD / HBA','1 / 4'],['Lipinski violations','0'],['TPSA','35.94 Å²'],['Aromatic rings','2'],['Heteroatoms / Heavy atoms','5 / 26'],['FractionCSP3','0.429'],['fr_benzene','2']];
  const evidence = [
    ['Lipophilicity','MolLogP=3.06, above the ~3 threshold for lipophilic membrane partitioning and hERG cavity access.'],
    ['Structural motif','The molecule contains a basic tertiary amine (piperazine) protonatable at physiological pH, adjacent to a lipophilic diarylmethyl scaffold, matching the cationic-amphiphile hERG pharmacophore.'],
    ['Polarity','TPSA=35.94, far below the ~140 Angstrom^2 ceiling, indicating good passive permeability and access to intracellular ion-channel sites.']
  ];
  let previous = '';
  document.addEventListener('demo:interaction', ({detail:{step,phase,fraction}}) => {
    lab.hidden = step !== 2;
    if(lab.hidden){previous='';return;}
    const count = fraction >= 1 ? (phase === 1 ? descriptors.length : 3) : Math.floor(fraction * (phase === 1 ? descriptors.length : 3));
    const key = `${phase}:${count}`;
    if(previous === key)return;
    previous = key;
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i===phase)));
    picture.src = phase === 0 && count === 0 ? 'assets/interaction/hydroxyzine.svg' : 'assets/interaction/hydroxyzine-motifs.svg';
    caption.textContent = phase === 0 && count === 0 ? 'Hydroxyzine · molecular graph' : 'Blue: piperazine ring · Sand: aromatic rings';
    if(phase === 0){
      const lines = ['SMILES parsed · valid molecular graph','Piperazine ring identified · basic tertiary amine','Two aromatic rings identified · para-chlorophenyl substituent'];
      results.innerHTML = '<h4>Structure inspection</h4><ol class="physchem-inspection">'+lines.map((line,i)=>`<li>${i<count ? line : 'Inspecting molecular features…'}</li>`).join('')+'</ol>';
    } else if(phase === 1){
      results.innerHTML='<h4>RDKit · descriptor output</h4><table class="physchem-values"><tbody>'+descriptors.map(([name,value],i)=>`<tr><th scope="row">${name}</th><td>${i<count ? value : '—'}</td></tr>`).join('')+'</tbody></table>';
    } else {
      results.innerHTML='<h4>Property-specific evidence · output excerpts</h4>'+evidence.map(([label,text],i)=>`<div class="physchem-evidence"><strong>${label}</strong><p>${i<count ? text : 'Interpreting molecular evidence…'}</p></div>`).join('');
    }
  });
  buttons.forEach(button => button.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('physchem:select',{detail:{phase:Number(button.dataset.physPhase)}}))));
})();
