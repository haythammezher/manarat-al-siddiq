'use strict';
const MEDIA_GROUPS={khutbah:'خطب الجمعة',lesson:'الدروس الدينية',lecture:'المحاضرات',quran:'تلاوات وحلقات القرآن',activity:'أنشطة المسجد',other:'مواد أخرى'};
const MEDIA_KINDS={video:'فيديو',audio:'صوتيات',document:'ملف PDF'};
const MEDIA_EXTENSIONS='.mp4,.m4v,.mov,.webm,.mp3,.m4a,.aac,.wav,.ogg,.opus,.pdf';
const MEDIA_LIMIT=250*1024*1024;
let mediaRows=null,mediaAdminData=null,mediaError='',mediaSearch='',mediaCategory='',mediaKind='',mediaSelected='',mediaUploadState=null,mediaBusy=false;
function mediaSize(n){return n>=1024*1024?(n/1024/1024).toLocaleString('ar-LB',{maximumFractionDigits:1})+' م.ب':Math.max(1,Math.ceil(n/1024))+' ك.ب'}
function mediaPath(x,download=false){return '/api/media/file/'+encodeURIComponent(x.id)+(download?'?download=1':'')}
async function refreshMediaPage(page=current){
 if(!['media','mediaadmin'].includes(page))return;
 mediaError='';
 try{if(page==='media'){const result=await request('media');mediaRows=Array.isArray(result.items)?result.items:[];if(mediaSelected&&!mediaRows.some(x=>x.id===mediaSelected))mediaSelected=''}
 else if(staff()){mediaAdminData=await request('media/admin')}else mediaAdminData=null;
 }catch(e){mediaError=e.message; if(page==='mediaadmin')mediaAdminData=null;else mediaRows=null}
}
function mediaTypeIcon(x){return x.kind==='video'?'▶':x.kind==='audio'?'♫':'▤'}
function mediaPublicItems(){return (mediaRows||[]).filter(x=>(!mediaCategory||x.category===mediaCategory)&&(!mediaKind||x.kind===mediaKind)&&(!mediaSearch||[x.title,x.speaker,x.body,MEDIA_GROUPS[x.category]].join(' ').toLocaleLowerCase('ar').includes(mediaSearch.toLocaleLowerCase('ar').trim())))}
function mediaPublicCard(x){return '<article class="card media-item"><div class="media-cover media-cover-'+esc(x.kind)+'" aria-hidden="true"><span>'+mediaTypeIcon(x)+'</span><small>'+esc(MEDIA_KINDS[x.kind]||'ملف')+'</small></div><div class="media-item-content"><small class="muted">'+esc(MEDIA_GROUPS[x.category]||'')+' • '+esc(x.date)+'</small><h2>'+esc(x.title)+'</h2><p class="media-speaker">'+esc(x.speaker)+'</p>'+(x.body?'<p class="media-description">'+esc(x.body)+'</p>':'')+'<small class="muted">'+esc(mediaSize(x.size))+'</small><div class="row">'+(x.kind==='document'?'':'<button class="button" data-media-play="'+esc(x.id)+'">'+(x.kind==='video'?'مشاهدة':'استماع')+'</button>')+'<a class="button secondary" href="'+esc(mediaPath(x,true))+'" download>تحميل '+(x.kind==='document'?'PDF':'الملف')+'</a></div></div></article>'}
function mediaResultHtml(){if(mediaError)return empty(mediaError)+'<button class="button secondary" id="mediaRefresh">إعادة المحاولة</button>';if(mediaRows===null)return empty('جارٍ تحميل مكتبة المسجد…');const items=mediaPublicItems();return items.length?'<p class="muted">'+items.length+' مادة منشورة</p><div class="media-grid">'+items.map(mediaPublicCard).join('')+'</div>':empty(mediaRows.length?'لم يتم العثور على مواد تطابق البحث.':'ستُضاف المحاضرات والفيديوهات هنا بعد رفعها واعتمادها من إمام المسجد.')}
function mediaPlayerHtml(x,admin=false){
 if(!x)return '';
 const player=x.kind==='video'?'<video class="media-video" controls playsinline preload="metadata" src="'+esc(mediaPath(x))+'"></video>':x.kind==='audio'?'<audio class="media-audio" controls preload="metadata" src="'+esc(mediaPath(x))+'"></audio>':'<p>يمكن تحميل الملف لقراءته على جهازك.</p>';
 return '<section class="card media-player"><div class="card-head"><h2>'+esc(x.title)+'</h2><button class="text-button" id="'+(admin?'mediaAdminClosePlayer':'mediaClosePlayer')+'">إغلاق</button></div><p>'+esc(x.speaker)+'</p>'+player+'<p class="muted">إذا لم يعمل التشغيل على جهازك، يمكنك تحميل الملف وتشغيله محليًا.</p><a class="button secondary" href="'+esc(mediaPath(x,true))+'" download>تحميل الملف</a></section>'
}
function mediaPage(){return title('مكتبة الفيديو والمحاضرات','التسجيلات المعتمدة لمسجد أبي بكر الصدّيق – حارة الناعمة')+(staff()?card('إدارة المكتبة','<p>رفع الملفات ومراجعتها وإدارتها.</p>'+button('mediaadmin','إدارة مكتبة الفيديو','button secondary')):'')+
 '<div id="mediaPlayer">'+mediaPlayerHtml((mediaRows||[]).find(x=>x.id===mediaSelected))+'</div><section class="card media-filter"><label>بحث عن عنوان أو محاضر<input id="mediaSearch" type="search" placeholder="مثلاً: خطبة الجمعة" value="'+esc(mediaSearch)+'"></label><div class="form-grid"><label>التصنيف<select id="mediaCategory"><option value="">كل التصنيفات</option>'+Object.entries(MEDIA_GROUPS).map(([k,v])=>'<option value="'+k+'"'+(mediaCategory===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><label>نوع الملف<select id="mediaKind"><option value="">كل الملفات</option>'+Object.entries(MEDIA_KINDS).map(([k,v])=>'<option value="'+k+'"'+(mediaKind===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label></div></section><div id="mediaResults">'+mediaResultHtml()+'</div>'+button('library','الكتب والمقالات','button secondary')}
function mediaProgressHtml(){const p=mediaUploadState;if(!p)return '';const pct=Math.round(p.percent||0);return '<div class="media-upload-progress" role="status"><b>'+esc(p.message)+'</b><div class="progress"><div style="width:'+pct+'%"></div></div><small>'+pct+'%</small></div>'}
function updateMediaProgress(message,percent){mediaUploadState={message,percent};const el=$('#mediaUploadProgress');if(el)el.innerHTML=mediaProgressHtml()}
function mediaUploadForm(){return '<form id="mediaUploadForm" class="form-grid"><label class="full">عنوان المادة<input name="title" maxlength="150" required></label><label class="full">اسم المحاضر / المصدر<input name="speaker" maxlength="150" required placeholder="مثلاً: الشيخ طارق وفيق مزهر"></label><label>التصنيف<select name="category">'+Object.entries(MEDIA_GROUPS).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><label>تاريخ المحاضرة<input name="date" type="date" value="'+dateKey()+'" required></label><label class="full">وصف مختصر<textarea name="body" maxlength="3000" rows="3"></textarea></label><label class="full">اختر فيديو أو تسجيلًا صوتيًا أو PDF<input name="file" type="file" accept="'+MEDIA_EXTENSIONS+'" required><small class="muted">MP4، MOV، WebM، MP3، M4A، AAC، WAV، OGG، PDF • حتى 250 ميغابايت لكل ملف.</small></label><label class="check full"><input name="consent" type="checkbox" required> أملك حق رفع ونشر هذا التسجيل، وأوافق على إتاحته للجمهور بعد الاعتماد.</label><button type="submit" class="button full"'+(mediaBusy?' disabled':'')+'>'+(mediaBusy?'جارٍ الرفع…':'رفع الملف للمراجعة')+'</button><div id="mediaUploadProgress" class="full">'+mediaProgressHtml()+'</div></form>'}
function mediaAdminItem(x){const labels={uploading:'رفع غير مكتمل',review:'بانتظار اعتماد الإمام',published:'منشور',deleting:'بانتظار استكمال الحذف'};return '<article class="list-item media-admin-item"><div><span class="badge">'+esc(labels[x.status]||x.status)+'</span><h3>'+esc(x.title)+'</h3><small>'+esc(x.speaker)+' • '+esc(MEDIA_KINDS[x.kind])+' • '+esc(mediaSize(x.size))+' • '+esc(x.date)+'</small></div><div class="row">'+(['review','published'].includes(x.status)?'<button class="button secondary" data-media-preview="'+esc(x.id)+'">معاينة الملف</button>':'')+(x.status==='review'&&session.role==='imam'?'<button class="button" data-media-action="approve" data-media-id="'+esc(x.id)+'">اعتماد ونشر</button>':'')+(x.status==='published'?'<button class="button outline" data-media-action="unpublish" data-media-id="'+esc(x.id)+'">إلغاء النشر</button>':'')+'<button class="button outline media-danger" data-media-action="delete" data-media-id="'+esc(x.id)+'" '+(mediaBusy?'disabled':'')+'>حذف الملف</button></div></article>'}
function mediaAdminPage(){
 const head=title('إدارة مكتبة التسجيلات','رفع ومراجعة ونشر الملفات من حسابات المسجد المخوّلة');
 if(initialLoad)return head+empty('جارٍ التحقق من الصلاحيات…');
 if(!staff())return head+card('الوصول مقيّد',session.signedIn?empty('هذا القسم لإدارة المسجد والإمام فقط.'):signIn());
 if(mediaError)return head+empty(mediaError)+'<button class="button secondary" id="mediaRefresh">إعادة المحاولة</button>';
 const d=mediaAdminData;if(!d)return head+empty('جارٍ تحميل بيانات المكتبة…');
 const percent=Math.min(100,Math.round(Number(d.used)/Number(d.limit)*100))||0;
 return head+button('media','عرض المكتبة العامة','button secondary')+card('مساحة تخزين المكتبة','<p>'+esc(mediaSize(d.used))+' من '+esc(mediaSize(d.limit))+' مستخدمة</p><div class="progress"><div style="width:'+percent+'%"></div></div>')+card('رفع تسجيل أو محاضرة',mediaUploadForm())+'<div id="mediaAdminPlayer"></div>'+card('الملفات المرفوعة ('+d.items.length+')',d.items.length?d.items.map(mediaAdminItem).join(''):empty('لم تُرفع ملفات بعد.'))+'<p class="muted">الملفات الجديدة لا تظهر للجمهور إلا بعد اعتماد الإمام. إذا انقطع الاتصال أثناء الرفع، احذف المحاولة غير المكتملة ثم أعد الرفع.</p>'
}
async function uploadMedia(form){
 if(mediaBusy||!staff())return;
 const data=new FormData(form),file=data.get('file');
 if(!file||!file.size||file.size>MEDIA_LIMIT){toast('اختر ملفًا صالحًا لا يتجاوز 250 ميغابايت.');return}
 if(!MEDIA_EXTENSIONS.split(',').includes('.'+file.name.split('.').pop().toLowerCase())){toast('صيغة غير مدعومة.');return}
 const submit=form.querySelector('button[type="submit"]');mediaBusy=true;if(submit)submit.disabled=true;
 let uploadId='';
 try{
  updateMediaProgress('جارٍ تجهيز الرفع…',0);
  const result=await request('media/create',{title:data.get('title'),speaker:data.get('speaker'),body:data.get('body'),category:data.get('category'),date:data.get('date'),filename:file.name,size:file.size,consent:data.get('consent')==='on'});
  uploadId=result.id;const chunk=Number(result.chunkSize),parts=Number(result.parts);
  if(!Number.isSafeInteger(chunk)||chunk<1||!Number.isSafeInteger(parts)||parts!==Math.ceil(file.size/chunk))throw Error('تعذّر بدء جلسة الرفع.');
  for(let part=1;part<=parts;part++){
   const start=(part-1)*chunk,end=Math.min(file.size,start+chunk),blob=file.slice(start,end);
   let err=null;for(let attempt=0;attempt<2;attempt++){try{const response=await fetch('/api/media/part/'+encodeURIComponent(uploadId)+'/'+part,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:blob,cache:'no-store'});if(!response.ok){let d={};try{d=await response.json()}catch{}throw Error(d.error||'تعذّر رفع جزء من الملف.')}err=null;break}catch(e){err=e}}
   if(err)throw err;
   updateMediaProgress('جارٍ رفع الملف • '+part+' / '+parts,Math.floor(end/file.size*95));
  }
  updateMediaProgress('جارٍ التحقق من اكتمال الملف…',98);await request('media/complete',{id:uploadId});updateMediaProgress('تم رفع الملف وإرساله للمراجعة.',100);toast('تم رفع التسجيل بنجاح. ينتظر اعتماد الإمام.');form.reset();
 }catch(e){updateMediaProgress('لم يكتمل الرفع: '+e.message,mediaUploadState?.percent||0);toast(e.message)}
 finally{mediaBusy=false;if(submit)submit.disabled=false;if(current==='mediaadmin'){await refreshMediaPage('mediaadmin');if(current==='mediaadmin')render()}}
}
function registerMediaListeners(){
 document.addEventListener('input',e=>{if(e.target.id==='mediaSearch'){mediaSearch=e.target.value;const out=$('#mediaResults');if(out)out.innerHTML=mediaResultHtml()}});
 document.addEventListener('change',e=>{const x=e.target;if(x.id==='mediaCategory'||x.id==='mediaKind'){if(x.id==='mediaCategory')mediaCategory=x.value;else mediaKind=x.value;const out=$('#mediaResults');if(out)out.innerHTML=mediaResultHtml()}});
 document.addEventListener('submit',e=>{if(e.target.id!=='mediaUploadForm')return;e.preventDefault();uploadMedia(e.target)});
 document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='mediaRefresh'){await refreshMediaPage();render();return}
  if(b.dataset.mediaPlay){mediaSelected=b.dataset.mediaPlay;const x=(mediaRows||[]).find(x=>x.id===mediaSelected);const out=$('#mediaPlayer');if(out&&x){out.innerHTML=mediaPlayerHtml(x);out.scrollIntoView({behavior:'smooth',block:'start'})}return}
  if(b.id==='mediaClosePlayer'){mediaSelected='';const out=$('#mediaPlayer');if(out)out.innerHTML='';return}
  if(b.dataset.mediaPreview){const x=mediaAdminData?.items.find(x=>x.id===b.dataset.mediaPreview),out=$('#mediaAdminPlayer');if(x&&out){out.innerHTML=mediaPlayerHtml(x,true);out.scrollIntoView({behavior:'smooth',block:'start'})}return}
  if(b.id==='mediaAdminClosePlayer'){const out=$('#mediaAdminPlayer');if(out)out.innerHTML='';return}
  if(b.dataset.mediaAction){if(mediaBusy)return;const action=b.dataset.mediaAction;if(action==='delete'&&!confirm('حذف هذا الملف نهائيًا من التخزين؟ لا يمكن استعادته.'))return;if(action==='approve'&&!confirm('هل راجعت التسجيل وتوافق على نشره للجمهور؟'))return;b.disabled=true;try{await request('media/status',{id:b.dataset.mediaId,action});toast(action==='approve'?'تم النشر للعامة.':action==='unpublish'?'تم إيقاف النشر.':'تم حذف الملف.');mediaRows=null;await refreshMediaPage('mediaadmin');if(current==='mediaadmin')render()}catch(err){toast(err.message)}finally{b.disabled=false}}
 });
}
