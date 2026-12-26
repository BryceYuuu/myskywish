import {DistrictModel,signs,ivory,wood,slate,tau,type V} from '../district-kit';
import {walkers} from '../street-life';
import {bed,bronze,burner,dark,granite,hangingLight,pale,saffron,sign,stair,stoneLamp} from './details';

function moonGate(m:DistrictModel,x:number,z:number){
  const board=(a:number,r:number,f:number):V=>[x+r*Math.cos(a),.85+r*Math.sin(a),z+f];
  // Each quadrant runs to the square edge. The aperture is open all the way
  // through, so the view to the rear courtyard stays visible through the gate.
  for(let i=0;i<4;i++){
    m.surface(Array.from({length:9},(_,j)=>{
      const a=tau*(i-.5+j/8)/4,r=.604/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
      return [board(a,.545,.119),board(a,r,.119),board(a,r,-.119),board(a,.545,-.119)];
    }),0xe9e7dd,14);
  }
  m.surface(Array.from({length:33},(_,j)=>[board(tau*j/32,.542,.124),board(tau*j/32,.594,.124)]),slate,0,false);
  for(const s of signs){
    m.box(x+s*1.071,.24,z,.936,1.214,.238,0xe9e7dd,14);
    m.box(x+s*1.071,.24,z,.957,.155,.285,granite,14);
    m.box(x+s*1.198,.631,z+.123,.337,.389,.023,slate);
    for(let k=-1;k<=1;k++)m.box(x+s*1.198+k*.083,.634,z+.139,.023,.386,.029,ivory);
  }
  m.surface([[-.24,1.438],[0,1.682],[.24,1.438]].map(([d,h]):V[]=>
    [-1,-.74,0,.74,1].map(u=>[x+1.672*u,h+.14*u**8,z+d])),slate,2,false);
  m.box(x,1.68,z,3.35,.048,.084,dark);
}

export function dali(m:DistrictModel){
  // The plastered pagodas have pale projecting courses. Leave the grey tile on
  // the separate halls behind them. No second mesh over the original roofs.
  for(let i=0;i<m.ink.length;i+=4){
    const j=i*.75,x=m.xyz[j],z=m.xyz[j+2];
    if(m.ink[i+3]!==2)continue;
    if(Math.abs(x)<1.5&&Math.abs(z+1.4)<1.51 || Math.abs(Math.abs(x)-3.68)<1.16&&Math.abs(z-1.24)<1.16){
      m.ink[i]=0xc6;m.ink[i+1]=0xb7;m.ink[i+2]=0x9b;
    }
  }
  m.box(0,.235,-1.4,3.011,.118,2.948,granite,14);
  m.box(0,.348,-1.4,2.79,.063,2.725,pale);
  stair(m,0,.24,.076,1.071,.168,4,.114);
  for(const s of signs){
    moonGate(m,s*3.362,-1.432);
    m.lathe(s*3.68,1.24,[[.234,1.279],[.333,1.274],[.366,1.215],[.366,0]],granite,14,8);
    stoneLamp(m,s*1.275,.351,-.113);
    stoneLamp(m,s*2.403,.241,2.106);
    m.box(s*6.722,.232,-1.437,3.633,1.162,.262,ivory,14);
    m.box(s*6.724,1.39,-1.437,3.754,.14,.423,slate,2);
    for(const [x,z,r] of [[6.285,1.607,.88],[7.79,-.43,1.147],[2.23,-3.1,.86],[4.842,-5.766,1.025]]){
      m.tree(s*x,.243,z,r);
    }
    m.blossom(s*5.629,.24,-.467,.676);
    bed(m,s*6.884,.242,3.26,2.838,.795);
    walkers(m,.245,[[s*2.04,1.3,0x65548a],[s*2.115,1.548,0x336986],[s*4.956,2.438,ivory]]);
  }
  // Raised screen in the centre of the rear enclosure.
  m.hall(0,.256,-5.15,4.67,1.876,1.793,slate,wood);
  sign(m,['崇','圣','寺'],0,1.644,-4.083,.219);
  stair(m,0,.24,-4.201,2.225,.16,4,.137);
  for(const s of signs)hangingLight(m,s*1.92,1.729,-3.842,.106);
  // Tranquil lotus pool, with an open stone lip around a gently rippling centre.
  m.lathe(0,2.38,[[.24,1.215],[.305,1.237],[.366,1.198],[.366,1.109],[.304,1.109]],granite,14,24);
  m.lathe(0,2.38,[[.324,1.111],[.324,0]],0x316e60,7,24);
  for(let j=0;j<11;j++){
    const a=j*2.4,r=.38+.048*j,x=r*Math.cos(a),z=2.38+r*Math.sin(a);
    m.orb(x,.342,z,.123,.013,bronze,0,7,2);
    if(j%3===1)m.orb(x,.367,z,.047,.055,0xf5b8a5,17,6,3);
  }
}

