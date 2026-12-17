'use strict';
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;toast('تم تثبيت التطبيق');});
document.addEventListener('click',async e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.id==='installApp'){
   if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone){toast('التطبيق مثبت بالفعل');return}
   if(installPrompt){let prompt=installPrompt;installPrompt=null;try{await prompt.prompt();await prompt.userChoice}catch{document.querySelector('#installHelp').open=true}return}
   const help=document.querySelector('#installHelp');if(help){help.open=true;help.scrollIntoView({behavior:'smooth',block:'nearest'})}return
 }
 if(button.id==='shareApp'){
   const url=location.origin+'/',text='منارة الصدّيق – مسجد أبي بكر الصدّيق، حارة الناعمة. تطبيق المسجد للقرآن ومواقيت الصلاة والأنشطة.';
   if(navigator.share)try{await navigator.share({title:'منارة الصدّيق',text,url});return}catch(err){if(err.name==='AbortError')return}
   if(navigator.clipboard)try{await navigator.clipboard.writeText(text+'\n'+url);toast('تم نسخ رسالة المشاركة');return}catch{}
   toast('استخدم زر نسخ الرابط أو رمز QR.');
 }
});
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{});}
