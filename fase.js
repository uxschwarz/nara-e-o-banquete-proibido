const especialTempo=1.5
const fim=24000, chao=746, limite=fim-1600
const tipos={centro:[520,131,114,.02,.98],pufe:[212,124,103,.17,.83],sofa:[590,276,143,.16,.9],poltrona:[320,276,143,.2,.79],rack:[525,189,163,.03,.97],cadeira:[179,282,143,.1,.9],jantar:[630,290,247,.11,.89]}
const nomes=['queijo','coxinha','bolinha','carne'],valor=[25,30,30,50]
const clamp=(a,b,c)=>Math.min(c,Math.max(b,a))
function partida(){
 let s={x:156,y:chao,v:0,j:0,d:1,cam:0,t:0,hp:5,pts:0,num:0,kills:0,inv:0,pet:false,shot:null,lock:0,act:'',anim:0,land:0,passo:0,f:12,estado:'jogo',m:[],food:[],en:[],fx:[],evento:[],agarrado:null}
 function mov(n,x){let [w,h,a,l,r]=tipos[n];s.m.push({n,x,w,h,l:x+w*l,r:x+w*r,y:chao-a})}
 function item(x,y,k,hidden=false){s.food.push({x,y,k,hidden,done:false})}
 function guest(x,i,final=false){
  const visual=[2,3,4,0,1][s.en.length%5]
  s.en.push({base:x,x,d:-1,k:i%3,visual,hp:3,step:0,dead:0,final,flash:0,reach:0})
 }
 const sets=['pufe centro poltrona','centro pufe sofa','sofa poltrona centro','poltrona sofa pufe','pufe rack centro','rack poltrona pufe','poltrona centro sofa','sofa pufe poltrona','centro poltrona cadeira','cadeira centro rack']
 for(let i=0;i<14;i++){
 let x=i*1600,group=sets[Math.floor(i*10/14)].split(' ')
 if(i===2)group=['centro','pufe','poltrona']
 if(i===9)group=['poltrona','centro','pufe']
 if(i===4)group=['cadeira','poltrona','centro']
 const total=group.reduce((a,n)=>a+tipos[n][0],0)
 const gap=Math.min(155,(1600-total)/3)
 let cursor=x+gap/2
 group.forEach((n,j)=>{mov(n,cursor);let b=s.m.at(-1)
 if(j===1||i%3===0&&j===0||i===0&&j===2)item(cursor+b.w/2,b.y-65,(i+j)%4)
 if(n==='sofa'&&(i===3||i===10))item(cursor+140,b.y-46,3,true)
 if([1,5,9,13].includes(i)&&j===0)item(cursor+b.w/2,b.y-55,4)
 cursor+=b.w+gap})
 if(i>0)guest(x+855,i)
 if(i===6||i===10||i===12)guest(x+1390,i+1)
 }
 mov('cadeira',fim-1320);mov('cadeira',fim-940);mov('jantar',fim-680)
 for(let [i,[x,y]] of [[180,685],[366,539],[558,680],[745,535],[996,440],[1132,438]].entries())item(limite+x,y,i%4)
 guest(limite+515,1,true);guest(limite+1050,2,true)
 return s
}
function pop(s,x,y,msg){s.fx.push({x,y,msg,life:.85})}
function knock(s,e,n){
 if(e.hp<=0)return
 e.hp=Math.max(0,e.hp-n);e.flash=.29
 if(!e.hp){e.dead=.48;s.kills++;pop(s,e.x,460,'✦');s.evento.push('sumiu')}
}
function restantes(s){return s.en.filter(e=>e.final&&e.hp>0).length}
function alvo(s,r){return s.en.filter(e=>e.hp&&Math.abs(e.x-s.x)<r&&(e.x-s.x)*s.d>=-35).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0]}
function acao(s,k){
 if(s.estado!=='jogo')return
 if(k==='pulo'&&s.j<2&&s.lock<=0){
 s.v=s.j?-760:-875;s.j++;s.land=0;s.evento.push('salto');return}
 if(s.lock>0||s.anim>.06&&k!=='especial')return
 if(k==='latir'){
 s.act='latir';s.anim=.32;s.evento.push('au');let e=alvo(s,434);if(e)knock(s,e,1)
 }else if(k==='especial'&&!s.j){
 let e=alvo(s,187)
 if(!e){pop(s,s.x,548,'Chegue mais perto');return}
 s.x=clamp(e.x-s.d*65,s.cam+82,fim-88);s.y=chao;s.j=s.v=s.land=0;s.inv=0;e.flash=0;s.act=k;s.lock=s.anim=especialTempo;s.agarrado=e;e.d=-s.d;e.reach=0;s.evento.push('especial')
 }else if(k==='lancar'&&s.pet&&!s.shot){
 s.pet=false;s.shot={x:s.x+65*s.d,y:s.y-88,d:s.d,v:-280};s.act=k;s.anim=.33;s.evento.push('lancar')}
}
function atualizar(s,dt,dir,run,bark){
 if(s.estado!=='jogo')return
 s.t+=dt;s.anim-=dt;s.inv-=dt;s.lock-=dt;s.land-=dt
 if(s.agarrado&&s.anim<=0){knock(s,s.agarrado,3);s.agarrado=null;s.inv=Math.max(s.inv,.55)}
 if(s.anim<=0)s.act=''
 if(s.lock>0)dir=0
 if(dir)s.d=dir
 if(bark)acao(s,'latir')
 const delta=(s.act==='dano'?-s.d*308:dir*(run?358:169))*dt
 s.passo+=Math.abs(delta);s.x=clamp(s.x+delta,s.cam+82,fim-88)
 s.cam=clamp(s.x-543,s.cam,limite)
 const old=s.y;s.v+=1840*dt;s.y+=s.v*dt
 let floor=chao
 for(let b of s.m)if(s.x>=b.l-20&&s.x<=b.r+20&&old<=b.y+.1&&s.y>=b.y&&s.v>=0)floor=Math.min(floor,b.y)
 if(s.y>=floor){
 if(s.j)s.land=.085
 s.y=floor;s.v=0;s.j=0
 }else if(!s.j)s.j=1
 if(s.shot){let b=s.shot;b.x+=b.d*910*dt;b.v+=1100*dt;b.y+=b.v*dt
 let e=s.en.find(e=>e!==s.agarrado&&e.hp&&Math.abs(e.x-b.x)<88&&b.y>240&&b.y<chao)
 if(e)knock(s,e,3)
 if(e||b.y>chao||Math.abs(b.x-s.x)>1400)s.shot=null}
 for(let e of s.en){
 e.flash-=dt;e.dead-=dt;if(!e.hp||e===s.agarrado)continue
 let dist=Math.abs(e.x-s.x),rad=e.final?116:183
 if(dist<220&&e.k!==0){e.d=Math.sign(s.x-e.x)||1;e.reach+=dt}
 else {e.reach=0;if(Math.abs(e.x-e.base)>=rad)e.d=e.x>e.base?-1:1}
 let dx=e.d*(e.reach?46:68+e.k*13)*dt
 e.x=clamp(e.x+dx,e.base-rad,e.base+rad);e.step+=Math.abs(dx)
 if(s.inv<=0&&s.lock<=0&&s.y>chao-(e.reach>.33?238:180)&&dist<(e.reach>.33?150:92)){
 s.hp--;s.inv=2;s.d=e.x>s.x?1:-1;s.lock=s.anim=.31;s.act='dano';s.evento.push('dano')
 if(!s.hp){s.captor=e;s.estado='derrota';return}
 }}
 for(let a of s.food){
 if(a.done||Math.abs(a.x-s.x)>81||Math.abs(a.y-(s.y-55))>71)continue
 if(a.k===4){if(s.pet)continue;s.pet=true;pop(s,a.x,a.y,'Pelúcia!')}
 else {let n=a.hidden?100:valor[a.k];s.num++;s.pts+=n;
 pop(s,a.x,a.y,'+'+n);if(!s.act&&!s.pet&&!s.j){s.anim=.24;s.act='comer'}}
 a.done=true;s.evento.push('item')}
 s.fx=s.fx.filter(a=>(a.life-=dt)>0)
 if(!s.agarrado&&s.num>=6&&!restantes(s)&&Math.abs(s.x-(fim-252))<140&&s.y<=509&&s.y>=370){s.pts+=1000;s.estado='vitoria';return}
 const walk=Math.floor(s.passo/(run?31:21))%4
 // Em movimento, o latido usa som e ondas sem substituir a passada ou o salto.
 const latidoParado=s.act==='latir'&&!dir&&!s.j
 s.f=s.act==='especial'?20:s.act==='dano'?15:latidoParado?(s.pet?34:14):s.act==='lancar'?19:s.act==='comer'?(s.anim>.12?16:17):s.j?(s.pet?29:9)+(s.j===2&&s.v< -630?1:s.v< -210?0:s.v>210?2:1):s.land>0?(s.pet?33:8):dir?(s.pet?(run?[24,28,30,31]:[26,27,24,25]):run?[4,5,6,7]:[3,1,0,2])[walk]:s.pet?32:s.t%3<.15?13:12
}
if(typeof module!=='undefined')module.exports={partida,atualizar,acao,restantes,fim,limite}

