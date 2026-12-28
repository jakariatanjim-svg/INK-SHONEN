/* ---------- geometry ---------- */
class Geo{constructor(){this.m={}}
 b(k){return this.m[k]||(this.m[k]=[])}
 v(a,p,n,t,c){a.push(p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],c[0],c[1],c[2])}
 tri(k,p,n,t,c){const a=this.b(k);for(let i=0;i<3;i++)this.v(a,p[i],n[i]||n,t[i],c)}
 quad(k,A,B,C,D,n,uv,c){const[u0,v0,u1,v1]=uv;this.tri(k,[A,B,C],[n,n,n],[[u0,v0],[u1,v0],[u1,v1]],c);this.tri(k,[A,C,D],[n,n,n],[[u0,v0],[u1,v1],[u0,v1]],c)}
 box(x,y,z,w,h,d,col,k='flat',o={}){const c=hex(col),x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2,s=o.s,
 U=(a,b)=>o.uv||(s?[0,0,Math.max(1,Math.round(a/s[0])),Math.max(1,Math.round(b/s[1]))]:[0,0,1,1]);
 this.quad(k,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],U(w,h),c);this.quad(k,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],U(w,h),c);
 this.quad(k,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],U(d,h),c);this.quad(k,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],U(d,h),c);
 const tk=o.top||(s?'flat':k),tu=o.top||s?[0,0,w/6,d/6]:(o.uv||[0,0,1,1]),tc=o.tc!=null?hex(o.tc):c;
 this.quad(tk,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],tu,tc);if(o.bottom)this.quad(k,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],[0,0,1,1],c)}
 ground(k,x0,z0,x1,z1,y,col,s=6){this.quad(k,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],[x0/s,-z1/s,x1/s,-z0/s],hex(col))}
 /* tapered tube between two points, smooth shaded */
 tube(A,B,r0,r1,col,n=8,k='flat',caps=true){const c=hex(col),d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d),w=d.map(v=>v/l);let u=Math.abs(w[1])<.9?[w[2],0,-w[0]]:[0,-w[2],w[1]];const ul=Math.hypot(...u);u=u.map(v=>v/ul);const q=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
 for(let i=0;i<n;i++){const N=[i,i+1].map(j=>{const a=j/n*TAU;return[0,1,2].map(e=>u[e]*Math.cos(a)+q[e]*Math.sin(a))}),P=(O,r,m)=>[0,1,2].map(e=>O[e]+N[m][e]*r),a=P(A,r0,0),b=P(A,r0,1),cc=P(B,r1,1),dd=P(B,r1,0);
 this.tri(k,[a,b,cc],[N[0],N[1],N[1]],[[0,0],[1,0],[1,1]],c);this.tri(k,[a,cc,dd],[N[0],N[1],N[0]],[[0,0],[1,1],[0,1]],c);
 if(caps){const nw=w.map(v=>-v);this.tri(k,[A,b,a],[nw,nw,nw],[[0,0],[0,0],[0,0]],c);this.tri(k,[B,dd,cc],[w,w,w],[[0,0],[0,0],[0,0]],c)}}}
 ball(x,y,z,rx,ry,rz,col,n=8,k='flat'){const c=hex(col),P=(i,j)=>{const a=i/n*TAU,b=j/n*Math.PI,s=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return[[x+s[0]*rx,y+s[1]*ry,z+s[2]*rz],s]};
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];for(const t of[[0,1,2],[0,2,3]])this.tri(k,t.map(e=>q[e][0]),t.map(e=>q[e][1]),[[0,0],[0,0],[0,0]],c)}}
 /* side profile [z,y] (convex) extruded across x */
 ext(pts,w,col,k='paint',tw=1){const c=hex(col),n=pts.length,maxY=Math.max(...pts.map(p=>p[1])),minY=Math.min(...pts.map(p=>p[1])),X=(p,s)=>[s*w/2*lerp(1,tw,(p[1]-minY)/(maxY-minY||1)),p[1],p[0]];
 let area=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}const sg=area>0?1:-1;
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],dz=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dz,dy),nn=[0,-dz/l*sg,dy/l*sg];this.quad(k,X(a,-1),X(b,-1),X(b,1),X(a,1),nn,[0,0,1,1],c)}
 for(let i=1;i<n-1;i++)for(const s of[-1,1])this.tri(k,[X(pts[0],s),X(pts[i],s),X(pts[i+1],s)],[[s,0,0],[s,0,0],[s,0,0]],[[0,0],[0,0],[0,0]],c)}
 build(chunk){const out=[];let src=this.m;if(chunk){src={};for(const k in this.m){const a=this.m[k];for(let i=0;i<a.length;i+=33){const cx=Math.floor((a[i]+a[i+11]+a[i+22])/300),cz=Math.floor((a[i+2]+a[i+13]+a[i+24])/300),key=k+'|'+cx+'|'+cz,q=src[key]||(src[key]=[]);for(let j=0;j<33;j++)q.push(a[i+j])}}}
 for(const key in src){const[k,cx,cz]=key.split('|'),d=new Float32Array(src[key]),vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);
 [[0,3,0],[1,3,12],[2,2,24],[3,3,32]].forEach(([i,s,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,44,o)});
 out.push({cx:cx*100+50,cz:cz*100+50,vao,n:d.length/11,tex:TEX[k]||TEX.flat,kind:k==='leaf'?5:k==='fall'?4:k==='water'?1:(k==='paint'||k==='glass')?2:k==='lamp'?3:0})}gl.bindVertexArray(null);return out}
}
