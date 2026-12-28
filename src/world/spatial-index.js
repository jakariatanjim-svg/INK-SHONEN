const world=W.build(true);
const GRID=new Map();for(const q of solids)for(let i=Math.floor(q.x0/20);i<=Math.floor(q.x1/20);i++)for(let j=Math.floor(q.z0/20);j<=Math.floor(q.z1/20);j++){const k=i*4096+j;(GRID.get(k)||GRID.set(k,[]).get(k)).push(q)}
