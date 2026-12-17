import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/manifest+json; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const assets={};
function walk(dir,prefix=''){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const fp=path.join(dir,ent.name),key=prefix+'/'+ent.name;if(ent.isDirectory())walk(fp,key);else if(mime[path.extname(ent.name)])assets[key]=[mime[path.extname(ent.name)],fs.readFileSync(fp).toString('base64')]}}
walk(path.join(root,'web'));
fs.rmSync('dist',{recursive:true,force:true});
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/server/index.js','const ASSETS = '+JSON.stringify(assets)+';\n'+fs.readFileSync('worker/server.js','utf8')+'\n'+fs.readFileSync('worker/media.js','utf8'));
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Worker built with '+Object.keys(assets).length+' assets.');
