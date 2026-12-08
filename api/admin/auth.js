const {safeEqual,secret,setSession,clearSession,authorized}=require('./_auth');
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='GET')return res.status(200).json({authenticated:authorized(req)});
 if(req.method==='DELETE'){clearSession(res);return res.status(200).json({ok:true})}
 if(req.method!=='POST'){res.setHeader('Allow','GET, POST, DELETE');return res.status(405).json({error:'Method not allowed'})}
 const configured=secret();const supplied=req.body&&typeof req.body.code==='string'?req.body.code:'';
 if(!configured)return res.status(503).json({error:'Admin access is not configured.'});
 if(!safeEqual(supplied,configured))return res.status(401).json({error:'That access code is not correct.'});
 setSession(res);return res.status(200).json({ok:true});
};
