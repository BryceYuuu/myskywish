import {cityCdnOrigin} from './city-cdn';
import {cityWorkerBoot} from './city-worker-boot';
import {CITIES_3D,cityPosterVersion,citySurfaceVersion} from './city3d';
import {WINTER_POSTER_VERSION} from './city-continents';
import {cityPackVersion, cityTextureVersions, packedTerrainVersion, terrainSuffix} from './city-map-url';
import {DEFAULT_FILTERS} from './types';

// The homepage is static. Use only catalogue IDs for the first image, even
// when a link or a previous visit supplies a malformed city name. A location
// prompt must never cause a speculative multi-megabyte map download.
const cities=CITIES_3D.map(c=>c.id);
const surfaces=cities.map(citySurfaceVersion);
const texturePacks=cities.map(id=>cityTextureVersions['surfaces/'+id+'.bin'] || '');
const globeKeys=['city','idea','webgl','map',...Object.keys(DEFAULT_FILTERS)];
export const arrivalHints = `<script>(function(){
  var q=new URLSearchParams(location.search);
  if(q.get('view')==='globe'||${JSON.stringify(globeKeys)}.some(function(k){return q.has(k)}))return;
  var ids=${JSON.stringify(cities)}, stop=q.get('stop'), explicit=ids.includes(stop);
  var season=q.get('season'),known=function(s){return s==='classic'||s==='christmas'};
  if(!known(season))try{season=sessionStorage.getItem('planet:city-season')}catch(e){}
  var winter=known(season)?season==='christmas':new Date(Date.now()+28800000).getUTCMonth()===11;
  if(!explicit)try{stop=JSON.parse(localStorage.getItem('planet:visited-cities:v1'))[0]}catch(e){}
  if(typeof stop!=='string'||!ids.includes(stop))stop='cn-nanjing';
  var base='/assets/city3d/',vertical=matchMedia('(orientation: portrait)').matches;
  var version=winter?${WINTER_POSTER_VERSION}:${cityPosterVersion('cn-nanjing')};
  var edge=${JSON.stringify(cityCdnOrigin)}, cached=[];
  try{
    var index=JSON.parse(localStorage.getItem('planet:city-packs:v1'));
    if(Array.isArray(index))cached=index.slice(0,100);
  }catch(e){}
  function add(href,type,priority){
    if(type==='fetch'&&cached.some(function(pair){return pair&&pair[0]===href}))return;
    var l=document.createElement('link');l.rel='preload';l.as=type;l.fetchPriority=priority;
    if(type==='fetch')l.crossOrigin='anonymous';
    l.href=(type==='fetch'&&href.includes('/packed/')?edge:'')+href;document.head.appendChild(l);
  }
  var shown,posterTimer;
  function poster(id){
    if(shown===id)return;
    shown=id;
    var image=base+(winter?'snow-night/':'posters/')+(id==='cn-nanjing'?id+'-tea':id)+(vertical?'-portrait':'')+'.webp?v='+version;
    add(image,'image','high');
    var preview=document.querySelector('.arrival-preview');
    if(preview){
      preview.style.backgroundImage='url('+image+')';
      if(explicit)preview.dataset.manual='';
      var still=false,snow=winter;
      try{
        still=localStorage.getItem('planet-reduce-motion')==='true';
        if(localStorage.getItem('planet-snowfall')==='false')snow=false;
      }catch(e){}
      if(!still)preview.dataset.motion=snow?'snow':'lights';
    }
  }
  function prepare(id){
    var stamp=${JSON.stringify(cityPackVersion)}, terrain=${JSON.stringify(packedTerrainVersion)};
    add(base+(stamp?'packed/'+id+'.bin?v='+stamp:id+'.json'),'fetch','high');
    add(base+(terrain?'packed/terrain/'+id+'.bin?v='+terrain:id+'-dem.bin'+${JSON.stringify(terrainSuffix)}),'fetch','high');
    var i=ids.indexOf(id),surface=${JSON.stringify(surfaces)}[i];
    var path='surfaces/'+id+'.bin',packed=${JSON.stringify(texturePacks)}[i];
    if(surface)add(base+(packed?'packed/'+path+'?v='+packed:path+'?v='+surface),'fetch','low');
  }
  ${cityWorkerBoot(process.env.NEXT_PUBLIC_CITY_WORKER_VERSION)};
  if(explicit||!navigator.geolocation){poster(stop);prepare(stop);return;}
  if(typeof window==='undefined'||!navigator.permissions||!navigator.permissions.query){poster(stop);return;}
  // A cached phone location often resolves in one tick. Bound the wait for
  // the fallback image, so slow GPS never holds up the opening photograph.
  posterTimer=setTimeout(function(){poster(stop)},90);
  var active=true,started=false,done=false,chosen,listener,timer,expires=Date.now()+30000;
  function cancel(){
    active=false;clearTimeout(timer);clearTimeout(posterTimer);listener=null;
    window.removeEventListener('pagehide',cancel);
    window.removeEventListener('popstate',cancel);
    if(window.__cityArrival===ticket)delete window.__cityArrival;
  }
  function finish(id){
    if(!active||done)return;
    clearTimeout(timer);done=true;chosen=id;
    if(listener){var receive=listener;cancel();receive(id);return;}
    if(Date.now()>=expires){cancel();return;}
    timer=setTimeout(cancel,30000);
    clearTimeout(posterTimer);poster(id||stop);
    prepare(id||stop);
  }
  var ticket={cancel:cancel,preview:function(){return chosen||stop},claim:function(receive){
    if(!active||!started||Date.now()>=expires){cancel();return;}
    // From here React owns cancellation. A page kept in the back-forward
    // cache must retain the deadline when restored without remounting.
    window.removeEventListener('pagehide',cancel);
    window.removeEventListener('popstate',cancel);
    delete window.__cityArrival;
    if(done){cancel();receive(chosen);}else listener=receive;
    return cancel;
  }};
  window.__cityArrival=ticket;
  window.addEventListener('pagehide',cancel);
  window.addEventListener('popstate',cancel);
  try{
    navigator.permissions.query({name:'geolocation'}).then(function(permission){
      if(!active)return;
      if(permission.state==='denied'){started=true;finish();return;}
      if(permission.state!=='granted'){poster(stop);cancel();return;}
      started=true;
      timer=setTimeout(function(){finish()},4500);
      navigator.geolocation.getCurrentPosition(function(position){
        if(!active||done)return;
        var lat=position.coords.latitude,lng=position.coords.longitude;
        if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lng)||Math.abs(lng)>180){finish();return;}
        var centers=${JSON.stringify(CITIES_3D.map(c=>c.center))},r=Math.PI/180,best=Infinity,pick;
        for(var i=0;i<centers.length;i++){
          var y=centers[i][0],x=centers[i][1];
          var score=Math.sin((y-lat)*r/2)**2+Math.cos(lat*r)*Math.cos(y*r)*Math.sin((x-lng)*r/2)**2;
          if(score<best){pick=ids[i];best=score;}
        }
        finish(pick);
      },function(){finish()},{enableHighAccuracy:false,maximumAge:180000,timeout:4500});
    }).catch(function(){if(!active)return;if(started)finish();else{poster(stop);cancel()}});
  }catch(e){poster(stop);cancel()}
})()</script>`;
