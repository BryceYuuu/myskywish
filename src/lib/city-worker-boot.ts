// City pages can warm the shared worker before location resolves. Chunks are
// still in flight. A script preload has the wrong request destination for a
// Worker, and would risk a second download. The regular loader claims this
// instance once. Never interpolate a city id, URL parameter or other input.
export function cityWorkerBoot(version: string | undefined) {
  if (!version || !/^[0-9a-f]{16}$/.test(version)) return '';
  return `(function(){
if(typeof window==="undefined"||!window.Worker||window.__cityGeometryBoot)return;
var url="/assets/city3d/packed/geometry-${version}.js";
try{
var worker=new Worker(url),timer=setTimeout(dispose,60000);
function release(){
  clearTimeout(timer);
  removeEventListener("pagehide",dispose);
  worker.removeEventListener("error",dispose);
  delete window.__cityGeometryBoot;
}
function dispose(){release();worker.terminate()}
worker.addEventListener("error",dispose);
addEventListener("pagehide",dispose);
window.__cityGeometryBoot=function(requested){
  if(requested!==url){dispose();return}
  release();return worker
};
}catch{}
})()`;
}

export function takeCityWorker(url: string): Worker | undefined {
  if (typeof window === 'undefined') return;
  const boot = (window as Window & { __cityGeometryBoot?: (url: string) => Worker | undefined }).__cityGeometryBoot;
  if (typeof boot === 'function') return boot(url);
}
