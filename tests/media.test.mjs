import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import Worker from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');
sql.exec('PRAGMA foreign_keys=ON;');
for(const file of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())sql.exec(fs.readFileSync('drizzle/'+file,'utf8'));
class Prepared{constructor(q,args=[]){this.q=q;this.args=args}bind(...args){return new Prepared(this.q,args)}async first(){return sql.prepare(this.q).get(...this.args)||null}async all(){return {results:sql.prepare(this.q).all(...this.args)}}async run(){return {meta:{changes:Number(sql.prepare(this.q).run(...this.args).changes)}}}}
const DB={prepare:q=>new Prepared(q),batch:async a=>{sql.exec('BEGIN');try{const out=[];for(const x of a)out.push(await x.run());sql.exec('COMMIT');return out}catch(e){sql.exec('ROLLBACK');throw e}}};
const uploads=new Map(),objects=new Map();
const BUCKET={
 async createMultipartUpload(key){const uploadId=crypto.randomUUID();uploads.set(uploadId,{key,parts:new Map()});return this.resumeMultipartUpload(key,uploadId)},
 resumeMultipartUpload(key,uploadId){const find=()=>{const u=uploads.get(uploadId);if(!u||u.key!==key)throw Error('NoSuchUpload');return u};return {uploadId,async uploadPart(partNumber,data){const u=find(),etag='p'+partNumber+'-'+crypto.randomUUID();u.parts.set(partNumber,{data:Buffer.from(data),etag});return {partNumber,etag}},async complete(parts){const u=find(),data=Buffer.concat(parts.map(p=>{const q=u.parts.get(p.partNumber);assert.equal(p.etag,q.etag);return q.data}));objects.set(key,data);uploads.delete(uploadId);return {size:data.length}},async abort(){find();uploads.delete(uploadId)}}},
 async head(key){const x=objects.get(key);return x?{size:x.length}:null},
 async get(key,opts){const x=objects.get(key);if(!x)return null;const part=opts?.range?x.subarray(opts.range.offset,opts.range.offset+opts.range.length):x;return {size:x.length,body:new Blob([part]).stream()}},
 async delete(key){objects.delete(key)}
};
const host='https://mosque.example.test',env={DB,BUCKET,MOSQUE_OWNER_EMAIL:'owner@example.test'};
const owner=['owner','owner@example.test'],imam=['imam','imam@example.test'],member=['member','member@example.test'];
async function request(path,user,body,status=200,{raw=false,origin=host,headers={},method}={}){const h={...headers};if(user){h['oai-authenticated-user-id']=user[0];h['oai-authenticated-user-email']=user[1]}if(body!==undefined){h.origin=origin;h['content-type']=raw?'application/octet-stream':'application/json'}const res=await Worker.fetch(new Request(host+'/api/'+path,{headers:h,method:method||(body===undefined?'GET':'POST'),body:body===undefined?undefined:raw?body:JSON.stringify(body)}),env);assert.equal(res.status,status,path+' '+(res.status!==status?await res.clone().text():''));return res}
const call=async(...args)=>(await request(...args)).json();
await call('state',owner);await call('invite',owner,{email:imam[1],role:'imam'});await call('state',imam);
await call('media/admin',member,undefined,403);await call('media/admin',null,undefined,401);
const data={title:'محاضرة اختبار',speaker:'محاضر اختبار',category:'lecture',date:'2026-12-17',filename:'محاضرة.mp4',size:8*1024*1024+123,consent:true};
await call('media/create',null,data,401);await call('media/create',member,data,403);await call('media/create',owner,{...data,filename:'bad.html'},415);await call('media/create',owner,{...data,size:250*1024*1024+1},413);await call('media/create',owner,data,403,{origin:'https://evil.example.com'});await call('media/create',owner,{...data,consent:false},400);
const a=await call('media/create',owner,data);assert.equal(a.parts,2);assert.equal(a.chunkSize,8*1024*1024);
assert.equal((await call('media',null)).items.length,0);
await call('media/complete',owner,{id:a.id},409);
await request('media/file/'+a.id,null,undefined,404);
const first=Buffer.alloc(a.chunkSize);first.write('ftyp',4);const last=Buffer.alloc(123,7);
await call('media/part/'+a.id+'/1',member,first,403,{raw:true});
await call('media/part/'+a.id+'/1',imam,first,404,{raw:true});
await call('media/part/'+a.id+'/1',owner,first,403,{raw:true,origin:'https://evil.example.com'});
await call('media/part/'+a.id+'/1',owner,Buffer.alloc(a.chunkSize),415,{raw:true});
await call('media/part/'+a.id+'/1',owner,first,200,{raw:true});
await call('media/part/'+a.id+'/2',owner,Buffer.alloc(124),413,{raw:true});
await call('media/part/'+a.id+'/2',owner,last,200,{raw:true});
await call('media/complete',owner,{id:a.id});assert.equal((await call('media/admin',owner)).items[0].status,'review');
assert.equal((await call('media',null)).items.length,0);await request('media/file/'+a.id,null,undefined,404);await request('media/file/'+a.id,member,undefined,404);
const preview=await request('media/file/'+a.id,imam,undefined,206,{headers:{Range:'bytes=4-7'}});assert.equal(await preview.text(),'ftyp');
await call('media/status',owner,{id:a.id,action:'approve'},403);
await call('media/status',imam,{id:a.id,action:'approve'});
const pub=(await call('media',null)).items[0];assert.equal(pub.title,data.title);assert.equal(pub.size,data.size);assert.equal(pub.status,'published');assert.ok(!('object_key' in pub)&&!('upload_id' in pub)&&!('created_by' in pub));
const file=await request('media/file/'+a.id+'?download=1',null,undefined,206,{headers:{Range:'bytes=-123'}});assert.equal(file.headers.get('content-type'),'video/mp4');assert.match(file.headers.get('content-disposition'),/^attachment/);assert.equal(file.headers.get('content-range'),'bytes '+a.chunkSize+'-'+(data.size-1)+'/'+data.size);assert.deepEqual(Buffer.from(await file.arrayBuffer()),last);
const head=await request('media/file/'+a.id,null,undefined,200,{method:'HEAD'});assert.equal(head.headers.get('content-length'),String(data.size));assert.equal(head.headers.get('cache-control'),'no-store');
await request('media/file/'+a.id,null,undefined,416,{headers:{Range:'bytes='+data.size+'-'}});
await call('media/status',member,{id:a.id,action:'delete'},403);
await call('media/status',owner,{id:a.id,action:'unpublish'});assert.equal((await call('media',null)).items.length,0);await request('media/file/'+a.id,null,undefined,404);
await call('media/status',owner,{id:a.id,action:'delete'});assert.equal(objects.size,0);assert.equal((await call('media/admin',owner)).used,0);assert.equal((await call('media/admin',owner)).items.length,0);
const incomplete=await call('media/create',owner,{...data,size:100,filename:'audio.mp3'});await call('media/status',owner,{id:incomplete.id,action:'delete'});assert.equal(uploads.size,0);
console.log('PASS: D1 migration, R2 multipart upload simulation, auth, size/type validation, imam review, public/private download, range streaming, unpublish and deletion.');
