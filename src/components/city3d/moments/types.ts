import type { DistrictModel } from '../landmarks/district-kit';

export type Gesture = 'wave' | 'look' | 'sip' | 'photo' | 'chat' | 'fan' | 'play' | 'walk';
export type Visitor = [x:number, z:number, facing:number, coat:number, gesture:Gesture];
export type Mood = 'snow' | 'petals' | 'leaves' | 'fireflies' | 'gulls' | 'doves' | 'swallows' | 'butterflies';
export type Moment = {
  title: [simplified:string, traditional:string, english:string, japanese:string];
  build: (m:DistrictModel) => void;
  wear?: [string,(m:DistrictModel)=>void];
  craft?: [string,(m:DistrictModel)=>void];
  people: Visitor[];
  mood: Mood;
};
