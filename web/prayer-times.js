/* Beirut reference prayer times. Astronomical calculation, not an official timetable.
 * Method parameters: https://muslimsalat.com/accuracy?lang=en (Lebanon / Beirut).
 * Beirut city centre: 33.8938 N, 35.5018 E. Fajr 19.8°, Isha 16.8°, Asr standard.
 * Minute adjustments reported by the reference: Fajr +1, Asr -1, Isha +4.
 */
(function(root){
'use strict';
const lat=33.8938, lon=35.5018, D=Math.PI/180;
function solar(jd){
 const T=(jd-2451545)/36525, L=((280.46646+T*(36000.76983+T*.0003032))%360+360)%360, M=357.52911+T*(35999.05029-.0001537*T), e=.016708634-T*(.000042037+.0000001267*T);
 const C=Math.sin(M*D)*(1.914602-T*(.004817+.000014*T))+Math.sin(2*M*D)*(.019993-.000101*T)+Math.sin(3*M*D)*.000289;
 const om=125.04-1934.136*T, lambda=(L+C-.00569-.00478*Math.sin(om*D))*D;
 const eps=(23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*Math.cos(om*D))*D;
 const dec=Math.asin(Math.sin(eps)*Math.sin(lambda));
 const y=Math.tan(eps/2)**2;
 const eq=4/D*(y*Math.sin(2*L*D)-2*e*Math.sin(M*D)+4*e*y*Math.sin(M*D)*Math.cos(2*L*D)-.5*y*y*Math.sin(4*L*D)-1.25*e*e*Math.sin(2*M*D));
 return {dec,eq};
}
function parse(day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return null;
 const d=new Date(day+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===day?d:null;
}
function shift(day,n){const d=parse(day);if(!d)return null;d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function tzMinutes(day){const d=new Date(day+'T12:00:00Z');const s=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Beirut',timeZoneName:'longOffset'}).formatToParts(d).find(x=>x.type==='timeZoneName').value;const m=s.match(/GMT([+-])(\d\d):(\d\d)/);if(!m)throw Error('Timezone unavailable');return (m[1]==='-'?-1:1)*(+m[2]*60+ +m[3])}
function format(min){min=((Math.round(min)%1440)+1440)%1440;return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')}
function calculate(day){
 const d=parse(day);if(!d)return null;const jd=d.getTime()/86400000+2440587.5, tz=tzMinutes(day);
 function event(type){
  let minutes=720-4*lon;
  for(let i=0;i<4;i++){
   const {dec,eq}=solar(jd+minutes/1440);let noon=720-4*lon-eq;
   if(type==='noon'){minutes=noon;continue}
   const alt=type==='asr'?Math.atan(1/(1+Math.tan(Math.abs(lat*D-dec)))):({fajr:-19.8,isha:-16.8,sunrise:-.833,maghrib:-.833}[type])*D;
   const v=(Math.sin(alt)-Math.sin(lat*D)*Math.sin(dec))/(Math.cos(lat*D)*Math.cos(dec));
   const h=Math.acos(Math.max(-1,Math.min(1,v)))/D;
   minutes=noon+(type==='fajr'||type==='sunrise'?-4:4)*h;
  }
  return minutes+tz;
 }
 return {adhan:[format(event('fajr')+1),format(event('noon')),format(event('asr')-1),format(event('maghrib')),format(event('isha')+4)],sunrise:format(event('sunrise'))};
}
root.BeirutPrayerTimes={calculate,shift,tzMinutes};
})(typeof module==='object'?module.exports:window);
