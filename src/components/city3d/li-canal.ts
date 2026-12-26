// One unit = 10 m. The island tip and axes follow the square waterfront
// footprint on the Huai'an map. Local +Z points downstream.
export const qingjiangpu = {x:86.9,z:15.4,yaw:.875};
type XYZ = [number,number,number];

export const plaqueCenter:XYZ=[0,2.39,1.336];

export function canalWorld(x:number,y:number,z:number):XYZ {
  const {x:cx,z:cz,yaw}=qingjiangpu;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [cx+c*x+s*z,y,cz-s*x+c*z];
}

export function canalShot(target:XYZ,eye:XYZ,fit:number):[XYZ,XYZ,number] {
  const t=canalWorld(...target),p=canalWorld(...eye);
  return [t,[p[0]-t[0],p[1]-t[1],p[2]-t[2]],fit];
}

// Two hulls follow separate loops, tangent to the motion even at the turns.
export function canalBoat(t:number,i:number):[number,number,number,number] {
  const a=t*(i===0?.085:.112)+(i===0?1.47:2.03);
  const length=i===0?7.9:3.57, radius=i===0?1.09:.58;
  const z=(i===0?1.72:2.38)+length*Math.cos(a);
  const x=(i===0?-3.87:3.17-.23*z)+radius*Math.sin(a);
  const dz=-length*Math.sin(a),dx=radius*Math.cos(a)-(i===0?0:.23*dz);
  return [x,.086,z,Math.atan2(dx,dz)];
}
