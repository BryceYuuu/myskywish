import {DistrictModel,tau} from '../landmarks/district-kit';

// Every sphere would otherwise replicate the same pole in every meridian,
// with two rows of zero-area triangles. Flocks multiply that cost per bird.
export class MovingModel extends DistrictModel {
  override orb(x:number,y:number,z:number,r:number,h:number,color:number,kind=0,sides=6,steps=4){
    const south=this.point([x,y-h,z],color,kind);
    const north=this.point([x,y+h,z],color,kind);
    let prev:number[]=[];
    for(let j=1;j<steps;j++){
      const a=Math.PI*j/steps,rr=r*Math.sin(a),yy=y-h*Math.cos(a);
      const row:number[]=[];
      for(let i=0;i<sides;i++){
        const b=tau*(i+.5)/sides;
        row.push(this.point([x+rr*Math.cos(b),yy,z+rr*Math.sin(b)],color,kind));
      }
      if(prev.length)this.join(prev,row);
      for(let i=0;i<sides;i++){
        const next=row[(i+1)%sides];
        if(j===1)this.ids.push(south,row[i],next);
        if(j===steps-1)this.ids.push(row[i],north,next);
      }
      prev=row;
    }
  }
}
