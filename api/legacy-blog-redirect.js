export default function handler(req,res){
 const url=new URL(req.url,'https://www.marketingcy.com');
 const target=new URL('https://www.marketingcy.com/blog/');
 for(const [key,value] of url.searchParams){if(key!=='p')target.searchParams.append(key,value);}
 res.setHeader('Location',target.href);
 return res.status(301).end();
}
