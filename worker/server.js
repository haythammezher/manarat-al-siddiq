const API_HEADERS={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
function json(body,status=200){return new Response(JSON.stringify(body),{status,headers:API_HEADERS})}
class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
function reject(status,msg){throw new HttpError(status,msg)}
const ADMIN=new Set(['owner','admin']), STAFF=new Set(['owner','admin','imam']), RELIGIOUS=new Set(['sermons','library','kids','women','ramadan']);
const KINDS=new Set(['posts','events','sermons','library','kids','youth','women','charity','ramadan','volunteer']);
const REGISTERABLE=new Set(['events','youth','women','volunteer','kids']);
const UUID=/^[a-f0-9-]{36}$/i;
function id(v){if(typeof v!=='string'||!UUID.test(v))reject(400,'معرّف غير صالح.');return v}
function clean(v,max,required=false){if(typeof v!=='string')v='';v=v.trim();if(v.length>max||(required&&!v))reject(400,'راجع طول الحقول المطلوبة.');return v}
function day(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))reject(400,'التاريخ غير صالح.');const d=new Date(v+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==v)reject(400,'التاريخ غير صالح.');return v}
function times(v){if(!Array.isArray(v)||v.length!==5||v.some(x=>typeof x!=='string'||(x!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(x))))reject(400,'الوقت غير صالح.');return JSON.stringify(v)}
function url(v){v=clean(v,1000);if(v){try{const x=new URL(v);if(x.protocol!=='https:'||x.username||x.password)throw Error()}catch{reject(400,'يجب استخدام رابط HTTPS صالح.')}}return v}
function email(v){v=clean(v,254,true).toLowerCase();const parts=v.split('@'),local=parts[0],domain=parts[1]||'';if(parts.length!==2||!local||local.length>64||local.startsWith('.')||local.endsWith('.')||local.includes('..')||!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/i.test(local)||!domain.includes('.')||!domain.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(x)))reject(400,'البريد الإلكتروني غير صالح. تحقّق من العنوان.');return v}
function identity(r){const uid=r.headers.get('oai-authenticated-user-id'),mail=r.headers.get('oai-authenticated-user-email');return uid&&mail?{id:uid,email:mail.trim().toLowerCase()}:null}
function auth(u){if(!u)reject(401,'يرجى تسجيل الدخول.')}
function permitted(u,roles){auth(u);if(!roles.has(u.role))reject(403,'لا تملك صلاحية لهذه العملية.')}
function stmt(db,q,...args){return db.prepare(q).bind(...args)}
async function rows(db,q,...args){return (await stmt(db,q,...args).all()).results||[]}
async function first(db,q,...args){return stmt(db,q,...args).first()}
function audit(db,u,action,target){return stmt(db,'INSERT INTO mosque_audit(id,actor_id,action,target) VALUES(?,?,?,?)',crypto.randomUUID(),u.id,action,target)}
async function resolveUser(r,env){const u=identity(r);if(!u)return null;const db=env.DB;
 let row=await first(db,'SELECT role FROM mosque_roles WHERE user_id=?',u.id);
 // The initial owner is pre-authorized by a server-only value matching the verified platform email.
 if(!row&&env.MOSQUE_OWNER_EMAIL&&u.email===String(env.MOSQUE_OWNER_EMAIL).trim().toLowerCase()){
   await stmt(db,"INSERT OR IGNORE INTO mosque_roles(user_id,email,role) SELECT ?,?,'owner' WHERE NOT EXISTS (SELECT 1 FROM mosque_roles WHERE role='owner')",u.id,u.email).run();
   row=await first(db,'SELECT role FROM mosque_roles WHERE user_id=?',u.id);
 }
 if(!row){const invite=await first(db,'SELECT role FROM mosque_staff_invites WHERE email=?',u.email);
  if(invite){await db.batch([stmt(db,"INSERT OR IGNORE INTO mosque_roles(user_id,email,role) VALUES(?,?,?)",u.id,u.email,invite.role),stmt(db,'DELETE FROM mosque_staff_invites WHERE email=?',u.email),audit(db,u,'accepted_staff_role',invite.role)]);row=await first(db,'SELECT role FROM mosque_roles WHERE user_id=?',u.id)}
 }
 return {...u,role:row?.role||'member'};
}
function postGuard(r){const origin=r.headers.get('origin');if(origin!==new URL(r.url).origin)reject(403,'الطلب غير صالح.');if(!(r.headers.get('content-type')||'').startsWith('application/json'))reject(415,'صيغة الطلب غير صالحة.')}
async function payload(r){postGuard(r);const s=await r.text();if(s.length>100000)reject(413,'الطلب كبير جداً.');let p;try{p=JSON.parse(s)}catch{reject(400,'طلب غير صالح.')}if(!p||Array.isArray(p)||typeof p!=='object')reject(400,'طلب غير صالح.');return p}
const pubfields='id,kind,title,body,day AS date,url,source,capacity,status,revision,updated_at,category';
const categories={events:['quran_class'],kids:['quran_class','teaching'],sermons:['khutbah','lesson','lecture'],library:['book','article','audio','video']};
function contentCategory(kind,v){v=clean(v,40);if(v&&!(categories[kind]||[]).includes(v))reject(400,'تصنيف المحتوى غير صالح.');return v}
const broadcasts=new Set(['idle','scheduled','live','ended']);
const broadcastHosts=new Set(['facebook.com','www.facebook.com','m.facebook.com','fb.watch','youtube.com','www.youtube.com','m.youtube.com','youtu.be']);
function broadcastUrl(v){v=url(v);if(v&&!broadcastHosts.has(new URL(v).hostname))reject(400,'استخدم رابط بث من Facebook أو YouTube.');return v}
function broadcastTime(v){v=clean(v,5);if(v&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))reject(400,'وقت البث غير صالح.');return v}
async function broadcastRecord(db){return await first(db,'SELECT state,title,body,day AS date,time,url,updated_at FROM mosque_broadcast WHERE id=1')||{state:'idle',title:'',body:'',date:'',time:'',url:'',updated_at:''}}

