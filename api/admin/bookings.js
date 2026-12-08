const {neon}=require('@neondatabase/serverless');
const {authorized}=require('./_auth');
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(!authorized(req))return res.status(401).json({error:'Please sign in again.'});
 if(!process.env.DATABASE_URL)return res.status(503).json({error:'Booking database is unavailable.'});
 const sql=neon(process.env.DATABASE_URL);
 try{
  if(req.method==='GET'){
   const rows=await sql`SELECT id,customer_name,contact,service,notes,status,admin_note,created_at,updated_at FROM public.appointment_enquiries ORDER BY created_at DESC LIMIT 300`;
   return res.status(200).json({bookings:rows});
  }
  if(req.method==='PATCH'){
   const body=req.body&&typeof req.body==='object'?req.body:{};
   const id=Number(body.id);const status=String(body.status||'');const note=typeof body.admin_note==='string'?body.admin_note.trim():'';
   const allowed=['new','contacted','confirmed','completed','cancelled'];
   if(!Number.isSafeInteger(id)||id<1||!allowed.includes(status)||note.length>3000)return res.status(400).json({error:'Please check the booking update.'});
   const rows=await sql`UPDATE public.appointment_enquiries SET status=${status},admin_note=${note},updated_at=NOW() WHERE id=${id} RETURNING id,status,admin_note,updated_at`;
   if(!rows.length)return res.status(404).json({error:'Booking not found.'});
   return res.status(200).json({booking:rows[0]});
  }
  res.setHeader('Allow','GET, PATCH');return res.status(405).json({error:'Method not allowed'});
 }catch(error){console.error('Admin bookings error:',error.message);return res.status(500).json({error:'We could not load or update bookings. Please try again.'})}
};
