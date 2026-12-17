import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import Worker from '../dist/server/index.js';
const sqlite=new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON;');
sqlite.exec(fs.readFileSync('drizzle/0000_mosque_v2.sql','utf8'));
// A pre-existing record must survive the additive V3 migration.
sqlite.exec("INSERT INTO mosque_content (id,kind,title,day,status,created_by) VALUES ('legacy-v2','posts','Legacy','2026-12-16','published','legacy')");
sqlite.exec(fs.readFileSync('drizzle/0001_mosque_v3.sql','utf8'));
assert.equal(sqlite.prepare("SELECT title,category FROM mosque_content WHERE id='legacy-v2'").get().title,'Legacy');
assert.equal(sqlite.prepare("SELECT title,category FROM mosque_content WHERE id='legacy-v2'").get().category,'');
sqlite.exec("DELETE FROM mosque_content WHERE id='legacy-v2'");

class Prepared{
 constructor(q,args=[]){this.q=q;this.args=args}
 bind(...args){return new Prepared(this.q,args)}
 async all(){return {results:sqlite.prepare(this.q).all(...this.args)}}
 async first(){return sqlite.prepare(this.q).get(...this.args)||null}
 async run(){const r=sqlite.prepare(this.q).run(...this.args);return {meta:{changes:Number(r.changes)}}}
}
const DB={prepare:q=>new Prepared(q),batch:async list=>{sqlite.exec('BEGIN');try{const out=[];for(const p of list)out.push(await p.run());sqlite.exec('COMMIT');return out}catch(e){sqlite.exec('ROLLBACK');throw e}}};
const env={DB,MOSQUE_OWNER_EMAIL:'owner@example.test'},host='https://mosque.example.test';
const owner=['owner-id','owner@example.test'],imam=['imam-id','imam@example.test'],member=['member-id','member@example.test'],other=['other-id','other@example.test'],admin=['admin-id','admin@example.test'];
async function call(path,user,body,expected=200,origin=host){let h={};if(user){h['oai-authenticated-user-id']=user[0];h['oai-authenticated-user-email']=user[1]}if(body!==undefined){h.origin=origin;h['content-type']='application/json'}const r=await Worker.fetch(new Request(host+'/api/'+path,{method:body===undefined?'GET':'POST',headers:h,body:body===undefined?undefined:JSON.stringify(body)}),env);const d=await r.json();assert.equal(r.status,expected,path+' '+JSON.stringify(d));return d}
const state=await call('state',owner);assert.equal(state.role,'owner');
assert.equal((await call('state',member)).role,'member');
await call('admin',member,undefined,403);await call('prayers',member,{day:'2026-12-16',adhan:['05:00','','','',''],iqama:['','','','','']},403);
await call('prayers',owner,{day:'2026-12-16',adhan:['05:00','','','',''],iqama:['05:20','','','','']});
assert.equal((await call('state',member)).prayers['2026-12-16'].iqama[0],'05:20');
await call('prayers',owner,{day:'2026-12-16',adhan:['05:00','','','',''],iqama:['','','','','']},403,'https://evil.example.test');
await call('invite',owner,{email:imam[1],role:'imam'});assert.equal((await call('state',imam)).role,'imam');
await call('invite',owner,{email:admin[1],role:'admin'});assert.equal((await call('state',admin)).role,'admin');await call('invite',admin,{email:'bad@example.test',role:'admin'},403);
const content={kind:'sermons',title:'خطبة اختبار',date:'2026-12-16',source:'مصدر اختبار لا ينشر',url:'https://example.test/audio',body:'بيانات اصطناعية'};
const sermon=await call('content',owner,content);assert.equal(sermon.status,'review');assert.equal((await call('state',member)).content.length,0);
await call('content/status',owner,{id:sermon.id,action:'approve',revision:1},403);
await call('content/status',imam,{id:sermon.id,action:'approve',revision:1});
assert.equal((await call('state',member)).content[0].title,content.title);
await call('content',admin,{...content,id:sermon.id,title:'نسخة معدلة'});
assert.equal((await call('state',member)).content.length,0);
await call('content/status',imam,{id:sermon.id,action:'approve',revision:1},409);
const post=await call('content',admin,{kind:'posts',title:'إعلان اختبار',date:'2026-12-16',body:'نص اختبار'});
assert.equal(post.status,'published');
const ev=await call('content',admin,{kind:'events',title:'نشاط اختبار',date:'2026-12-16',capacity:1});
await call('register',member,{id:ev.id,name:'مشارك اختباري',contact:'',consent:true});await call('register',other,{id:ev.id,name:'مشارك ثان',contact:'',consent:true},409);
await call('registrations?event='+ev.id,other,undefined,403);assert.equal((await call('registrations?event='+ev.id,admin)).registrations.length,1);
await call('unregister',member,{id:ev.id});await call('register',other,{id:ev.id,name:'مشارك ثان',contact:'',consent:true});
await call('questions',member,{question:'سؤال اصطناعي خاص'});const mine=await call('questions',member);assert.equal(mine.mine.length,1);
assert.equal((await call('questions',other)).mine.length,0);assert.equal((await call('questions',owner)).inbox.length,0);assert.equal((await call('questions',admin)).inbox.length,0);
const inbox=await call('questions',imam);assert.equal(inbox.inbox.length,1);await call('questions/answer',owner,{id:mine.mine[0].id,answer:'اختبار'},403);await call('questions/answer',imam,{id:mine.mine[0].id,answer:'الرد التجريبي'});
assert.equal((await call('questions',member)).mine[0].answer,'الرد التجريبي');
await call('content/status',admin,{id:post.id,action:'archive'});assert.ok(!(await call('state',member)).content.some(x=>x.id===post.id));
await call('revoke',owner,{user_id:admin[0]});assert.equal((await call('state',admin)).role,'member');
await call('questions',null,undefined,401);
const guest=await call('state',null);assert.equal(guest.role,'guest');assert.equal(guest.signedIn,false);assert.deepEqual(guest.registered,[]);assert.ok(guest.content.every(x=>x.status==='published'));
await call('admin',null,undefined,401);
await call('registrations?event='+ev.id,null,undefined,401);
await call('prayers',null,{day:'2026-12-16',adhan:['05:00','','','',''],iqama:['','','','','']},401);
await call('invite',null,{email:'somebody@example.test',role:'admin'},401);
const manifest=await Worker.fetch(new Request(host+'/manifest.json'),env);assert.equal(manifest.status,200);const m=await manifest.json();assert.equal(m.display,'standalone');assert.equal(m.scope,'/');assert.equal(m.icons.length,2);
const sw=await Worker.fetch(new Request(host+'/sw.js'),env);assert.equal(sw.status,200);assert.equal(sw.headers.get('cache-control'),'no-store');
const qr=await Worker.fetch(new Request(host+'/assets/install-qr.png'),env);assert.equal(qr.status,200);assert.equal(qr.headers.get('content-type'),'image/png');
console.log('PASS: anonymous visitor permissions, private admin and registrations, install manifest, service worker and QR.');

