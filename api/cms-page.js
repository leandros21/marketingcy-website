import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {publishedCode, renderCode, htmlCache} from './_lib/public-code.js';
const publicKey='sb_publishable_66YqqBDBC3TwHFeVu9gCDg_r1mDPJB_';
const staticPaths=new Set(['/our-work/','/privacy-policy/','/terms-and-conditions/']);
const paths=new Set(['/','/services/','/seo-cyprus/','/web-development-cyprus/','/about/','/contact/','/ppc-agency-cyprus/','/social-media-advertising-solutions/','/email-marketing-solutions/','/pricing/','/blog/']);
const escapeHtml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export default async function handler(req,res){
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end();
 const slug=typeof req.query.page==='string'?req.query.page:'';
 if(!paths.has(slug) && !staticPaths.has(slug))return res.status(404).end();
 let html;
 try{html=await readFile(join(process.cwd(),slug.slice(1),'index.html'),'utf8')}catch(e){console.error('Page template unavailable',slug);return res.status(503).send('Page temporarily unavailable')}
 const pendingCode=publishedCode(publicKey);
 let ok=staticPaths.has(slug);
 if(!ok)try{
  const url='https://lgrqurlpkogsbiidmuaa.supabase.co/rest/v1/cms_published_pages?select=published_seo_title,published_meta_description&slug=eq.'+encodeURIComponent(slug)+'&limit=1';
  const r=await fetch(url,{headers:{apikey:publicKey},signal:AbortSignal.timeout(2000)});
  if(!r.ok)throw Error('CMS metadata unavailable');
  const p=(await r.json())[0];
  if(p?.published_seo_title)html=html.replace(/<title>[^<]*<\/title>/i,()=>'<title>'+escapeHtml(p.published_seo_title)+'</title>');
  if(p?.published_meta_description)html=html.replace(/<meta name="description" content="[^"]*">/i,()=>'<meta name="description" content="'+escapeHtml(p.published_meta_description)+'">');
  ok=true;
 }catch(e){console.warn('Using static SEO metadata',slug,e.message)}
 const code=await pendingCode;
 html=renderCode(html,code);
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Cache-Control',htmlCache(ok && code!==null));
 return res.status(200).send(html);
}
