// Stable object types for arenas, future editors and resource systems.
export const objectTypes=Object.freeze({
  crate:{label:'Wooden crate',kind:'prop',w:34,h:36,hp:3,mass:1,push:.65,loot:{id:'wood',count:2}},
  barrel:{label:'Explosive barrel',kind:'prop',w:32,h:44,hp:1,mass:1.5,push:.48,blast:{radius:145,damage:65}},
  tree:{label:'Tree',kind:'resource',w:34,h:104,hp:4,tool:'axe',loot:{id:'wood',count:6}},
  rock:{label:'Stone deposit',kind:'resource',w:48,h:38,hp:4,tool:'pickaxe',loot:{id:'stone',count:5}}
});