const html=await Worker.fetch(new Request(host+'/'),env);assert.equal(html.status,200);assert.ok((await html.text()).includes('منارة الصدّيق'));
const image=await Worker.fetch(new Request(host+'/assets/imam-tarek-mezher.webp'),env);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/webp');
console.log('PASS: SQL migration, real SQLite-backed APIs, owner bootstrap, RBAC, prayer sync, content review, event capacity, private questions, cross-origin rejection, staff revocation, archived content, assets.');
// Validate provider payload and ensure the Quran route never transmits visitor headers or identity.
const oldFetch=globalThis.fetch;
try{
  let usedURL;
  globalThis.fetch=async (url,opts)=>{usedURL=url;assert.equal(opts.headers.Accept,'application/json');assert.equal(Object.keys(opts.headers).length,1);return Response.json({data:{number:1,name:'عنوان اختباري',edition:{identifier:'quran-uthmani'},numberOfAyahs:1,ayahs:[{number:1,numberInSurah:1,text:'بيانات اختبار فقط، ليست نصاً قرآنياً',juz:1,page:1}]}})};
  const q=await Worker.fetch(new Request(host+'/api/quran/1'),env);
  assert.equal(q.status,200);assert.equal((await q.json()).verses.length,1);assert.equal(usedURL,'https://api.alquran.cloud/v1/surah/1/quran-uthmani');
  assert.equal((await Worker.fetch(new Request(host+'/api/quran/115'),env)).status,400);
  globalThis.fetch=async()=>Response.json({data:{number:1,edition:{identifier:'unverified'},numberOfAyahs:0,ayahs:[]}});
  assert.equal((await Worker.fetch(new Request(host+'/api/quran/1'),env)).status,503);
}finally{globalThis.fetch=oldFetch}
const classPost=await call('content',owner,{kind:'kids',title:'حلقة تحفيظ اختبار',date:'2026-12-16',source:'مصدر اختبار',capacity:4});
await call('content/status',imam,{id:classPost.id,action:'approve',revision:1});
await call('register',member,{id:classPost.id,name:'ولي أمر اختباري',contact:'',consent:true});
const lesson=await call('content',owner,{kind:'kids',title:'درس لا تسجيل له',date:'2026-12-16',source:'مصدر اختبار',capacity:0});
await call('content/status',imam,{id:lesson.id,action:'approve',revision:1});
await call('register',other,{id:lesson.id,name:'ولي أمر اختباري',contact:'',consent:true},404);
console.log('PASS: Quran route shape and source validation, failed-service fallback, adult guardian registration and no-registration teaching materials.');