function validKind(v){if(!KINDS.has(v))reject(400,'القسم غير صالح.');return v}
function safeCapacity(v){if(v===undefined||v==='')return 0;const n=Number(v);if(!Number.isInteger(n)||n<0||n>10000)reject(400,'عدد المقاعد غير صالح.');return n}
function decodeSchedule(rows){return Object.fromEntries(rows.map(x=>[x.day,{adhan:JSON.parse(x.adhan),iqama:JSON.parse(x.iqama)}]))}
async function api(r,env){
 if(!env.DB)reject(503,'قاعدة البيانات غير متاحة مؤقتاً.');
 const db=env.DB, p=new URL(r.url).pathname,method=r.method;
 // Public content is available anonymously; all user-scoped operations require trusted platform identity.
 if(method!=='GET'&&method!=='POST')reject(405,'الطريقة غير مسموحة.');
 if(method==='POST')postGuard(r);
 const u=await resolveUser(r,env);
 if(method==='GET'&&p==='/api/state'){
  const [content,prayers,regs,broadcast]=await Promise.all([rows(db,'SELECT '+pubfields+', (SELECT count(*) FROM mosque_registrations r WHERE r.event_id=mosque_content.id) AS registration_count FROM mosque_content WHERE status=\'published\' ORDER BY created_at DESC LIMIT 1000'),rows(db,'SELECT day,adhan,iqama FROM mosque_prayer_days ORDER BY day DESC LIMIT 2000'),u?rows(db,'SELECT event_id FROM mosque_registrations WHERE user_id=?',u.id):[],broadcastRecord(db)]);
  return json({version:'3.1',role:u?.role||'guest',signedIn:!!u,content,prayers:decodeSchedule(prayers),registered:regs.map(x=>x.event_id),broadcast:broadcast.state==='idle'?{state:'idle'}:broadcast});
 }
 if(method==='GET'&&p==='/api/admin'){
  permitted(u,STAFF);
  const content=await rows(db,'SELECT '+pubfields+' FROM mosque_content WHERE status<>\'archived\' ORDER BY created_at DESC LIMIT 1000');
  const counts=ADMIN.has(u.role)?await rows(db,'SELECT event_id,count(*) AS total FROM mosque_registrations GROUP BY event_id'): [];
  let invites=[],members=[],logs=[];
  if(u.role==='owner'){[invites,members,logs]=await Promise.all([rows(db,'SELECT email,role,created_at FROM mosque_staff_invites ORDER BY created_at DESC'),rows(db,'SELECT user_id,email,role,created_at FROM mosque_roles ORDER BY created_at DESC'),rows(db,'SELECT action,target,created_at FROM mosque_audit ORDER BY created_at DESC LIMIT 35')])}
  let stats=null,broadcast=null;
  if(ADMIN.has(u.role)){
    const [registrations,byKind,prayerDays,programmes,b]=await Promise.all([
      first(db,'SELECT count(*) AS total,count(DISTINCT user_id) AS participants FROM mosque_registrations'),
      rows(db,"SELECT kind,count(*) AS total FROM mosque_content WHERE status='published' GROUP BY kind"),
      first(db,'SELECT count(*) AS total FROM mosque_prayer_days'),
      first(db,"SELECT count(*) AS total FROM mosque_content WHERE status='published' AND ((kind='kids' AND capacity>0) OR (kind='events' AND category='quran_class'))"),
      broadcastRecord(db)]);
    stats={registrations:registrations.total,participants:registrations.participants,byKind,prayerDays:prayerDays.total,quranClasses:programmes.total};broadcast=b;
  }
  return json({content,counts,invites,members,logs,stats,broadcast});
 }
 if(method==='GET'&&p==='/api/questions'){
  auth(u);
  const mine=await rows(db,'SELECT id,question,answer,created_at,answered_at FROM mosque_questions WHERE user_id=? ORDER BY created_at DESC LIMIT 100',u.id);
  // Only the actual imam can read other members' private questions.
  const inbox=u.role==='imam'?await rows(db,'SELECT id,question,answer,created_at,answered_at FROM mosque_questions ORDER BY CASE WHEN answer IS NULL THEN 0 ELSE 1 END,created_at DESC LIMIT 200'):[];
  return json({mine,inbox});
 }
 if(method==='GET'&&p==='/api/registrations'){
  permitted(u,ADMIN);const e=id(new URL(r.url).searchParams.get('event'));
  return json({registrations:await rows(db,'SELECT display_name,contact,created_at FROM mosque_registrations WHERE event_id=? ORDER BY created_at DESC LIMIT 500',e)});
 }
 if(method!=='POST')reject(404,'الخدمة غير متاحة.');
 const b=await payload(r);auth(u);
 if(p==='/api/broadcast'){
  permitted(u,ADMIN);const state=clean(b.state,20,true);
  if(!broadcasts.has(state))reject(400,'حالة البث غير صالحة.');
  const title=clean(b.title,150,state!=='idle'),body=clean(b.body,1000),d=b.date?day(b.date):'',t=broadcastTime(b.time),link=broadcastUrl(b.url);
  if(state==='scheduled'&&(!d||!t))reject(400,'حدد تاريخ ووقت البث المجدول.');
  if(state==='live'&&!link)reject(400,'أضف رابط البث الفعلي قبل إعلان بدء البث.');
  await db.batch([stmt(db,"INSERT INTO mosque_broadcast(id,state,title,body,day,time,url,updated_by) VALUES(1,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state,title=excluded.title,body=excluded.body,day=excluded.day,time=excluded.time,url=excluded.url,updated_by=excluded.updated_by,updated_at=CURRENT_TIMESTAMP",state,title,body,d,t,link,u.id),audit(db,u,'broadcast_'+state,'broadcast')]);
  return json({ok:true,broadcast:await broadcastRecord(db)});
 }
 if(p==='/api/prayers'){
  permitted(u,ADMIN);const d=day(b.day),a=times(b.adhan),i=times(b.iqama);
  if(!JSON.parse(a).some(Boolean)&&!JSON.parse(i).some(Boolean))reject(400,'أدخل وقتاً واحداً على الأقل.');
  await db.batch([stmt(db,'INSERT INTO mosque_prayer_days(day,adhan,iqama,updated_by) VALUES(?,?,?,?) ON CONFLICT(day) DO UPDATE SET adhan=excluded.adhan,iqama=excluded.iqama,updated_by=excluded.updated_by,updated_at=CURRENT_TIMESTAMP',d,a,i,u.id),audit(db,u,'save_prayer_day',d)]);return json({ok:true});
 }
 if(p==='/api/content'){
  permitted(u,STAFF);const kind=validKind(b.kind),title=clean(b.title,150,true),body=clean(b.body,6000),source=clean(b.source,500),d=day(b.date),link=url(b.url),capacity=REGISTERABLE.has(kind)?safeCapacity(b.capacity):0,category=contentCategory(kind,b.category);
  if(kind==='kids'&&category==='quran_class'&&capacity<1)reject(400,'حدد سعة موجبة لحلقة تحفيظ البراعم.');
  if(kind==='sermons'&&!link)reject(400,'أضف رابط التسجيل.');
  if(RELIGIOUS.has(kind)&&!source)reject(400,'أضف مرجع المحتوى الديني قبل الإرسال للمراجعة.');
  if(u.role==='imam'&&!RELIGIOUS.has(kind))reject(403,'هذه المهمة لإدارة المسجد.');
  const religious=RELIGIOUS.has(kind);
  const status=religious?'review':'published',n=b.id?id(b.id):crypto.randomUUID();
  if(b.id){let existing=await first(db,'SELECT kind,status FROM mosque_content WHERE id=?',n);if(!existing||existing.status==='archived'||existing.kind!==kind)reject(404,'العنصر غير موجود.');await db.batch([stmt(db,'UPDATE mosque_content SET title=?,body=?,day=?,url=?,source=?,status=?,capacity=?,category=?,reviewed_by=NULL,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=?',title,body,d,link,source,status,capacity,category,n),audit(db,u,'update_'+kind,n)])}
  else await db.batch([stmt(db,'INSERT INTO mosque_content(id,kind,title,body,day,url,source,status,capacity,category,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?)',n,kind,title,body,d,link,source,status,capacity,category,u.id),audit(db,u,'create_'+kind,n)]);
  return json({ok:true,status,id:n});
 }
 if(p==='/api/content/status'){
  permitted(u,STAFF);const n=id(b.id),a=clean(b.action,20,true),old=await first(db,'SELECT kind,status FROM mosque_content WHERE id=?',n);if(!old||old.status==='archived')reject(404,'العنصر غير موجود.');
  if(a==='approve'){if(u.role!=='imam'||!RELIGIOUS.has(old.kind)||old.status!=='review')reject(403,'اعتماد المحتوى الديني من صلاحية الإمام.');const result=await db.batch([stmt(db,"UPDATE mosque_content SET status='published',reviewed_by=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='review' AND revision=?",u.id,n,Number(b.revision)||0),audit(db,u,'imam_approved',n)]);if(!result[0].meta?.changes)reject(409,'تغيّرت حالة العنصر. أعد تحميل الصفحة.')}
  else if(a==='archive'){if(!(ADMIN.has(u.role)||(u.role==='imam'&&RELIGIOUS.has(old.kind))))reject(403,'لا تملك صلاحية الأرشفة.');await db.batch([stmt(db,"UPDATE mosque_content SET status='archived',updated_at=CURRENT_TIMESTAMP WHERE id=?",n),audit(db,u,'archive_content',n)])}else reject(400,'إجراء غير صالح.');
  return json({ok:true});
 }
 if(p==='/api/questions'){
  const question=clean(b.question,1500,true);
  const count=await first(db,"SELECT count(*) AS total FROM mosque_questions WHERE user_id=? AND created_at>=datetime('now','-1 day')",u.id);if(count.total>=5)reject(429,'تم بلوغ حد الأسئلة اليومي.');
  await stmt(db,'INSERT INTO mosque_questions(id,user_id,question) VALUES(?,?,?)',crypto.randomUUID(),u.id,question).run();return json({ok:true});
 }
 if(p==='/api/questions/answer'){
  permitted(u,new Set(['imam']));const n=id(b.id),answer=clean(b.answer,3000,true);const result=await stmt(db,'UPDATE mosque_questions SET answer=?,answered_by=?,answered_at=CURRENT_TIMESTAMP WHERE id=?',answer,u.id,n).run();if(!result.meta?.changes)reject(404,'السؤال غير موجود.');return json({ok:true});
 }
 if(p==='/api/register'){
  const n=id(b.id),name=clean(b.name,100,true),contact=clean(b.contact,100);
  if(b.consent!==true)reject(400,'يجب الموافقة على مشاركة الاسم ووسيلة التواصل مع الإدارة.');
  const e=await first(db,"SELECT kind,status,capacity FROM mosque_content WHERE id=?",n);
  if(!e||e.status!=='published'||!REGISTERABLE.has(e.kind)||(e.kind==='kids'&&e.capacity===0))reject(404,'هذا النشاط غير متاح للتسجيل.');
  const result=await stmt(db,"INSERT OR IGNORE INTO mosque_registrations(event_id,user_id,display_name,contact) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM mosque_content c WHERE c.id=? AND c.status='published' AND (c.capacity=0 OR (SELECT count(*) FROM mosque_registrations WHERE event_id=c.id)<c.capacity))",n,u.id,name,contact,n).run();
  if(!result.meta?.changes){const exists=await first(db,'SELECT 1 FROM mosque_registrations WHERE event_id=? AND user_id=?',n,u.id);if(!exists)reject(409,'اكتملت المقاعد المتاحة.');}return json({ok:true});
 }
 if(p==='/api/unregister'){await stmt(db,'DELETE FROM mosque_registrations WHERE event_id=? AND user_id=?',id(b.id),u.id).run();return json({ok:true})}
 if(p==='/api/invite'){
  permitted(u,new Set(['owner']));const mail=email(b.email),role=clean(b.role,20,true);
  if(!['admin','imam'].includes(role)||mail===u.email)reject(400,'اختر حساباً آخر وصلاحية صحيحة.');
  await db.batch([stmt(db,'INSERT INTO mosque_staff_invites(email,role) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role',mail,role),audit(db,u,'prepare_staff_role',role)]);return json({ok:true});
 }
 if(p==='/api/revoke'){
  permitted(u,new Set(['owner']));
  if(b.email){await db.batch([stmt(db,'DELETE FROM mosque_staff_invites WHERE email=?',email(b.email)),audit(db,u,'cancel_staff_role','pending')])}
  else{const target=clean(b.user_id,200,true);if(target===u.id)reject(400,'لا يمكن إلغاء صلاحية المالك.');await db.batch([stmt(db,"DELETE FROM mosque_roles WHERE user_id=? AND role<>'owner'",target),audit(db,u,'revoke_staff_role',target)])}return json({ok:true});
 }
 reject(404,'الخدمة غير متاحة.');
}
async function quranSurah(r){
 const match=new URL(r.url).pathname.match(/^\/api\/quran\/(\d{1,3})$/);
 if(r.method!=='GET')return json({error:'الطريقة غير مسموحة.'},405);
 const n=match?Number(match[1]):0;if(!Number.isInteger(n)||n<1||n>114)return json({error:'رقم السورة غير صالح.'},400);
 try{
  const upstream=await fetch('https://api.alquran.cloud/v1/surah/'+n+'/quran-uthmani',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!upstream.ok)throw new Error('Quran upstream unavailable');
  const data=(await upstream.json()).data;
  if(data?.edition?.identifier!=='quran-uthmani'||data?.number!==n||!Array.isArray(data.ayahs)||!Number.isInteger(data.numberOfAyahs)||data.ayahs.length!==data.numberOfAyahs||data.ayahs.length<1||data.ayahs.length>286)throw new Error('Invalid source metadata');
  const verses=data.ayahs.map((a,i)=>{if(a.numberInSurah!==i+1||typeof a.text!=='string'||!a.text.trim()||a.text.length>10000||!Number.isInteger(a.number)||a.number<1||a.number>6236)throw new Error('Invalid ayah data');return {number:a.number,numberInSurah:a.numberInSurah,text:a.text,juz:a.juz,page:a.page}});
  return new Response(JSON.stringify({number:n,name:data.name,numberOfAyahs:data.numberOfAyahs,verses,source:'Al Quran Cloud – quran-uthmani'}),{headers:{...API_HEADERS,'Cache-Control':'public, max-age=86400'}});
 }catch(e){return json({error:'تعذّر تحميل النص القرآني من المصدر. يُرجى إعادة المحاولة أو فتح المصحف الموثوق عبر Quran.com.'},503)}
}
async function handle(r,env){const path=new URL(r.url).pathname;
 if(path.startsWith('/api/quran/'))return quranSurah(r);
 if(path==='/api/media'||path.startsWith('/api/media/')){try{return await mediaApi(r,env)}catch(e){if(e instanceof HttpError)return json({error:e.message},e.status);console.error('mosque media operation failed',e?.message);return json({error:'تعذّر تنفيذ عملية المكتبة. حاول مجدداً.'},503)}}
 if(path.startsWith('/api/')){try{return await api(r,env)}catch(e){if(e instanceof HttpError)return json({error:e.message},e.status);console.error('mosque API error',e?.message);return json({error:'تعذّر الاتصال بقاعدة البيانات. حاول لاحقاً.'},503)}}
 if(r.method!=='GET'&&r.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const asset=ASSETS[path==='/'?'/index.html':path];if(!asset)return new Response('Not found',{status:404});
 const [type,b64]=asset,bin=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
 return new Response(r.method==='HEAD'?null:bin,{headers:{'Content-Type':type,'Cache-Control':path==='/'||path==='/index.html'||path==='/sw.js'?'no-store':'public, max-age=300','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://api.alquran.cloud; media-src 'self' https://cdn.islamic.network https://download.quranicaudio.com; form-action 'self'; object-src 'none'; base-uri 'self'"}});
}
export default {fetch:handle};
