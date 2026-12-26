import type { Metadata, Viewport } from 'next';
import AppShell from '@/components/app-shell';
import { sceneZoomGuardScript } from '@/lib/scene-zoom-guard';
import '@fontsource/noto-serif-sc/400.css';
import '@fontsource/noto-serif-sc/600.css';
import './globals.css';
import '@/components/flows/flows.css';
import '@/components/dreamy.css';
import '@/components/night-theme.css';
import '@/components/ui-theme.css';
import '@/components/wish-detail.css';
import '@/components/paper-surfaces.css';
// Link previews need absolute addresses; without a configured origin Next falls back to the local one.
function siteOrigin(){try{return process.env.APP_ORIGIN?new URL(process.env.APP_ORIGIN):undefined;}catch{return undefined;}}
const SHARE_IMAGE={url:'/og.png',width:1200,height:630,alt:'灵感星球：让你的想法在世界上亮起来'};
export const metadata:Metadata={title:{default:'灵感星球 · 让你的想法 在世界上亮起来',template:'%s · 灵感星球'},description:'把你的想法放出去，让愿意回应的人找到它。一个可以被回应的全球想法广场。',robots:{index:false,follow:false},icons:{icon:'/icon.svg'},metadataBase:siteOrigin(),openGraph:{siteName:'灵感星球',locale:'zh_CN',type:'website',images:[SHARE_IMAGE]},twitter:{card:'summary_large_image',images:[SHARE_IMAGE.url]}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#070A12'};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="zh-CN"><body><span hidden dangerouslySetInnerHTML={{__html:sceneZoomGuardScript}} suppressHydrationWarning/><AppShell>{children}</AppShell></body></html>;}
