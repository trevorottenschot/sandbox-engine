// Portable level data: world-space units, top-left surface coordinates.
export const trainingArena = {
  id:'training', width:2400, height:500, spawn:{x:235,y:430},
  platforms:[
    {id:'ground',x:0,y:430,w:2400,h:100,kind:'solid'},
    {id:'p1',x:320,y:335,w:180,h:18,kind:'oneWay'},
    {id:'p2',x:580,y:260,w:170,h:18,kind:'oneWay'},
    {id:'p3',x:850,y:350,w:210,h:18,kind:'oneWay'},
    {id:'p4',x:1200,y:300,w:200,h:18,kind:'oneWay'},
    {id:'p5',x:1530,y:365,w:180,h:18,kind:'oneWay'},
    {id:'block',x:1810,y:380,w:72,h:50,kind:'solid'},
    {id:'p6',x:1980,y:305,w:215,h:18,kind:'oneWay'}
  ],
  crates:[{x:530,y:430},{x:1050,y:430},{x:1630,y:365},{x:2130,y:430}],
  barrels:[{x:870,y:430},{x:1365,y:300},{x:2025,y:430}],
  resources:[{type:"tree",x:390,y:430},{type:"rock",x:810,y:430},{type:"tree",x:1160,y:430},{type:"rock",x:1550,y:430},{type:"tree",x:2215,y:430}],
  bots:[{x:680,y:430},{x:1450,y:430}],
  dummies:[{x:145,y:430}]
};
