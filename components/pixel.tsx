import { headers } from "next/headers";

/** Meta Pixel: page khulle PageView. Meta-r nijer theke dhora button-click event bondho, tai Lead sudhu form theke jay. */
export async function Pixel({ id }: { id: string }) {
  if (!/^\d+$/.test(id)) return null;
  const code = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=!0;fbq('set','autoConfig',false,'${id}');fbq('init','${id}');fbq('track','PageView');`;
  return <script nonce={(await headers()).get("x-nonce") ?? undefined} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: code }} />;
}