// V3: broadcast management, category classification and genuine aggregate usage.
assert.equal((await call('state',null)).broadcast.state,'idle');
await call('broadcast',null,{state:'live',title:'test',url:'https://youtube.com/watch?v=test'},401);
await call('broadcast',member,{state:'live',title:'test',url:'https://youtube.com/watch?v=test'},403);
await call('broadcast',imam,{state:'live',title:'test',url:'https://youtube.com/watch?v=test'},403);
await call('broadcast',owner,{state:'live',title:'test',url:'https://evil.example.test/watch'},400);
await call('broadcast',owner,{state:'live',title:'test',url:''},400);
await call('broadcast',owner,{state:'scheduled',title:'test',date:'2026-12-20',time:''},400);
await call('broadcast',owner,{state:'scheduled',title:'بث تجريبي',date:'2026-12-20',time:'12:00',url:'https://www.facebook.com/example'});
let b=(await call('state',null)).broadcast;assert.equal(b.state,'scheduled');assert.equal(b.time,'12:00');assert.equal(b.title,'بث تجريبي');assert.ok(!('updated_by' in b));
await call('broadcast',owner,{state:'live',title:'بث مباشر تجريبي',url:'https://youtu.be/test'});
assert.equal((await call('state',null)).broadcast.state,'live');
await call('broadcast',owner,{state:'idle',title:'مسودة مخفية',url:'https://youtu.be/test'});
assert.deepEqual((await call('state',null)).broadcast,{state:'idle'});
assert.equal((await call('admin',owner)).broadcast.title,'مسودة مخفية');
await call('content',owner,{kind:'events',category:'video',title:'invalid',date:'2026-12-20'},400);
await call('content',owner,{kind:'kids',category:'quran_class',title:'invalid',date:'2026-12-20',source:'review',capacity:0},400);
const course=await call('content',owner,{kind:'events',category:'quran_class',title:'حلقة كبار اختبار',date:'2026-12-20',capacity:1});
await call('register',member,{id:course.id,name:'مشارك اختباري',consent:true});
await call('register',other,{id:course.id,name:'مشارك ثان',consent:true},409);
const publicCourse=(await call('state',null)).content.find(x=>x.id===course.id);
assert.equal(publicCourse.category,'quran_class');assert.equal(publicCourse.registration_count,1);assert.equal(publicCourse.capacity,1);assert.ok(!('display_name' in publicCourse));
const report=(await call('admin',owner)).stats;assert.ok(report.participants>=1);assert.ok(report.registrations>=1);assert.ok(report.quranClasses>=2);assert.ok(report.prayerDays>=1);assert.ok(report.byKind.find(x=>x.kind==='events'));
assert.equal((await call('admin',imam)).stats,null);
assert.equal((await call('state',null)).version,'3.1');
assert.equal((await Worker.fetch(new Request(host+'/v3.js'),env)).status,200);
console.log('PASS: additive migration with legacy data, central broadcast RBAC, URL validation, class capacity, public anonymous content and private aggregate statistics.');

await call('invite',owner,{email:'wrong @example.test',role:'imam'},400);
await call('invite',owner,{email:'wrong@example..test',role:'imam'},400);
await call('invite',owner,{email:'bad\u200e@example.test',role:'imam'},400);
await call('invite',owner,{email:'  new@example.test  ',role:'imam'},200);
assert.equal((await call('state',['new-id','new@example.test'])).role,'imam');
console.log('PASS: role invitation email validation and exact identity matching.');
