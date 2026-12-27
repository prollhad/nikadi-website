/* The clothes line on the services page: real-looking cloth (WebGL), wind, wet cloth that drips and then dries.
   Loaded only on services.html. Without WebGL the drawn line (SVG) stays. */
(function(){
  var svg=document.querySelector('.sv-line');if(!svg)return;
  var box=document.createElement('div');box.className='sv-line cloth';box.setAttribute('role','img');box.setAttribute('aria-label','Fresh clothes drying on a line in the wind');
  var cv=document.createElement('canvas'),ov=document.createElement('canvas');box.appendChild(cv);box.appendChild(ov);
  var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true});if(!gl||!(gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)||{}).precision)return;
  var g2=ov.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- the garments, drawn once as fabric ---------- */
  function rnd(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
  function weave(c,w,h,a){var r=rnd(7),i;c.globalCompositeOperation='source-atop';for(i=0;i<h;i+=2){c.fillStyle='rgba(0,0,0,'+(a*r())+')';c.fillRect(0,i,w,1);}for(i=0;i<w;i+=2){c.fillStyle='rgba(255,255,255,'+(a*r())+')';c.fillRect(i,0,1,h);}
    for(i=0;i<9;i++){var x=r()*w,y=r()*h,g=c.createRadialGradient(x,y,0,x,y,w*.35);g.addColorStop(0,r()>.5?'rgba(255,255,255,.05)':'rgba(40,30,20,.05)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);}c.globalCompositeOperation='source-over';}
  function stitch(c,p,col){c.save();c.setLineDash([4,3]);c.lineWidth=1.1;c.strokeStyle=col;c.stroke(p);c.restore();}
  function kurta(base,trim,sh){return function(c,w,h){var X=function(v){return v*w;},Y=function(v){return v*h;},p=new Path2D();
    p.moveTo(X(.30),Y(.006));p.quadraticCurveTo(X(.36),Y(.0),X(.405),Y(.008));p.bezierCurveTo(X(.44),Y(.062),X(.56),Y(.062),X(.595),Y(.008));p.quadraticCurveTo(X(.64),Y(.0),X(.70),Y(.006));
    p.bezierCurveTo(X(.80),Y(.03),X(.90),Y(.26),X(.985),Y(.47));p.quadraticCurveTo(X(.94),Y(.52),X(.855),Y(.535));p.bezierCurveTo(X(.82),Y(.42),X(.79),Y(.35),X(.755),Y(.285));
    p.bezierCurveTo(X(.755),Y(.5),X(.785),Y(.8),X(.80),Y(.985));p.quadraticCurveTo(X(.5),Y(1.005),X(.20),Y(.985));p.bezierCurveTo(X(.215),Y(.8),X(.245),Y(.5),X(.245),Y(.285));
    p.bezierCurveTo(X(.21),Y(.35),X(.18),Y(.42),X(.145),Y(.535));p.quadraticCurveTo(X(.06),Y(.52),X(.015),Y(.47));p.bezierCurveTo(X(.10),Y(.26),X(.20),Y(.03),X(.30),Y(.006));p.closePath();
    c.save();c.clip(p);c.fillStyle=base;c.fillRect(0,0,w,h);
    [.245,.755].forEach(function(q){c.save();c.translate(X(q),Y(.33));c.scale(1,3.2);var g=c.createRadialGradient(0,0,0,0,0,w*.075);g.addColorStop(0,sh);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-w,-h,2*w,2*h);c.restore();});
    c.fillStyle=trim;c.globalAlpha=.9;c.fillRect(0,Y(.955),w,3);c.fillRect(0,Y(.968),w,1.5);c.globalAlpha=1;
    var s=new Path2D();s.moveTo(X(.03),Y(.445));s.lineTo(X(.16),Y(.5));s.moveTo(X(.97),Y(.445));s.lineTo(X(.84),Y(.5));stitch(c,s,sh);
    c.fillStyle=sh;c.fillRect(X(.472),Y(.05),w*.056,Y(.31));c.fillStyle=base;c.fillRect(X(.475),Y(.05),w*.05,Y(.305));var t=new Path2D();t.rect(X(.48),Y(.05),w*.04,Y(.297));stitch(c,t,sh);
    c.lineWidth=h*.022;c.strokeStyle=trim;c.beginPath();c.moveTo(X(.405),Y(.008));c.bezierCurveTo(X(.44),Y(.066),X(.56),Y(.066),X(.595),Y(.008));c.stroke();
    for(var i=0;i<4;i++){c.beginPath();c.arc(X(.5),Y(.095+i*.066),w*.0085,0,7);c.fillStyle='#8a5f22';c.fill();c.beginPath();c.arc(X(.498),Y(.0935+i*.066),w*.004,0,7);c.fillStyle='#f3d79a';c.fill();}
    weave(c,w,h,.05);c.restore();};}
  function sheet(fn){return function(c,w,h){c.save();c.beginPath();c.rect(w*.012,0,w*.976,h*.992);c.clip();fn(c,w,h);weave(c,w,h,.06);c.restore();};}
  var saree=sheet(function(c,w,h){c.fillStyle='#2f55a6';c.fillRect(0,0,w,h);c.fillStyle='rgba(240,200,110,.85)';
    for(var r=0;r<9;r++)for(var k=0;k<8;k++){var x=w*(.13+k*.107+(r%2?.053:0)),y=h*(.06+r*.088);if(x>w*.9)continue;c.beginPath();c.ellipse(x,y,w*.007,h*.011,0,0,7);c.fill();c.beginPath();c.arc(x,y-h*.016,w*.003,0,7);c.fill();}
    var G=c.createLinearGradient(0,0,w*.07,0);G.addColorStop(0,'#b98431');G.addColorStop(.5,'#f0cd83');G.addColorStop(1,'#c08d38');c.fillStyle=G;c.fillRect(0,0,w*.065,h);c.save();c.translate(w,0);c.scale(-1,1);c.fillRect(0,0,w*.065,h);c.restore();
    c.fillStyle='#8f2f3f';c.fillRect(0,h*.84,w,h*.16);var B=c.createLinearGradient(0,h*.86,0,h*.99);B.addColorStop(0,'#d9ad55');B.addColorStop(.5,'#f6dda0');B.addColorStop(1,'#c08d38');c.fillStyle=B;c.fillRect(0,h*.862,w,h*.105);
    c.fillStyle='#8f2f3f';for(var i=0;i<17;i++){c.beginPath();var q=w*(.03+i*.059);c.moveTo(q,h*.955);c.lineTo(q+w*.0295,h*.878);c.lineTo(q+w*.059,h*.955);c.closePath();c.fill();}});
  var dhoti=sheet(function(c,w,h){c.fillStyle='#ee9434';c.fillRect(0,0,w,h);c.fillStyle='#fbe6bd';c.fillRect(0,h*.9,w,h*.055);c.fillStyle='#a8481c';c.fillRect(0,h*.888,w,h*.012);c.fillRect(0,h*.955,w,h*.012);c.fillStyle='#fbe6bd';c.fillRect(0,0,w*.03,h);c.fillRect(w*.97,0,w*.03,h);});
  function towel(a){return sheet(function(c,w,h){c.fillStyle='#f5eee0';c.fillRect(0,0,w,h);var r=rnd(11);for(var i=0;i<5200;i++){c.fillStyle=r()>.5?'rgba(255,255,255,.35)':'rgba(120,100,70,.12)';c.fillRect(r()*w,r()*h,1.6,2.4);}
    c.fillStyle=a;c.fillRect(0,h*.76,w,h*.06);c.fillRect(0,h*.845,w,h*.018);c.fillRect(0,h*.735,w,h*.01);c.clearRect(0,h*.955,w,h);c.strokeStyle='#efe5cf';c.lineWidth=1.6;for(i=0;i<w;i+=5){c.beginPath();c.moveTo(i,h*.95);c.lineTo(i+(r()-.5)*4,h*(.975+r()*.012));c.stroke();}});}
  function tee(base,trim){return function(c,w,h){var p=new Path2D(),X=function(v){return v*w;},Y=function(v){return v*h;};p.moveTo(X(.24),Y(.01));p.lineTo(X(.375),Y(.008));p.bezierCurveTo(X(.42),Y(.12),X(.58),Y(.12),X(.625),Y(.008));p.lineTo(X(.76),Y(.01));p.quadraticCurveTo(X(.88),Y(.12),X(.985),Y(.33));p.lineTo(X(.83),Y(.455));p.quadraticCurveTo(X(.79),Y(.37),X(.765),Y(.33));p.lineTo(X(.775),Y(.98));p.quadraticCurveTo(X(.5),Y(1),X(.225),Y(.98));p.lineTo(X(.235),Y(.33));p.quadraticCurveTo(X(.21),Y(.37),X(.17),Y(.455));p.lineTo(X(.015),Y(.33));p.quadraticCurveTo(X(.12),Y(.12),X(.24),Y(.01));p.closePath();
    c.save();c.clip(p);c.fillStyle=base;c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.55)';for(var i=0;i<5;i++)c.fillRect(0,Y(.42+i*.1),w,Y(.035));c.lineWidth=h*.04;c.strokeStyle=trim;c.beginPath();c.moveTo(X(.375),Y(.008));c.bezierCurveTo(X(.42),Y(.125),X(.58),Y(.125),X(.625),Y(.008));c.stroke();var s=new Path2D();s.moveTo(0,Y(.955));s.lineTo(w,Y(.955));stitch(c,s,'rgba(60,80,130,.5)');weave(c,w,h,.05);c.restore();};}
  /* x centre on the line, size, pegs (0..1 across), drip points (0..1), stiffness, dress */
  var L=[{x:130,w:112,h:150,p:[.1,.9],d:[.12,.5,.88],a:.75,f:towel('#6f8bd0')},{x:330,w:216,h:222,p:[.335,.665],d:[.22,.4,.6,.78,.05,.95],a:.95,f:kurta('#f4ecda','#d2a24b','rgba(120,95,55,.33)')},
    {x:565,w:176,h:206,p:[.06,.5,.94],d:[.03,.3,.62,.97],a:1.15,f:dhoti},{x:805,w:226,h:252,p:[.05,.5,.95],d:[.02,.26,.5,.75,.98],a:1.2,f:saree},{x:1040,w:140,h:138,p:[.29,.71],d:[.24,.5,.76],a:.8,f:tee('#a9c2ee','#5f7fc4')},
    {x:1245,w:216,h:222,p:[.335,.665],d:[.22,.45,.78,.95],a:.95,f:kurta('#f0cf8c','#9a5a1e','rgba(130,80,20,.33)')},{x:1465,w:112,h:150,p:[.1,.9],d:[.1,.55,.9],a:.75,f:towel('#d9ad55')}];

  /* ---------- cloth in the graphics card ---------- */
  var H='uniform float T,P,A,W,G;uniform vec3 Q;'+
    'float hgt(vec2 u){float d=u.y,dd=pow(d,1.25),s=A*(1.-.5*W);'+
    'float z=sin(u.x*4.2+T*1.55+P+d*1.6)*.55+sin(u.x*8.3-T*1.15+P*1.7+d*2.4)*.24+sin(d*5.2-T*2.5+P+u.x*1.3)*.34*G;z*=dd*s*G;'+
    'z+=(cos(u.x*23.+P*2.+sin(d*2.+P)*.5+sin(T*.6+P)*.25)*.15+cos(u.x*12.5+P)*.13)*(.25+.75*d)*(1.+.35*W);'+
    'for(int i=0;i<3;i++){float q=i==0?Q.x:i==1?Q.y:Q.z;if(q<0.)continue;float a=atan(u.x-q,d+.035);z+=sin(a*9.+P)*.085*exp(-d*4.)*smoothstep(0.,.05,d);}return z;}';
  var VS='attribute vec2 u;uniform vec2 R,O,S;uniform float K;varying vec2 v;'+H+
    'void main(){v=u;float z=hgt(u),d=u.y,sg=1.,n=9.;for(int i=0;i<3;i++){float q=i==0?Q.x:i==1?Q.y:Q.z;if(q>=0.)n=min(n,abs(u.x-q));}'+
    'float sag=smoothstep(0.,.25,n)*S.y*.022*(1.-d)*(1.-d);vec2 p=vec2((u.x-.5)*S.x,d*S.y*(1.+.012*W)+sag);'+
    'float push=G*A*(1.-.45*W);p.x+=d*d*S.y*(.055*push+.02*sin(T*.9+P)*push)+z*S.y*.075;p.y+=z*S.y*.085*d-d*d*S.y*.012*push;p.x*=1.-.035*d*(1.+cos(P));'+
    'p=vec2(p.x-p.y*K,p.y+p.x*K)+O;gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);}';
  var FS='precision highp float;varying vec2 v;uniform sampler2D X;uniform float N;'+H+
    'void main(){vec4 c=texture2D(X,v);if(c.a<.01)discard;vec3 b=c.rgb/c.a;float e=.006,z=hgt(v),dx=(hgt(v+vec2(e,0.))-z)/e,dy=(hgt(v+vec2(0.,e))-z)/e;'+
    'vec3 n=normalize(vec3(-dx*.30,-dy*.22,1.));float l=dot(n,normalize(vec3(-.62,-.38,.72)));'+
    'float w=clamp(W*1.9-(1.-v.y)*1.05+.10*sin(v.x*17.+P)*W+.05*sin(v.x*41.),0.,1.);w=smoothstep(0.,1.,w);'+
    'float s=.50+.72*max(l,0.);s*=.93+.12*clamp(z,-1.,1.);s*=mix(.80,1.,smoothstep(0.,.05,v.y));'+
    'vec3 k=b*mix(vec3(1.),vec3(.64,.67,.75),w*.82);k*=s;k+=b*vec3(.10,.07,.03)*max(-dx*.12,0.)*(1.-w);'+
    'float h=pow(max(dot(n,normalize(vec3(-.42,-.30,1.))),0.),46.);k+=vec3(.75,.84,1.)*h*w*.20;k*=N;gl_FragColor=vec4(k*c.a,c.a);}';
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,'precision highp float;'+s.replace('precision highp float;',''));gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(o));return null;}return o;}
  var a=sh(gl.VERTEX_SHADER,VS),b=sh(gl.FRAGMENT_SHADER,FS);if(!a||!b)return;
  var pr=gl.createProgram();gl.attachShader(pr,a);gl.attachShader(pr,b);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
  var U={};['T','P','A','W','G','Q','R','O','S','K','X','N'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k);});
  var nx=30,ny=32,vs=[],ix=[],i,j;for(j=0;j<=ny;j++)for(i=0;i<=nx;i++)vs.push(i/nx,j/ny);for(j=0;j<ny;j++)for(i=0;i<nx;i++){var o=j*(nx+1)+i;ix.push(o,o+1,o+nx+1,o+1,o+nx+2,o+nx+1);}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vs),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(pr,'u');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  L.forEach(function(m,n){var t=document.createElement('canvas');t.width=Math.round(m.w*2.4);t.height=Math.round(m.h*2.4);m.f(t.getContext('2d'),t.width,t.height);m.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,m.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,t);
    [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(z){gl.texParameteri(gl.TEXTURE_2D,z[0],z[1]);});
    m.P=n*2.17+.6;m.off=[31,4,17,0,38,9,24][n];m.next=m.d.map(function(){return .4+Math.random()*3;});});
  function hgt(m,x,d,T,W,G){var s=m.a*(1-.5*W),P=m.P,z=(Math.sin(x*4.2+T*1.55+P+d*1.6)*.55+Math.sin(x*8.3-T*1.15+P*1.7+d*2.4)*.24+Math.sin(d*5.2-T*2.5+P+x*1.3)*.34*G)*Math.pow(d,1.25)*s*G;
    return z+(Math.cos(x*23+P*2+Math.sin(d*2+P)*.5+Math.sin(T*.6+P)*.25)*.15+Math.cos(x*12.5+P)*.13)*(.25+.75*d)*(1+.35*W);}
  function at(m,x,d,T,W,G,O,K,sc){var z=hgt(m,x,d,T,W,G),h=m.h*sc,q=G*m.a*(1-.45*W),px=(x-.5)*m.w*sc+d*d*h*(.055*q+.02*Math.sin(T*.9+m.P)*q)+z*h*.075,py=d*h*(1+.012*W)+z*h*.085*d-d*d*h*.012*q;px*=1-.035*d*(1+Math.cos(m.P));return[px-py*K+O[0],py+px*K+O[1]];}

  /* wet cloth: soaked, then about half a minute of drying from the top down, a dry spell, and damp again */
  function wet(m,t){var c=(t+m.off)%62;return c<34?Math.pow(1-c/34,.8):c<55?0:(c-55)/7;}
  function gust(t){return Math.max(.3,.78+.3*Math.sin(t*.37)+.22*Math.sin(t*.83+1.3)+.12*Math.sin(t*1.9+.4));}
  var VW,VH,sc,ox,dp,drops=[],spl=[];
  function size(){dp=Math.min(2,devicePixelRatio||1);VW=box.clientWidth;VH=box.clientHeight;[cv,ov].forEach(function(c){c.width=Math.round(VW*dp);c.height=Math.round(VH*dp);});gl.viewport(0,0,cv.width,cv.height);sc=Math.max(VW/1600,VH/400);ox=(VW-1600*sc)/2;}
  function rope(x,t){var q=(x-ox)/sc/1600;return(34+248*q*(1-q)+Math.sin(q*Math.PI)*(1.6*Math.sin(t*.9)+1.1*Math.sin(t*1.7+q*5)))*sc;}
  function draw(t,dt){
    var G=gust(t);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(U.T,t);gl.uniform2f(U.R,VW,VH);gl.uniform1i(U.X,0);gl.uniform1f(U.N,1);
    g2.setTransform(dp,0,0,dp,0,0);g2.clearRect(0,0,VW,VH);
    var x,st=Math.max(4,6*sc);function line(w,c,dy){g2.beginPath();for(x=-4;x<=VW+8;x+=14)g2.lineTo(x,rope(x,t)+dy);g2.lineWidth=w*sc;g2.strokeStyle=c;g2.stroke();}
    line(4.6,'#5e4419',.6*sc);line(3.6,'#c89a4a',0);line(1.1,'rgba(255,233,180,.75)',-.9*sc);
    g2.lineWidth=.9*sc;g2.strokeStyle='rgba(84,58,18,.7)';g2.beginPath();for(x=((ox%st)+st)%st-st;x<VW+st;x+=st){var ry=rope(x,t);g2.moveTo(x-1.4*sc,ry+1.7*sc);g2.lineTo(x+1.4*sc,ry-1.7*sc);}g2.stroke();
    L.forEach(function(m){
      var cx=ox+m.x*sc,w=wet(m,t);if(cx+m.w*sc<-40||cx-m.w*sc>VW+40)return;
      var K=(rope(cx+20,t)-rope(cx-20,t))/40,O=[cx,rope(cx,t)-1.5*sc];
      gl.bindTexture(gl.TEXTURE_2D,m.t);gl.uniform1f(U.P,m.P);gl.uniform1f(U.A,m.a);gl.uniform1f(U.W,w);gl.uniform1f(U.G,G);gl.uniform3f(U.Q,m.p[0],m.p[1],m.p[2]==null?-1:m.p[2]);gl.uniform2f(U.O,O[0],O[1]);gl.uniform2f(U.S,m.w*sc,m.h*sc);gl.uniform1f(U.K,K);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0);
      m.p.forEach(function(p){var px=cx+(p-.5)*m.w*sc,py=rope(px,t);g2.save();g2.translate(px,py);g2.rotate(K+Math.sin(t*1.3+m.P+p*4)*.03);g2.scale(sc,sc);var q=g2.createLinearGradient(-4,0,4,0);q.addColorStop(0,'#e9c484');q.addColorStop(.45,'#c4924a');q.addColorStop(1,'#7d5420');g2.fillStyle='rgba(0,0,0,.25)';g2.fillRect(-2.6,-8,7.4,27);g2.fillStyle=q;g2.beginPath();g2.moveTo(-3.2,-11);g2.lineTo(3.2,-11);g2.lineTo(4,17);g2.lineTo(.7,17);g2.lineTo(0,9);g2.lineTo(-.7,17);g2.lineTo(-4,17);g2.closePath();g2.fill();g2.fillStyle='#8d949c';g2.fillRect(-4.3,-1.6,8.6,2.1);g2.fillStyle='rgba(255,255,255,.6)';g2.fillRect(-4.3,-1.6,8.6,.7);g2.restore();});
      if(dt)m.d.forEach(function(x,i){if(w<.12)return;m.next[i]-=dt*(.35+1.5*w*w);if(m.next[i]<=0){m.next[i]=.9+Math.random()*2.6;drops.push({m:m,x:x+(Math.random()-.5)*.03,d:/^(0?\.05|0?\.95)$/.test(x)&&m.w>200?.515:.975,r:0,R:(2+Math.random()*1.3)*Math.max(sc,.85),g:.7+Math.random()*.9,vy:0});}});
      m._=[w,G,O,K];
    });
    drops=drops.filter(function(d){
      if(!d.f){d.r+=d.R/d.g*dt;var q=at(d.m,d.x,d.d,t,d.m._[0],d.m._[1],d.m._[2],d.m._[3],sc);d.vx=d.px==null?0:(q[0]-d.px)/Math.max(dt,.008);d.px=q[0];d.py=q[1];if(d.r>=d.R){d.f=1;d.vx=Math.max(-26,Math.min(26,d.vx*.5));}}
      else{d.vy+=1050*sc*dt;d.vx+=G*7*dt;d.px+=d.vx*dt;d.py+=d.vy*dt;}
      if(d.py>VH-3){for(var i=0;i<4;i++)spl.push({x:d.px,y:VH-2,vx:(Math.random()-.5)*70*sc,vy:-(40+Math.random()*70)*sc,a:1,r:d.r*.42});return false;}
      var s=Math.min(1.9,1+d.vy/620),r=d.r;g2.save();g2.translate(d.px,d.py);g2.beginPath();
      if(!d.f||d.vy<90){g2.moveTo(0,-r*1.7);g2.bezierCurveTo(r*.35,-r*.7,r,-r*.1,r,r*.45);g2.arc(0,r*.45,r,0,Math.PI);g2.bezierCurveTo(-r,-r*.1,-r*.35,-r*.7,0,-r*1.7);}else g2.ellipse(0,0,r*.82/Math.sqrt(s),r*s,0,0,7);
      var g=g2.createLinearGradient(0,-r*1.6,0,r*1.5);g.addColorStop(0,'rgba(190,215,250,.35)');g.addColorStop(.6,'rgba(205,228,255,.6)');g.addColorStop(1,'rgba(240,249,255,.95)');g2.fillStyle=g;g2.fill();g2.beginPath();g2.arc(-r*.3,-r*.05,Math.max(.4,r*.24),0,7);g2.fillStyle='rgba(255,255,255,.95)';g2.fill();g2.restore();return true;});
    spl=spl.filter(function(p){p.vy+=420*sc*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a-=dt*3.2;if(p.a<=0||p.y>VH+2)return false;g2.globalAlpha=p.a*.8;g2.fillStyle='#d9e9ff';g2.beginPath();g2.arc(p.x,p.y,Math.max(.5,p.r),0,7);g2.fill();g2.globalAlpha=1;return true;});
  }
  svg.parentNode.insertBefore(box,svg);size();svg.style.display='none';
  var on=false,last=0,t=0,raf=0;
  function loop(n){raf=0;if(!on||document.hidden){last=0;return;}var dt=last?Math.min(.05,(n-last)/1000):0;last=n;t+=dt;draw(t,dt);raf=requestAnimationFrame(loop);}
  function go(){if(!raf&&on&&!document.hidden&&!still)raf=requestAnimationFrame(loop);}
  draw(0,0);addEventListener('resize',function(){size();draw(t,0);});
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();on=false;box.remove();svg.style.display='';});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){on=e[0].isIntersecting;last=0;go();}).observe(box);else{on=true;go();}
  document.addEventListener('visibilitychange',function(){last=0;go();});
  box.nkStep=function(s){for(var k=0;k<s*60;k++){t+=1/60;draw(t,1/60);}};
})();
