const crypto = require('crypto');
function secret(){return process.env.ADMIN_ACCESS_CODE || ''}
function signature(value){return crypto.createHmac('sha256',secret()).update(value).digest('hex')}
function safeEqual(a,b){const x=Buffer.from(String(a));const y=Buffer.from(String(b));return x.length===y.length && crypto.timingSafeEqual(x,y)}
function cookieValue(req,name){const raw=req.headers.cookie||'';for(const part of raw.split(';')){const p=part.trim();if(p.startsWith(name+'='))return decodeURIComponent(p.slice(name.length+1))}return ''}
function setSession(res){const issued=String(Date.now());const token=issued+'.'+signature(issued);res.setHeader('Set-Cookie','hbi_admin='+encodeURIComponent(token)+'; Path=/api/admin; HttpOnly; Secure; SameSite=Lax; Max-Age=604800')}
function clearSession(res){res.setHeader('Set-Cookie','hbi_admin=; Path=/api/admin; HttpOnly; Secure; SameSite=Lax; Max-Age=0')}
function authorized(req){if(!secret())return false;const token=cookieValue(req,'hbi_admin');const parts=token.split('.');if(parts.length!==2)return false;const issued=Number(parts[0]);if(!Number.isFinite(issued)||Date.now()-issued>604800000||issued>Date.now()+60000)return false;return safeEqual(parts[1],signature(parts[0]))}
module.exports={safeEqual,secret,setSession,clearSession,authorized};
