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
// Link previews need absolute addresses; fall back to the canonical production origin.
function siteOrigin(){try{return new URL(process.env.APP_ORIGIN||'https://myskywish.com');}catch{return new URL('https://myskywish.com');}}
const SHARE_IMAGE={url:'/og.png',width:1200,height:630,alt:'MySkyWish 灵感星球：在 234 座 3D 城市夜空放飞孔明灯'};
export const metadata:Metadata={
  title:{default:'MySkyWish 灵感星球 · 在 234 座 3D 城市放飞孔明灯',template:'%s · MySkyWish 灵感星球'},
  description:'MySkyWish 灵感星球：在 234 座 3D 城市夜空中放飞孔明灯、回应陌生人的愿望。Release a sky lantern in 234 procedural 3D cities built with Three.js and MapLibre by Bryce Yu (野生Bryce).',
  keywords:['MySkyWish','灵感星球','3D 浮城','孔明灯','sky lanterns','234 cities','Three.js','React Three Fiber','MapLibre','WebGL','open source web game','Bryce Yu','野生Bryce'],
  authors:[{name:'Bryce Yu',url:'https://github.com/BryceYuuu'}],
  creator:'Bryce Yu',
  alternates:{canonical:'/'},
  verification:{google:'OtXaYjzKfO3oPcDhlib2gKiz-lYjiiIAbiIp_DV1lXA'},
  robots:{index:true,follow:true,googleBot:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1}},
  icons:{icon:'/icon.svg'},
  metadataBase:siteOrigin(),
  openGraph:{
    title:'MySkyWish 灵感星球 · 在 234 座 3D 城市放飞孔明灯',
    description:'在 234 座 3D 城市夜空中放飞孔明灯，回应远方的愿望。Release a sky lantern in 234 procedural 3D cities built with Three.js by Bryce Yu.',
    siteName:'MySkyWish 灵感星球',
    url:'/',
    locale:'zh_CN',
    alternateLocale:'en_US',
    type:'website',
    images:[SHARE_IMAGE],
  },
  twitter:{
    card:'summary_large_image',
    creator:'@humanpatch_',
    title:'MySkyWish 灵感星球 · 234 3D Cities & Sky Lanterns',
    description:'Release a sky lantern in 234 procedural 3D cities and reply to a stranger’s wish. Open-source Three.js web experience by Bryce Yu.',
    images:[SHARE_IMAGE.url],
  },
};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#070A12'};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="zh-CN"><body><span hidden dangerouslySetInnerHTML={{__html:sceneZoomGuardScript}} suppressHydrationWarning/><AppShell>{children}</AppShell></body></html>;}