export function chengde(m:DistrictModel){
  sign(m,['普','宁','寺'],0,1.241,1.837,.206);
  m.box(0,.226,2.228,4.895,.172,.685,granite,14);
  stair(m,0,.241,2.572,1.538,.157,4,.125);
  for(const s of signs){
    const x=s*4.68;
    // Tapered whitewashed side wings with a vermilion cornice and brass studs.
    m.box(x,1.481,-1.4,2.187,.312,3.272,0x963f29);
    m.box(x,1.781,-1.4,2.341,.121,3.435,0x783222);
    m.box(x,1.895,-1.4,2.347,.056,3.449,0xaa6b38);
    m.box(x,1.947,-1.4,2.19,.046,3.32,0xa98462,14);
    for(const side of signs){
      m.box(x,1.961,-1.4+1.652*side,2.306,.075,.076,pale,14);
      m.box(x+side*1.124,1.961,-1.4,.065,.075,3.291,pale,14);
    }
    for(let i=-3;i<=3;i++){
      m.box(x+i*.29,1.53,.267,.11,.196,.034,0x6a3022);
      m.orb(x+i*.29,1.644,.304,.043,.043,saffron,17,6,2);
    }
    m.box(x,.238,.29,.974,.998,.21,0x834226,23);
    m.box(x,1.205,.371,1.236,.099,.479,0x672719);
    for(const a of signs)hangingLight(m,x+a*.519,.982,.529);
    stair(m,x,.242,.389,1.06,.164,4,.119);
    m.box(s*6.84,.234,-1.429,1.054,1.598,6.401,0x9b4129,5);
    m.box(s*6.84,1.794,-1.429,1.231,.177,6.551,0xbc742c,2);
    for(const z of [-4.582,-2.528,-.517,1.534]){
      m.box(s*6.154,.24,z,.445,1.718,.631,0xe3ceb3,14);
      m.box(s*6.154,1.952,z,.538,.108,.785,0xb67d3b);
    }
    m.box(s*3.45,.244,-4.529,6.883,.984,.38,0x963f29,5);
    m.box(s*3.45,1.214,-4.529,6.883,.135,.528,0xd1963c,2);
    stoneLamp(m,s*1.044,.396,2.394);
    burner(m,s*1.999,.241,3.015);
    bed(m,s*4.759,.242,2.001,2.407,.726);
    for(const [x,z,r] of [[6.128,2.834,1.025],[2.994,-3.28,.904],[4.091,-5.566,1.265],[7.35,-5.59,1.132]])
      m.tree(s*x,.24,z,r);
    walkers(m,.244,[[s*1.382,3.399,0x375577],[s*1.533,3.51,wood],[s*4.076,1.286,bronze]]);
  }
  walkers(m,.398,[[.154,2.29,0xa1402b],[-.122,2.212,0xc19355]]);
}

function swallow(m:DistrictModel,x:number,y:number,z:number,w:number){
  // Split ridge ends turn up in two diverging tails on each side.
  m.box(x,y,z,w,.091,.147,0xa34f38);
  m.box(x,y+.081,z,w,.048,.081,ivory);
  for(const s of signs){
    for(const k of signs){
      const a=x+s*w*.5;
      const rows=Array.from({length:8},(_,i):V[]=>{
        const t=i/7,u=a+s*t*w*.184,b=y+.069+.4*t*t,c=z+.173*k*t*t,r=.078*(1-t)+.006;
        return [[u,b-r,c-r],[u,b+r,c-r],[u,b+r,c+r],[u,b-r,c+r]];
      });
      m.surface(rows,0x9b4931);
    }
    m.orb(x+s*w*.402,y+.174,z,.091,.111,0x389492,19,8,4);
  }
}

export function quanzhou(m:DistrictModel){
  sign(m,['开','元','寺'],0,1.703,-2.311,.292);
  swallow(m,0,3.469,-4.15,5.693);
  stair(m,0,.174,-2.441,2.941,.216,5,.151);
  burner(m,0,.179,.183);
  for(const s of signs){
    const x=s*6.3;
    swallow(m,x,1.97,5.75,3.114);
    hangingLight(m,s*3.239,1.808,-2.011,.147);
    m.box(s*3.244,.18,-2.135,.819,.12,.895,granite,14);
    m.box(x,.184,6.614,3.96,.138,.41,granite,14);
    stair(m,x,.174,6.823,1.812,.144,3,.149);
    for(const d of signs){
      hangingLight(m,x+d*1.513,1.098,6.771,.116);
      stoneLamp(m,s*1.636,.179,1.292+d*1.009);
    }
    const u=s*2.474;
    m.box(u,.171,1.545,1.253,.105,3.267,granite,14);
    m.box(u,.275,1.545,1.106,.065,3.119,0x51704d);
    m.blossom(s*2.346,.34,1.093,.675);
    m.tree(s*8.805,.183,3.391,1.16);
    m.tree(s*8.148,.183,-3.017,1.364);
    // Rear cloister behind the pagodas and the open forecourt.
    m.box(s*5.048,.175,-8.687,9.964,.119,1.493,granite,14);
    m.box(s*5.048,1.519,-8.687,9.964,.085,1.533,wood);
    m.surface([[-.961,1.586],[0,2.251],[.961,1.586]].map(([v,y]):V[]=>
      signs.map(t=>[s*5.048+t*5.061,y,-8.687+v])),0xa84b2b,2,false);
    for(let i=0;i<9;i++){
      m.box(s*(.28+1.17*i),.287,-8.082,.115,1.236,.122,wood);
      if(i%2===1)m.lamp(s*(.28+1.17*i),1.329,-7.842,.082);
    }
    walkers(m,.182,[[s*.873,2.663,0xa14126],[s*.644,2.541,bronze],[s*2.051,6.328,ivory],[s*2.257,6.441,0x2b4363]]);
  }
}
