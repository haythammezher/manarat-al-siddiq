// Durable media: metadata in D1, binary parts in private R2. No signed URLs or object keys are sent to visitors.
const MEDIA_PART=8*1024*1024, MEDIA_MAX=250*1024*1024, MEDIA_TOTAL=3*1024*1024*1024;
const MEDIA_CATEGORIES=new Set(['khutbah','lesson','lecture','quran','activity','other']);
const MEDIA_FORMATS={
 mp4:['video/mp4','video'],m4v:['video/mp4','video'],mov:['video/quicktime','video'],webm:['video/webm','video'],
 mp3:['audio/mpeg','audio'],m4a:['audio/mp4','audio'],aac:['audio/aac','audio'],wav:['audio/wav','audio'],ogg:['audio/ogg','audio'],opus:['audio/ogg','audio'],pdf:['application/pdf','document']
};
const MEDIA_FIELDS='id,title,body,speaker,category,day AS date,filename,mime,kind,size,status,created_at,updated_at';
const mediaKey=id=>'mosque-media/'+id;
function mediaFormat(filename){const name=clean(filename,240,true);if(/[\x00-\x1f\x7f/\\]/.test(name))reject(400,'اسم الملف غير صالح.');const ext=name.split('.').pop().toLowerCase(),f=Object.hasOwn(MEDIA_FORMATS,ext)?MEDIA_FORMATS[ext]:null;if(!f)reject(415,'صيغة الملف غير مدعومة.');return {name,ext,mime:f[0],kind:f[1]}}
function requireMediaStorage(env){if(!env.BUCKET)reject(503,'تخزين الملفات غير متاح مؤقتاً.');return env.BUCKET}
function mediaOrigin(r){if(r.headers.get('origin')!==new URL(r.url).origin)reject(403,'الطلب غير صالح.')}
function statusFile(row){return row&&['published','review'].includes(row.status)}
async function mediaRow(db,n){return first(db,'SELECT * FROM mosque_media WHERE id=?',id(n))}
async function bytesBounded(r,expected){
 const claimed=r.headers.get('content-length');if(claimed!==null&&(!/^\d+$/.test(claimed)||Number(claimed)!==expected))reject(400,'حجم الجزء غير صحيح.');
 if(!r.body)reject(400,'جزء فارغ.');
 const reader=r.body.getReader(),out=new Uint8Array(expected);let seen=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(seen+value.byteLength>expected){await reader.cancel();reject(413,'حجم الجزء أكبر من المطلوب.')}out.set(value,seen);seen+=value.byteLength}}finally{reader.releaseLock()}
 if(seen!==expected)reject(400,'لم يكتمل استلام الجزء.');return out;
}
function validMediaSignature(data,mime){
 const str=(o,n)=>String.fromCharCode(...data.subarray(o,o+n));
 if(mime==='application/pdf')return str(0,5)==='%PDF-';
 if(mime==='video/mp4'||mime==='audio/mp4'||mime==='video/quicktime')return ['ftyp','moov','mdat','wide','free','skip'].includes(str(4,4));
 if(mime==='video/webm')return data[0]===0x1a&&data[1]===0x45&&data[2]===0xdf&&data[3]===0xa3;
 if(mime==='audio/wav')return str(0,4)==='RIFF'&&str(8,4)==='WAVE';
 if(mime==='audio/ogg')return str(0,4)==='OggS';
 if(mime==='audio/mpeg'||mime==='audio/aac')return str(0,3)==='ID3'||(data[0]===0xff&&(data[1]&0xe0)===0xe0);
 return false;
}
function mediaRange(raw,size){
 if(!raw)return null;const m=/^bytes=(\d*)-(\d*)$/.exec(raw.trim());if(!m||(!m[1]&&!m[2]))return false;
 const a=m[1]?Number(m[1]):null,b=m[2]?Number(m[2]):null;
 if(a===null){if(!Number.isSafeInteger(b)||b<=0)return false;return {offset:Math.max(0,size-b),length:Math.min(size,b)}}
 if(!Number.isSafeInteger(a)||a>=size||a<0||(b!==null&&(!Number.isSafeInteger(b)||b<a)))return false;
 return {offset:a,length:Math.min(size-1,b??size-1)-a+1};
}
async function mediaFile(r,env,u,n){
 const row=await mediaRow(env.DB,n);if(!statusFile(row)||(row.status!=='published'&&(!u||!STAFF.has(u.role))))reject(404,'الملف غير منشور أو غير متاح.');
 const bucket=requireMediaStorage(env),range=mediaRange(r.headers.get('range'),row.size);
 const headers=new Headers({'Content-Type':row.mime,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Accept-Ranges':'bytes','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"});
 const download=new URL(r.url).searchParams.get('download')==='1'||row.kind==='document',ext=row.filename.split('.').pop().toLowerCase();
 headers.set('Content-Disposition',(download?'attachment':'inline')+'; filename="lecture.'+ext+'"; filename*=UTF-8\'\''+encodeURIComponent(row.filename).replace(/['()*]/g,x=>'%'+x.charCodeAt(0).toString(16).toUpperCase()));
 if(range===false){headers.set('Content-Range','bytes */'+row.size);return new Response(null,{status:416,headers})}
 const object=r.method==='HEAD'?await bucket.head(row.object_key):await bucket.get(row.object_key,range?{range}:undefined);
 if(!object||object.size!==row.size)reject(404,'الملف غير متاح.');
 headers.set('Content-Length',String(range?range.length:row.size));
 if(range)headers.set('Content-Range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+row.size);
 return new Response(r.method==='HEAD'?null:object.body,{status:range?206:200,headers});
}
async function mediaApi(r,env){
 if(!env.DB)reject(503,'قاعدة البيانات غير متاحة مؤقتاً.');
 const db=env.DB,p=new URL(r.url).pathname,m=r.method,u=await resolveUser(r,env);
 if(m==='GET'&&p==='/api/media')return json({items:await rows(db,"SELECT "+MEDIA_FIELDS+" FROM mosque_media WHERE status='published' ORDER BY day DESC,created_at DESC LIMIT 1000")});
 if(m==='GET'&&p==='/api/media/admin'){
  permitted(u,STAFF);const items=await rows(db,"SELECT "+MEDIA_FIELDS+" FROM mosque_media WHERE status<>'deleted' ORDER BY created_at DESC LIMIT 1000");const q=await first(db,"SELECT COALESCE(SUM(size),0) AS used FROM mosque_media WHERE status<>'deleted'");return json({items,used:q.used,limit:MEDIA_TOTAL,maxFile:MEDIA_MAX});
 }
 const fm=p.match(/^\/api\/media\/file\/([a-f0-9-]{36})$/i);
 if(fm&&(m==='GET'||m==='HEAD'))return mediaFile(r,env,u,fm[1]);
 if(m!=='POST')reject(405,'الطريقة غير مسموحة.');
 permitted(u,STAFF);mediaOrigin(r);
 const bucket=requireMediaStorage(env);
 const part=p.match(/^\/api\/media\/part\/([a-f0-9-]{36})\/(\d{1,3})$/i);
 if(part){
  const item=await mediaRow(db,part[1]);if(!item||item.status!=='uploading'||item.created_by!==u.id)reject(404,'جلسة الرفع غير متاحة.');
  if((r.headers.get('content-type')||'').split(';')[0]!=='application/octet-stream')reject(415,'صيغة رفع غير صالحة.');
  const number=Number(part[2]),count=Math.ceil(item.size/MEDIA_PART);if(number<1||number>count)reject(400,'رقم الجزء غير صالح.');
  const expected=Math.min(MEDIA_PART,item.size-(number-1)*MEDIA_PART),data=await bytesBounded(r,expected);
  if(number===1&&!validMediaSignature(data,item.mime))reject(415,'محتوى الملف لا يطابق صيغته.');
  const upload=bucket.resumeMultipartUpload(item.object_key,item.upload_id),result=await upload.uploadPart(number,data);
  await stmt(db,'INSERT INTO mosque_media_parts(media_id,part_number,etag,size) VALUES(?,?,?,?) ON CONFLICT(media_id,part_number) DO UPDATE SET etag=excluded.etag,size=excluded.size',item.id,number,result.etag,expected).run();
  return json({ok:true,part:number});
 }
 const b=await payload(r);
 if(p==='/api/media/create'){
  const title=clean(b.title,150,true),body=clean(b.body,3000),speaker=clean(b.speaker,150,true),category=clean(b.category,30,true),date=day(b.date);
  if(!MEDIA_CATEGORIES.has(category))reject(400,'التصنيف غير صالح.');
  const f=mediaFormat(b.filename),size=Number(b.size);
  if(!Number.isSafeInteger(size)||size<1||size>MEDIA_MAX)reject(413,'الحد الأقصى للملف الواحد 250 ميغابايت.');
  if(b.consent!==true)reject(400,'أكد أنك تملك حق نشر الملف.');
  const n=crypto.randomUUID(),key=mediaKey(n),upload=await bucket.createMultipartUpload(key,{httpMetadata:{contentType:f.mime},customMetadata:{mediaId:n}});
  try{
   const res=await stmt(db,"INSERT INTO mosque_media(id,title,body,speaker,category,day,filename,mime,kind,size,object_key,upload_id,created_by) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COALESCE(SUM(size),0) FROM mosque_media WHERE status<>'deleted')+?<=? AND (SELECT COUNT(*) FROM mosque_media WHERE status<>'deleted')<1000",n,title,body,speaker,category,date,f.name,f.mime,f.kind,size,key,upload.uploadId,u.id,size,MEDIA_TOTAL).run();
   if(!res.meta?.changes)reject(413,'بلغت المكتبة حد التخزين أو عدد الملفات. احذف ملفات غير لازمة.');
  }catch(e){try{await upload.abort()}catch{}throw e}
  return json({ok:true,id:n,chunkSize:MEDIA_PART,parts:Math.ceil(size/MEDIA_PART)});
 }
 if(p==='/api/media/complete'){
  const item=await mediaRow(db,b.id);if(!item||item.created_by!==u.id)reject(404,'جلسة الرفع غير متاحة.');
  if(['review','published'].includes(item.status))return json({ok:true,status:item.status});
  if(item.status!=='uploading')reject(409,'جلسة الرفع غير نشطة.');
  const parts=await rows(db,'SELECT part_number,etag,size FROM mosque_media_parts WHERE media_id=? ORDER BY part_number',item.id),count=Math.ceil(item.size/MEDIA_PART);
  if(parts.length!==count||parts.some((x,i)=>x.part_number!==i+1||x.size!==Math.min(MEDIA_PART,item.size-i*MEDIA_PART)))reject(409,'لم يكتمل رفع جميع أجزاء الملف.');
  let object=await bucket.head(item.object_key);
  if(!object){try{object=await bucket.resumeMultipartUpload(item.object_key,item.upload_id).complete(parts.map(x=>({partNumber:x.part_number,etag:x.etag})))}catch(e){object=await bucket.head(item.object_key);if(!object)throw e}}
  if(!object||object.size!==item.size){if(object)await bucket.delete(item.object_key);reject(409,'تعذر التحقق من حجم الملف. احذف المحاولة وأعد الرفع.')}
  const result=await stmt(db,"UPDATE mosque_media SET status='review',upload_id=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='uploading'",item.id).run();
  if(!result.meta?.changes)reject(409,'تغيّرت حالة الملف. أعد تحميل المكتبة.');
  await db.batch([stmt(db,'DELETE FROM mosque_media_parts WHERE media_id=?',item.id),audit(db,u,'media_uploaded',item.id)]);
  return json({ok:true,status:'review'});
 }
 if(p==='/api/media/status'){
  const item=await mediaRow(db,b.id);if(!item||item.status==='deleted')reject(404,'الملف غير موجود.');
  if(b.action==='approve'){
   permitted(u,new Set(['imam']));if(item.status!=='review')reject(409,'الملف ليس قيد المراجعة.');
   const object=await bucket.head(item.object_key);if(!object||object.size!==item.size)reject(409,'الملف غير مكتمل.');
   await db.batch([stmt(db,"UPDATE mosque_media SET status='published',reviewed_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='review'",u.id,item.id),audit(db,u,'media_approved',item.id)]);return json({ok:true});
  }
  if(b.action==='unpublish'){
   if(item.status!=='published')reject(409,'الملف غير منشور.');
   await db.batch([stmt(db,"UPDATE mosque_media SET status='review',reviewed_by=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='published'",item.id),audit(db,u,'media_unpublished',item.id)]);return json({ok:true});
  }
  if(b.action==='delete'){
   await stmt(db,"UPDATE mosque_media SET status='deleting',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status<>'deleted'",item.id).run();
   if(item.upload_id){try{await bucket.resumeMultipartUpload(item.object_key,item.upload_id).abort()}catch(e){if(!await bucket.head(item.object_key)&&!/not found|does not exist|invalid upload|NoSuchUpload|10024/i.test(String(e?.message)))throw e}}
   await bucket.delete(item.object_key);
   await db.batch([stmt(db,"UPDATE mosque_media SET status='deleted',upload_id=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?",item.id),stmt(db,'DELETE FROM mosque_media_parts WHERE media_id=?',item.id),audit(db,u,'media_deleted',item.id)]);
   return json({ok:true});
  }
  reject(400,'إجراء غير صالح.');
 }
 reject(404,'الخدمة غير متاحة.');
}
