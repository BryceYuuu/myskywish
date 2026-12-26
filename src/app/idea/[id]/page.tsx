import DetailPage from './detail-page';
import { mode } from '@/lib/server/config';
import { getPublicIdea } from '@/lib/server/live';
import { cookies } from 'next/headers';
import { demoHandle } from '@/lib/server/demo';
import type { Idea } from '@/lib/types';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  // Sharing reads only the public projection, never the author or moderator endpoint.
  let idea:Idea|null=null;
  if(mode()==='live') idea=await getPublicIdea(id).catch(()=>null);
  if(mode()==='demo') {
    const scope=(await cookies()).get('planet_demo_session')?.value||'public-demo-preview';
    try {idea=demoHandle(scope,'detail',{id}) as Idea;} catch {idea=null;}
  }
  if(!idea)return {title:'一盏灯，一个可能',description:'在灵感星球，发现一个值得被回应的想法。',robots:{index:false,follow:false}};
  const title=`${idea.example?'[示例] ':''}${idea.title}`;const description=Array.from(idea.body).slice(0,100).join('');
  return {title,description,openGraph:{title,description,type:'article',locale:'zh_CN',siteName:'灵感星球',url:`/idea/${id}`,images:[{url:'/og.png',width:1200,height:630,alt:'灵感星球'}]},twitter:{card:'summary_large_image',title,description,images:['/og.png']},robots:{index:mode()==='live',follow:mode()==='live'}};
}
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <DetailPage id={id}/>;}
