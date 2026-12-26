// Restore holes in coastal water polygons. Offsets from the district centre,
// east and south, in world units. Preserve the original piers and road channels.
import {districts} from '../src/components/city3d/districts';
type Shore=[number,number][];
const harbours:Record<string,Shore[]> = {
  // Haidian River. Keep the quays below the north approach road and the
  // tree-lined southern bank. The Century Bridge has a separate raised deck.
  'cn-haikou':[
    [[-89,-46],[-76,-49],[-56,-46],[-41,-44],[-28,-39],[-15,-36],
      [-10,-31],[-5,-30],[6,-26],[12,-24],[19,-19],[33,-16],
      [47,-10],[68,-3],[82,2],[98,5],[101,15],[78,10],[60,8],
      [51,11],[26,9],[9,8],[-28,4],[-65,-10]],
    [[-16,-5],[16,-6],[35,-4],[50,2],[89,5],[102,11],[103,21],
      [73,19],[62,24],[46,23],[30,27],[17,29],[6,29],[0,26],[-7,25],[-15,23]],
  ],
  // Biscayne Bay wraps around the east and south shore of Brickell.
  // Leave the bridge, the island and the distinct north-side docks intact.
  'us-miami':[
    [[35,-28],[42,-31],[64,-30],[70,-24],[75,-22],[88,-53],
      [96,-54],[103,-42],[104,35],[64,64],[35,56],[35,20],[36,2]],
    [[-38,102],[-23,90],[-18,81],[-7,74],[5,67],[15,64],[24,58],
      [34,53],[57,36],[75,63],[51,101],[19,110]],
  ],
  // Malé's northern waterfront. The narrow indent below keeps the long
  // finger pier and its landing connected to the road on the island.
  'mv-male':[
    [[-107,-55],[-90,-82],[-62,-90],[57,-96],[75,-58],[92,-49],
      [99,-39],[81,-35],[65,-38],[46,-44],[32,-47],[18,-53],
      [6,-61],[-10,-59],[-19,-51],[-23,-60],[-29,-61],[-25,-49],
      [-35,-46],[-49,-42],[-67,-35],[-77,-32],[-88,-31]],
  ],
  'se-stockholm':[[[-100,11],[-70,8],[-38,8],[-6,6],[10,3],[15,2],[27,9],[35,16],[40,34],[59,42],[68,43],[77,61],[87,78],[77,91],[54,82],[31,72],[5,65],[-16,72],[-51,78],[-76,70],[-97,57]]],
  'cn-zhenjiang':[[[-55,-29],[-40,-36],[-21,-29],[-3,-36],[32,-42],[52,-46],[87,-51],[105,-26],[64,-21],[25,-22],[1,-17],[-12,-18],[-28,-24]]],
  'in-mumbai':[[[-38,69],[-23,55],[-12,35],[-7,13],[3,5],[7,5],[13,9],[24,15],[39,17],[61,16],[79,11],[80,54],[40,65],[17,80]]],
  'gh-accra':[[[-86,44],[-54,39],[-30,36],[5,31],[38,26],[58,24],[83,16],[89,61],[10,80],[-90,82]]],
  'us-anchorage':[[[-100,80],[-83,55],[-67,29],[-49,2],[-40,-16],[-28,-33],[-8,-42],[2,-45],[31,-48],[62,-56],[72,-64],[84,-77],[-45,-108],[-96,-107]]],
};
export function restoreHarbour(id:string,data:Uint8Array,radius:number){
  if(!harbours[id])return;
  const [x,z]=districts[id]!.site;
  for (const border of harbours[id]){
    const k=512/radius;
    for(let j=0;j<1024;j++){
      const row=(j+.5-512)/k-z,hits:number[]=[];
      for(let l=0,m=border.length-1;l<border.length;m=l++){
        const [a,b]=border[l],[c,d]=border[m];
        if((b>row)!==(d>row))hits.push((a+(row-b)*(c-a)/(d-b)+x)*k+512);
      }
      hits.sort((a,b)=>a-b);
      for(let l=0;l<hits.length;l+=2)for(let i=Math.max(0,Math.ceil(hits[l]-.5));i<Math.min(1024,hits[l+1]-.5);i++)
        data[((1023-j)*1024+i)*4]=255;
    }
  }
}
export const coastalIds=Object.keys(harbours);
