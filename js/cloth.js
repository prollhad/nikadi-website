/* The clothes line on the services page: real-looking cloth (WebGL), wind, wet cloth that drips and then dries.
   Loaded only on services.html. Without WebGL the drawn line (SVG) stays. */
(function(){
  var svg=document.querySelector('.sv-line');if(!svg)return;
  var box=document.createElement('div');box.className='sv-line cloth';box.setAttribute('role','img');box.setAttribute('aria-label','Fresh clothes drying on a line in the wind');
  var cv=document.createElement('canvas'),ov=document.createElement('canvas');box.appendChild(cv);box.appendChild(ov);
  var rn=document.createElement('canvas'),g3;rn.className='cl-rain';rn.setAttribute('aria-hidden','true'); /* falling drops: over the whole window, behind the text and cards */
  var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true});if(!gl||!(gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)||{}).precision)return;
  var g2=ov.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- the garments, drawn once as fabric ---------- */
  function rnd(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
  function P2(w,h,a){var p=new Path2D(),i,q;for(i=0;i<a.length;i++){q=a[i].slice(1).map(function(v,k){return v*(k%2?h:w);});p[a[i][0]==='M'?'moveTo':a[i][0]==='L'?'lineTo':a[i][0]==='Q'?'quadraticCurveTo':'bezierCurveTo'].apply(p,q);}return p;}
  function grain(c,w,h,n,a,sz){var r=rnd(17),i;for(i=0;i<n;i++){c.fillStyle=(r()>.5?'rgba(255,255,255,':'rgba(20,20,40,')+(a*r()).toFixed(3)+')';c.fillRect(r()*w,r()*h,sz,sz*(1+r()));}}
  function glow(c,x,y,rx,ry,col){c.save();c.translate(x,y);c.scale(rx,ry);var g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
  function seam(c,p,col,lw,dash){c.save();if(dash)c.setLineDash(dash);c.lineWidth=lw;c.strokeStyle=col;c.lineCap='butt';c.stroke(p);c.restore();}
  /* T-shirt, hung by the shoulders */
  function tee(o){return function(c,w,h){
    var body=P2(w,h,[['M',.265,.012],['L',.385,.004],['C',.42,.085,.58,.085,.615,.004],['L',.735,.012],['C',.80,.03,.845,.075,.875,.13],['L',.992,.345],['Q',.93,.40,.845,.418],['L',.775,.285],['C',.772,.5,.778,.75,.782,.985],['Q',.5,1.0,.218,.985],['C',.222,.75,.228,.5,.225,.285],['L',.155,.418],['Q',.07,.40,.008,.345],['L',.125,.13],['C',.155,.075,.20,.03,.265,.012]]);body.closePath();
    var back=P2(w,h,[['M',.385,.004],['C',.44,.03,.56,.03,.615,.004],['C',.58,.085,.42,.085,.385,.004]]);c.fillStyle=o.in;c.fill(back);
    c.save();c.clip(body);c.fillStyle=o.c;c.fillRect(0,0,w,h);
    if(o.stripe){c.fillStyle=o.stripe;for(var i=0;i<11;i++)c.fillRect(0,h*(.175+i*.066),w,h*.022);}
    glow(c,w*.225,h*.36,w*.06,h*.2,o.sh);glow(c,w*.775,h*.36,w*.06,h*.2,o.sh);glow(c,w*.42,h*.3,w*.22,h*.24,'rgba(255,255,255,.10)');
    seam(c,P2(w,h,[['M',.265,.012],['C',.225,.09,.215,.19,.225,.285]]),o.sh,1.3);seam(c,P2(w,h,[['M',.735,.012],['C',.775,.09,.785,.19,.775,.285]]),o.sh,1.3);
    seam(c,P2(w,h,[['M',.022,.325],['Q',.085,.375,.165,.397]]),o.st,.8,[2.4,1.8]);seam(c,P2(w,h,[['M',.978,.325],['Q',.915,.375,.835,.397]]),o.st,.8,[2.4,1.8]);
    seam(c,P2(w,h,[['M',.21,.958],['Q',.5,.973,.79,.958]]),o.st,.8,[2.4,1.8]);seam(c,P2(w,h,[['M',.21,.965],['Q',.5,.98,.79,.965]]),o.st,.6,[2.4,1.8]);
    var rib=P2(w,h,[['M',.385,.004],['C',.42,.085,.58,.085,.615,.004]]);seam(c,rib,o.rib,h*.052);seam(c,rib,o.sh,h*.052,[.8,2.2]);seam(c,P2(w,h,[['M',.365,.004],['C',.405,.115,.595,.115,.635,.004]]),o.st,.8,[2.4,1.8]);
    if(o.pocket){var k=P2(w,h,[['M',.565,.235],['L',.685,.235],['L',.685,.345],['L',.625,.37],['L',.565,.345]]);k.closePath();c.fillStyle='rgba(0,0,0,.05)';c.fill(k);seam(c,k,o.st,.9,[2.2,1.6]);seam(c,P2(w,h,[['M',.565,.252],['L',.685,.252]]),o.st,.8);}
    grain(c,w,h,5200,.055,.9);c.restore();};}
  /* jeans and chinos, hung by the waistband */
  function trousers(o){return function(c,w,h){
    var p=P2(w,h,[['M',.13,.012],['Q',.5,.034,.87,.012],['L',.89,.075],['C',.93,.18,.955,.27,.955,.36],['C',.955,.58,.93,.80,.925,.985],['Q',.80,.998,.665,.988],['C',.655,.76,.60,.52,.515,.335],['L',.485,.335],['C',.40,.52,.345,.76,.335,.988],['Q',.20,.998,.075,.985],['C',.07,.80,.045,.58,.045,.36],['C',.045,.27,.07,.18,.11,.075]]);p.closePath();
    c.fillStyle=o.in;c.fill(P2(w,h,[['M',.14,.012],['Q',.5,-.012,.86,.012],['Q',.5,.034,.14,.012]]));
    c.save();c.clip(p);c.fillStyle=o.c;c.fillRect(0,0,w,h);
    if(o.denim){c.lineWidth=.55;for(var i=-h;i<w+h;i+=1.7){c.strokeStyle=i%3.4<1.7?'rgba(200,220,255,.10)':'rgba(5,12,40,.16)';c.beginPath();c.moveTo(i,0);c.lineTo(i-h*.55,h);c.stroke();}
      glow(c,w*.27,h*.42,w*.15,h*.24,'rgba(168,198,240,.42)');glow(c,w*.73,h*.42,w*.15,h*.24,'rgba(168,198,240,.42)');glow(c,w*.22,h*.72,w*.10,h*.12,'rgba(168,198,240,.22)');glow(c,w*.78,h*.72,w*.10,h*.12,'rgba(168,198,240,.22)');
      [[.30,1],[.70,-1]].forEach(function(q){for(var k=0;k<4;k++)seam(c,P2(w,h,[['M',.5-q[1]*.06,.27+k*.022],['Q',q[0],.262+k*.03,q[0]-q[1]*.17,.235+k*.034]]),'rgba(190,215,250,.055)',5.5);});}
    else{glow(c,w*.27,h*.45,w*.13,h*.36,'rgba(255,255,255,.14)');glow(c,w*.73,h*.45,w*.13,h*.36,'rgba(255,255,255,.14)');seam(c,P2(w,h,[['M',.255,.10],['C',.23,.4,.215,.7,.205,.985]]),'rgba(90,65,30,.30)',1.2);seam(c,P2(w,h,[['M',.745,.10],['C',.77,.4,.785,.7,.795,.985]]),'rgba(90,65,30,.30)',1.2);}
    glow(c,w*.5,h*.36,w*.12,h*.09,o.sh);
    /* waistband, loops, button */
    c.fillStyle=o.wb;c.fill(P2(w,h,[['M',.10,.0],['L',.90,.0],['L',.885,.073],['Q',.5,.096,.115,.073]]));seam(c,P2(w,h,[['M',.115,.073],['Q',.5,.096,.885,.073]]),o.st,.9,o.d);seam(c,P2(w,h,[['M',.13,.021],['Q',.5,.044,.87,.021]]),o.st,.8,o.d);
    [.235,.375,.625,.765].forEach(function(x){c.fillStyle=o.wb;c.fillRect(w*x-2.6,h*.014,5.2,h*.078);c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=.6;c.strokeRect(w*x-2.6,h*.014,5.2,h*.078);seam(c,P2(w,h,[['M',x-.009,.018],['L',x-.009,.088],['M',x+.009,.018],['L',x+.009,.088]]),o.st,.5,[1.6,1.2]);});
    c.beginPath();c.arc(w*.5,h*.056,3.1,0,7);c.fillStyle=o.bt;c.fill();c.beginPath();c.arc(w*.5-.8,h*.056-.8,1.1,0,7);c.fillStyle='rgba(255,255,255,.75)';c.fill();
    /* fly and pockets */
    seam(c,P2(w,h,[['M',.5,.085],['L',.5,.335]]),'rgba(0,0,0,.35)',1.1);seam(c,P2(w,h,[['M',.585,.088],['C',.588,.19,.58,.245,.505,.275]]),o.st,.9,o.d);
    if(o.denim){[[1],[-1]].forEach(function(z){var X=function(v){return z[0]>0?v:1-v;};c.fillStyle='rgba(10,22,60,.30)';c.fill(P2(w,h,[['M',X(.115),.085],['L',X(.335),.09],['C',X(.32),.15,X(.20),.175,X(.075),.172]]));
      [0,.012].forEach(function(e){seam(c,P2(w,h,[['M',X(.345+e),.09],['C',X(.33+e),.158+e*.6,X(.21),.186+e*.6,X(.07),.182+e*.6]]),o.st,.9,o.d);});[[.342,.099],[.082,.178]].forEach(function(q){c.beginPath();c.arc(w*X(q[0]),h*q[1],1.5,0,7);c.fillStyle='#d08a4a';c.fill();});});
      seam(c,P2(w,h,[['M',.19,.128],['L',.285,.125]]),o.st,.8,o.d);
      seam(c,P2(w,h,[['M',.105,.18],['C',.065,.3,.09,.7,.115,.985]]),o.st,.7,o.d);seam(c,P2(w,h,[['M',.895,.18],['C',.935,.3,.91,.7,.885,.985]]),o.st,.7,o.d);}
    else{seam(c,P2(w,h,[['M',.245,.09],['L',.075,.235]]),'rgba(70,50,20,.45)',1.4);seam(c,P2(w,h,[['M',.755,.09],['L',.925,.235]]),'rgba(70,50,20,.45)',1.4);seam(c,P2(w,h,[['M',.262,.092],['L',.09,.24]]),o.st,.6,o.d);seam(c,P2(w,h,[['M',.738,.092],['L',.91,.24]]),o.st,.6,o.d);}
    seam(c,P2(w,h,[['M',.06,.955],['L',.345,.958]]),o.st,.9,o.d);seam(c,P2(w,h,[['M',.655,.958],['L',.94,.955]]),o.st,.9,o.d);
    grain(c,w,h,6500,o.denim?.10:.05,.8);c.restore();};}
  /* towels: thick terry with a woven band, or a flat striped beach towel with tassels */
  function terry(o){return function(c,w,h){c.save();c.beginPath();c.roundRect?c.roundRect(w*.012,0,w*.976,h*.992,3):c.rect(w*.012,0,w*.976,h*.992);c.clip();c.fillStyle=o.c;c.fillRect(0,0,w,h);var r=rnd(23),i;
    for(i=0;i<15000;i++){c.fillStyle=r()>.52?o.hi:o.lo;c.beginPath();c.arc(r()*w,r()*h,.55+r()*.35,0,7);c.fill();}
    [[.80,.085]].forEach(function(b){c.fillStyle=o.band;c.fillRect(0,h*b[0],w,h*b[1]);c.fillStyle='rgba(255,255,255,.28)';for(i=0;i<w;i+=3){c.fillRect(i,h*(b[0]+.022),1.5,h*.012);c.fillRect(i+1.5,h*(b[0]+.05),1.5,h*.012);}c.fillStyle='rgba(0,0,0,.16)';c.fillRect(0,h*b[0]-1,w,1);c.fillRect(0,h*(b[0]+b[1]),w,1);});
    c.fillStyle='rgba(0,0,0,.07)';c.fillRect(0,0,w*.03,h);c.fillRect(w*.97,0,w*.03,h);c.fillRect(0,h*.975,w,1.2);c.restore();};}
  function beach(o){return function(c,w,h){var e=h*.935,r=rnd(5),i;c.save();c.beginPath();c.rect(w*.01,0,w*.98,e);c.clip();c.fillStyle=o.c;c.fillRect(0,0,w,h);
      [[.09,.012],[.115,.05],[.178,.012],[.60,.012],[.625,.035],[.672,.075],[.76,.035],[.807,.012]].forEach(function(s,k){c.fillStyle=k===5?o.b:o.a;c.fillRect(0,h*s[0],w,h*s[1]);});
      c.globalAlpha=.5;for(i=0;i<h;i+=2.2){c.fillStyle='rgba(255,255,255,.10)';c.fillRect(0,i,w,.8);}c.globalAlpha=1;grain(c,w,h,6000,.07,.9);c.restore();
      for(i=0;i<27;i++){var x=w*(.022+i*.0368),d=(r()-.5)*2;c.strokeStyle=o.c;c.lineWidth=2.1;c.lineCap='round';c.beginPath();c.moveTo(x,e-1);c.quadraticCurveTo(x+d,h*.96,x+d*1.4,h*(.982+r()*.012));c.stroke();c.beginPath();c.arc(x+d*.3,e+3,1.7,0,7);c.fillStyle=o.c;c.fill();c.strokeStyle='rgba(60,50,40,.28)';c.lineWidth=.5;c.beginPath();c.moveTo(x+.8,e+4);c.lineTo(x+d*1.4+.8,h*.98);c.stroke();}};}
  /* x centre on the line, size, pegs (0..1 across), drip points [across, down], softness, fabric */
  var L=[{x:150,w:138,h:196,p:[.08,.92],d:[[.1,.985],[.5,.985],[.9,.985]],a:.8,f:terry({c:'#8fa58c',hi:'rgba(226,238,220,.20)',lo:'rgba(50,72,52,.10)',band:'#e9e4d2'})},
    {x:336,w:206,h:212,p:[.30,.70],d:[[.25,.98],[.5,.985],[.76,.98],[.12,.40],[.88,.40]],a:.95,f:tee({c:'#f7f5f0',in:'#c9c6c0',rib:'#efece6',st:'rgba(120,116,110,.45)',sh:'rgba(90,90,105,.20)',pocket:true})},
    {x:566,w:152,h:262,p:[.17,.83],d:[[.1,.985],[.3,.985],[.69,.985],[.9,.985]],a:.62,f:trousers({denim:true,c:'#2c4a80',in:'#1a2c52',wb:'#2a467a',st:'rgba(226,160,84,.95)',d:[2.4,1.5],bt:'#c08648',sh:'rgba(8,16,46,.42)'})},
    {x:806,w:216,h:244,p:[.05,.5,.95],d:[[.04,.985],[.27,.985],[.5,.985],[.74,.985],[.96,.985]],a:1.15,f:beach({c:'#f6f1e6',a:'#27477c',b:'#d9785a'})},
    {x:1040,w:198,h:206,p:[.30,.70],d:[[.25,.98],[.5,.985],[.76,.98],[.88,.40]],a:.95,f:tee({c:'#cf6f55',in:'#8f4735',rib:'#c4664d',st:'rgba(110,42,26,.5)',sh:'rgba(80,20,12,.22)'})},
    {x:1258,w:150,h:260,p:[.17,.83],d:[[.1,.985],[.3,.985],[.7,.985],[.9,.985]],a:.68,f:trousers({c:'#c9b08a',in:'#8d7650',wb:'#c3a981',st:'rgba(120,92,50,.65)',d:[2,1.4],bt:'#6b4b26',sh:'rgba(84,58,22,.30)'})},
    {x:1456,w:196,h:206,p:[.30,.70],d:[[.25,.98],[.5,.985],[.12,.40]],a:.95,f:tee({c:'#f4f1ea',in:'#1c2f57',rib:'#24407a',stripe:'#24407a',st:'rgba(60,70,100,.5)',sh:'rgba(40,50,90,.20)'})}];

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
    'float s=.57+.70*max(l,0.);s*=.93+.12*clamp(z,-1.,1.);s*=mix(.80,1.,smoothstep(0.,.05,v.y));'+
    'vec3 k=b*mix(vec3(1.),vec3(.70,.73,.80),w*.82);k*=s;k+=b*vec3(.10,.07,.03)*max(-dx*.12,0.)*(1.-w);'+
    'float h=pow(max(dot(n,normalize(vec3(-.42,-.30,1.))),0.),46.);k+=vec3(.75,.84,1.)*h*w*.20;k*=N;gl_FragColor=vec4(k*c.a,c.a);}';
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,'precision highp float;'+s.replace('precision highp float;',''));gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(o));return null;}return o;}
  var a=sh(gl.VERTEX_SHADER,VS),b=sh(gl.FRAGMENT_SHADER,FS);if(!a||!b)return;
  var pr=gl.createProgram();gl.attachShader(pr,a);gl.attachShader(pr,b);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
  var U={};['T','P','A','W','G','Q','R','O','S','K','X','N'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k);});
  var nx=30,ny=32,vs=[],ix=[],i,j;for(j=0;j<=ny;j++)for(i=0;i<=nx;i++)vs.push(i/nx,j/ny);for(j=0;j<ny;j++)for(i=0;i<nx;i++){var o=j*(nx+1)+i;ix.push(o,o+1,o+nx+1,o+1,o+nx+2,o+nx+1);}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vs),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(pr,'u');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  L.forEach(function(m,n){var t=document.createElement('canvas');t.width=512;t.height=1024;var tc=t.getContext('2d');tc.scale(512/m.w,1024/m.h);m.f(tc,m.w,m.h);m.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,m.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,t);gl.generateMipmap(gl.TEXTURE_2D);
    [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(z){gl.texParameteri(gl.TEXTURE_2D,z[0],z[1]);});
    m.P=n*2.17+.6;m.off=[31,4,17,0,38,9,24][n];m.next=m.d.map(function(){return .4+Math.random()*3;});});
  function hgt(m,x,d,T,W,G){var s=m.a*(1-.5*W),P=m.P,z=(Math.sin(x*4.2+T*1.55+P+d*1.6)*.55+Math.sin(x*8.3-T*1.15+P*1.7+d*2.4)*.24+Math.sin(d*5.2-T*2.5+P+x*1.3)*.34*G)*Math.pow(d,1.25)*s*G;
    return z+(Math.cos(x*23+P*2+Math.sin(d*2+P)*.5+Math.sin(T*.6+P)*.25)*.15+Math.cos(x*12.5+P)*.13)*(.25+.75*d)*(1+.35*W);}
  function at(m,x,d,T,W,G,O,K,sc){var z=hgt(m,x,d,T,W,G),h=m.h*sc,q=G*m.a*(1-.45*W),px=(x-.5)*m.w*sc+d*d*h*(.055*q+.02*Math.sin(T*.9+m.P)*q)+z*h*.075,py=d*h*(1+.012*W)+z*h*.085*d-d*d*h*.012*q;px*=1-.035*d*(1+Math.cos(m.P));return[px-py*K+O[0],py+px*K+O[1]];}

  /* wet cloth: soaked, then about half a minute of drying from the top down, a dry spell, and damp again */
  function wet(m,t){var c=(t+m.off)%62;return c<34?Math.pow(1-c/34,.8):c<55?0:(c-55)/7;}
  function gust(t){return Math.max(.3,.78+.3*Math.sin(t*.37)+.22*Math.sin(t*.83+1.3)+.12*Math.sin(t*1.9+.4));}
  var VW,VH,sc,ox,dp,drops=[],dirty=false,bx=0,by=0,end=0;
  function size(){dp=Math.min(2,devicePixelRatio||1);VW=box.clientWidth;sc=VW<700?VW/750:VW/1640;VH=Math.ceil(440*sc);box.style.height=VH+'px';/* the space follows the size of the clothes, so nothing is ever cut */[cv,ov].forEach(function(c){c.width=Math.round(VW*dp);c.height=Math.round(VH*dp);});gl.viewport(0,0,cv.width,cv.height);rn.width=Math.round(innerWidth*dp);rn.height=Math.round((rn.clientHeight||innerHeight)*dp);var b=box.getBoundingClientRect(),f=document.querySelector('footer');bx=b.left;by=b.top+scrollY;end=(f?f.getBoundingClientRect().top+scrollY:document.documentElement.scrollHeight)-by;ox=VW<700?VW/2-803*sc:(VW-1600*sc)/2;}
  function rope(x,t){var q=(x-ox)/sc/1600;return(34+248*q*(1-q)+Math.sin(q*Math.PI)*(1.6*Math.sin(t*.9)+1.1*Math.sin(t*1.7+q*5)))*sc;}
  function draw(t,dt,off){
    if(!off)cloth(t,dt);rain(t,dt);
  }
  function cloth(t,dt){
    var G=gust(t);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(U.T,t);gl.uniform2f(U.R,VW,VH);gl.uniform1i(U.X,0);gl.uniform1f(U.N,1);
    g2.setTransform(dp,0,0,dp,0,0);g2.clearRect(0,0,VW,VH);
    var x,st=Math.max(4,6*sc);function line(w,c,dy){g2.beginPath();for(x=-4;x<=VW+8;x+=14)g2.lineTo(x,rope(x,t)+dy);g2.lineWidth=w*sc;g2.strokeStyle=c;g2.stroke();}
    line(4.6,'#5e4419',.6*sc);line(3.6,'#c89a4a',0);line(1.1,'rgba(255,233,180,.75)',-.9*sc);
    g2.lineWidth=.9*sc;g2.strokeStyle='rgba(84,58,18,.7)';g2.beginPath();for(x=((ox%st)+st)%st-st;x<VW+st;x+=st){var ry=rope(x,t);g2.moveTo(x-1.4*sc,ry+1.7*sc);g2.lineTo(x+1.4*sc,ry-1.7*sc);}g2.stroke();
    L.forEach(function(m){
      var cx=ox+m.x*sc,w=wet(m,t);if(VW<700&&(m.x<500||m.x>1100)){m._=null;return;} /* phone: the three in the middle, whole */
      var K=(rope(cx+20,t)-rope(cx-20,t))/40,O=[cx,rope(cx,t)-1.5*sc];
      gl.bindTexture(gl.TEXTURE_2D,m.t);gl.uniform1f(U.P,m.P);gl.uniform1f(U.A,m.a);gl.uniform1f(U.W,w);gl.uniform1f(U.G,G);gl.uniform3f(U.Q,m.p[0],m.p[1],m.p[2]==null?-1:m.p[2]);gl.uniform2f(U.O,O[0],O[1]);gl.uniform2f(U.S,m.w*sc,m.h*sc);gl.uniform1f(U.K,K);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0);
      m.p.forEach(function(p){var px=cx+(p-.5)*m.w*sc,py=rope(px,t);g2.save();g2.translate(px,py);g2.rotate(K+Math.sin(t*1.3+m.P+p*4)*.03);g2.scale(sc,sc);var q=g2.createLinearGradient(-4,0,4,0);q.addColorStop(0,'#e9c484');q.addColorStop(.45,'#c4924a');q.addColorStop(1,'#7d5420');g2.fillStyle='rgba(0,0,0,.25)';g2.fillRect(-2.6,-8,7.4,27);g2.fillStyle=q;g2.beginPath();g2.moveTo(-3.2,-11);g2.lineTo(3.2,-11);g2.lineTo(4,17);g2.lineTo(.7,17);g2.lineTo(0,9);g2.lineTo(-.7,17);g2.lineTo(-4,17);g2.closePath();g2.fill();g2.fillStyle='#8d949c';g2.fillRect(-4.3,-1.6,8.6,2.1);g2.fillStyle='rgba(255,255,255,.6)';g2.fillRect(-4.3,-1.6,8.6,.7);g2.restore();});
      if(dt)m.d.forEach(function(x,i){if(w<.12)return;m.next[i]-=dt*(.35+1.5*w*w);if(m.next[i]<=0){m.next[i]=.9+Math.random()*2.6;drops.push({m:m,x:x[0]+(Math.random()-.5)*.03,d:x[1]-.008,r:0,R:(2+Math.random()*1.3)*Math.max(sc,.85),g:.7+Math.random()*.9,vy:0});}});
      m._=[w,G,O,K];
    });
  }
  function rain(t,dt){
    var top=by-scrollY,Hh=rn.height/dp;if(dirty){g3.setTransform(1,0,0,1,0,0);g3.clearRect(0,0,rn.width,rn.height);dirty=false;}
    drops=drops.filter(function(d){
      if(!d.f){if(top+VH<0||!d.m._)return false;d.r+=d.R/d.g*dt;var q=at(d.m,d.x,d.d,t,d.m._[0],d.m._[1],d.m._[2],d.m._[3],sc);d.vx=d.px==null?0:(q[0]-d.px)/Math.max(dt,.008);d.px=q[0];d.py=q[1];if(d.r>=d.R){d.f=1;d.vx=Math.max(-26,Math.min(26,d.vx*.5));}}
      else{d.vy=Math.min(820,d.vy+1050*sc*dt);d.vx+=(9*Math.sin(t*.8+d.R*9)-d.vx*.6)*dt;d.px+=d.vx*dt;d.py+=d.vy*dt;}
      if(d.py>end||d.py+top>Hh+40)return false; // out of the window, or at the end of the page
      var c=d.f?g3:g2,r=d.r,s=Math.min(2.3,1+d.vy/520);if(d.f)dirty=true;c.save();if(d.f){c.setTransform(dp,0,0,dp,0,0);c.translate(d.px+bx,d.py+top);}else c.translate(d.px,d.py);c.beginPath();
      if(!d.f||d.vy<90){c.moveTo(0,-r*1.7);c.bezierCurveTo(r*.35,-r*.7,r,-r*.1,r,r*.45);c.arc(0,r*.45,r,0,Math.PI);c.bezierCurveTo(-r,-r*.1,-r*.35,-r*.7,0,-r*1.7);}else c.ellipse(0,0,r*.82/Math.sqrt(s),r*s,0,0,7);
      var g=c.createLinearGradient(0,-r*1.6,0,r*1.5);g.addColorStop(0,'rgba(190,215,250,.35)');g.addColorStop(.6,'rgba(205,228,255,.6)');g.addColorStop(1,'rgba(240,249,255,.95)');c.fillStyle=g;c.fill();c.beginPath();c.arc(-r*.3,-r*.05,Math.max(.4,r*.24),0,7);c.fillStyle='rgba(255,255,255,.95)';c.fill();c.restore();return true;});
  }
  g3=rn.getContext('2d');svg.parentNode.insertBefore(box,svg);svg.closest('section').parentNode.insertBefore(rn,svg.closest('section'));size();svg.style.display='none';
  var on=false,last=0,t=0,raf=0;
  function loop(n){raf=0;if((!on&&!drops.length)||document.hidden){last=0;return;}var dt=last?Math.min(.05,(n-last)/1000):0;last=n;t+=dt;draw(t,dt,!on);raf=requestAnimationFrame(loop);}
  function go(){if(!raf&&on&&!document.hidden&&!still)raf=requestAnimationFrame(loop);}
  draw(0,0);var rw=innerWidth;addEventListener('resize',function(){if(innerWidth===rw&&Math.abs(rn.height/dp-innerHeight)<160)return;rw=innerWidth;size();draw(t,0);});addEventListener('load',function(){size();draw(t,0);});
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();on=false;drops=[];box.remove();rn.remove();svg.style.display='';});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){on=e[0].isIntersecting;go();}).observe(box);else{on=true;go();}
  document.addEventListener('visibilitychange',function(){last=0;go();});
  box.nkStep=function(s){for(var k=0;k<s*60;k++){t+=1/60;draw(t,1/60);}};
})();
