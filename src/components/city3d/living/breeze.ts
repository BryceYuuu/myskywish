// Shared, bounded gust in the authored corridor. A falling leaf responds
// immediately. A tether, suspended basket and the flock follow with lag.
export function airCurrent(seconds:number,phase:number){
  return .58*Math.sin(.348*seconds+phase)+.28*Math.cos(.934*seconds+.47*phase)
    +.14*Math.sin(1.61*seconds+1.39*phase);
}
