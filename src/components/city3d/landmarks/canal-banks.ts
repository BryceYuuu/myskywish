// Local cross-sections sampled from the Li Canal and Yue River polygons.
// The mesh and the detailed water mask use the same vertices.
export type Bank = readonly [x:number,z:number][];
export const west:Bank=[
  [-14.9,-24],[-11.8,-20],[-9.31,-14],[-7.16,-9],[-6.19,-5],[-5.76,0],
  [-5.28,5],[-4.94,8],[-5.16,12],[-5.3,16],[-6.1,19],[-5.9,25],
];
export const east:Bank=[
  [4.43,-24],[5.43,-20],[6.57,-14],[6.42,-11],[5.26,-8],[4.84,-5],
  [4.36,0],[4.02,3],[3.17,5],[2.23,8],[1.32,12],[.59,16],[0,20],[-.23,25],
];
export const island:Bank=[
  [-7.32,-24],[-6.63,-20],[-5.23,-16],[-4.1,-12],[-3.06,-8],[-2.24,-5],
  [-1.78,-2],[-1.72,1.28],[-1.46,2.23],[-.82,2.73],[0,2.91],[.83,2.68],
  [1.59,2.18],[1.85,1.28],[2,0],[2.61,-4],[3.28,-8],[3.9,-12],[3.5,-16],
  [2.84,-20],[1.41,-24],
];
export const channel:Bank=[...west,...[...east].reverse(),...[...island].reverse()];
