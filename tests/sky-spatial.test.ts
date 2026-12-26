import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKY_WORLD, createSkyIndex, querySky, initialSkyCamera, clampSkyCamera, skyViewportBounds, zoomSkyCamera, screenToSky, skyToScreen, approachSkyCluster, skyClusterPixels, skyClusterAppearance } from '../src/lib/sky-spatial';
const ids = (n: number) => Array.from({length:n},(_,i)=>`wish-${i}`);
const all = {left:0,top:0,right:SKY_WORLD.width,bottom:SKY_WORLD.height};
test('10,000 wishes retain exact counts with bounded overview nodes and stable placement', () => {
  const index=createSkyIndex(ids(10000));
  const nodes=querySky(index,all,.35);
  assert.equal(nodes.reduce((sum,node)=>sum+node.count,0),10000);
  assert.ok(nodes.length < 450, `${nodes.length} overview nodes`);
  assert.equal(index.points.size,10000);
  assert.deepEqual(createSkyIndex(ids(10000).reverse()).points,index.points);
  const distinct=new Set([...index.points.values()].map(p=>`${p.x},${p.y}`));
  assert.equal(distinct.size,10000);
});
test('viewport traversal culls offscreen nodes; approaching a cluster reveals its real members', () => {
  const index=createSkyIndex(ids(10000)),view={width:390,height:844};
  const camera=initialSkyCamera(view),nodes=querySky(index,skyViewportBounds(camera,view),camera.scale,110);
  assert.ok(nodes.length < 170);
  assert.ok(nodes.reduce((sum,n)=>sum+n.count,0)<10000);
  const cluster=nodes.find(n=>n.count>1)!; assert.ok(cluster);
  const close=approachSkyCluster(cluster,camera,view);
  assert.ok(close.scale>camera.scale);
  const children=querySky(index,cluster.bounds,close.scale,110);
  assert.ok(children.length>1);
  assert.ok(Math.max(...children.map(n=>n.count)) < cluster.count);
});
test('camera covers artwork at every boundary and zoom preserves its pointer anchor', () => {
  for(const view of [{width:1440,height:960},{width:390,height:844}]) {
    for(const x of [-10000,10000])for(const y of [-10000,10000]) {
      const c=clampSkyCamera({x,y,scale:.001},view),b=skyViewportBounds(c,view);
      assert.ok(b.left>=-1e-7&&b.top>=-1e-7&&b.right<=SKY_WORLD.width+1e-7&&b.bottom<=SKY_WORLD.height+1e-7);
    }
    const camera=initialSkyCamera(view),anchor={x:view.width*.43,y:view.height*.52};
    const before=screenToSky(anchor,camera,view),zoomed=zoomSkyCamera(camera,view,camera.scale*2,anchor),after=skyToScreen(before,zoomed,view);
    assert.ok(Math.abs(after.x-anchor.x)<1e-7&&Math.abs(after.y-anchor.y)<1e-7);
  }
});
test('empty and single-wish scenes never fabricate clustered counts', () => {
  assert.deepEqual(querySky(createSkyIndex([]),all,1),[]);
  const one=querySky(createSkyIndex(['only']),all,1);
  assert.equal(one.length,1);assert.equal(one[0].count,1);assert.equal(one[0].point?.id,'only');
});

test('every one of 10,000 wishes is individually reachable at close zoom without pages', () => {
  const index=createSkyIndex(ids(10000));
  const nodes=querySky(index,all,7,110);
  assert.equal(nodes.length,10000);
  assert.equal(new Set(nodes.map(node=>node.point?.id)).size,10000);
  assert.ok(nodes.every(node=>node.count===1));
});

test('rendered touch targets stay separate through overview and close zoom on desktop and phone', () => {
  for(const count of [36,80,10000]) {
  const index=createSkyIndex(ids(count),.64);
  for(const view of [{width:1440,height:864},{width:390,height:764}]) {
    const cameras=[initialSkyCamera(view,.64),...[.5,1,2,4,7].map(scale=>clampSkyCamera({x:2500,y:900,scale},view))];
    for(const camera of cameras) {
      const points=querySky(index,skyViewportBounds(camera,view),camera.scale,skyClusterPixels(view.width<768,index.count)).map(node=>{
        const width=Math.max(44,Math.min(74,80*camera.scale));
        return {...skyToScreen(node,camera,view),...(node.point?{width,height:width*1.28}:skyClusterAppearance(node,camera.scale))};
      });
      for(let a=0;a<points.length;a++)for(let b=a+1;b<points.length;b++) {
        assert.ok(Math.abs(points[a].x-points[b].x)>=(points[a].width+points[b].width)/2||Math.abs(points[a].y-points[b].y)>=(points[a].height+points[b].height)/2, `overlapping targets among ${count} wishes in ${view.width}px viewport at ${camera.scale}`);
      }
    }
  }
  }
});
