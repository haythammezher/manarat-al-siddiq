'use strict';
/* Selected Quranic passages and transmitted supplications, manually transcribed in Arabic.
 * References are included per entry; unnumbered ruqyah passages use a reading-completion check,
 * never a prescribed number. Progress is local to this device. */
const ADHKAR_QURAN={
 fatihah:{label:'سورة الفاتحة',url:'https://quran.com/1',text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ'},
 kursi:{label:'البقرة: 255',url:'https://quran.com/2/255',text:'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ'},
 ikhlas:{label:'سورة الإخلاص',url:'https://quran.com/112',text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nقُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ'},
 falaq:{label:'سورة الفلق',url:'https://quran.com/113',text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nقُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'},
 nas:{label:'سورة الناس',url:'https://quran.com/114',text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nقُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ'},
 last2:{label:'البقرة: 285–286',url:'https://quran.com/2/285-286',text:'آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِنْ رُسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝\nلَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِنْ قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنْتَ مَوْلَانَا فَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ'}
};
const H=(label,book,num)=>({label,url:'https://sunnah.com/'+book+':'+num});
const B=n=>H('صحيح البخاري '+n,'bukhari',n);
const M=n=>H('صحيح مسلم '+n,'muslim',n);
const D=n=>H('سنن أبي داود '+n,'abudawud',n);
const SRC_KURSI_DAILY={label:'حديث أُبيّ بن كعب – السلسلة الصحيحة 7/743',url:'https://dorar.net/h/UA2ZPwXk'};
function qEntry(id,title,keys,count,ref,note=''){return {id,title,passages:keys.map(k=>ADHKAR_QURAN[k]),count,refs:[...keys.map(k=>({label:ADHKAR_QURAN[k].label,url:ADHKAR_QURAN[k].url})),ref].filter(Boolean),note}}
function dEntry(id,title,text,count,refs,note=''){return {id,title,text,count,refs:Array.isArray(refs)?refs:[refs],note}}
const THREE=['ikhlas','falaq','nas'];
const COMMON_DHIKR=[
 dEntry('sayyid','سيّد الاستغفار','اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',1,B(6306)),
 dEntry('bismillah','بسم الله الذي لا يضرّ','بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ.',3,D(5088)),
 dEntry('afiyah','دعاء العفو والعافية','اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي.',1,D(5074)),
 dEntry('fitra','الاستعاذة من شرّ النفس والشيطان','اللَّهُمَّ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَشَرِّ الشَّيْطَانِ وَشِرْكِهِ.',1,D(5067)),
 dEntry('body','دعاء العافية في البدن','اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ.',3,D(5090)),
 dEntry('poverty','الاستعاذة من الكفر والفقر','اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَٰهَ إِلَّا أَنْتَ.',3,D(5090)),
 dEntry('tasbih','التسبيح والتحميد','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.',100,M(2692))
];
function dailyKingdom(evening){
 const text=evening?'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.':'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.';
 return dEntry('kingdom',evening?'أمسينا وأمسى الملك لله':'أصبحنا وأصبح الملك لله',text,1,M('2723a'));
}
const ADHKAR_GROUPS={
 morning:{title:'أذكار الصباح',desc:'أذكار مختارة عند الصباح',icon:'☀',items:[qEntry('kursi','آية الكرسي',['kursi'],1,SRC_KURSI_DAILY),qEntry('three','الإخلاص والفلق والناس',THREE,3,D(5082),'اقرأ السور الثلاث في كل مرة.'),dailyKingdom(false),dEntry('by-you','اللهم بك أصبحنا','اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ.',1,D(5068)),...COMMON_DHIKR]},
 evening:{title:'أذكار المساء',desc:'أذكار مختارة عند المساء',icon:'☾',items:[qEntry('kursi','آية الكرسي',['kursi'],1,SRC_KURSI_DAILY),qEntry('three','الإخلاص والفلق والناس',THREE,3,D(5082),'اقرأ السور الثلاث في كل مرة.'),dailyKingdom(true),dEntry('by-you','اللهم بك أمسينا','اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ.',1,D(5068)),...COMMON_DHIKR,dEntry('refuge','الاستعاذة بكلمات الله التامات','أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',1,M('2709a'),'ورد قولها عند المساء في الحديث؛ العداد لتسجيل القراءة.')]},
 sleep:{title:'أذكار النوم',desc:'أذكار وآيات قبل النوم',icon:'☾',items:[
 qEntry('kursi','آية الكرسي',['kursi'],1,B(2311)),
 qEntry('three','الإخلاص والفلق والناس',THREE,3,B(5017),'اجمع كفّيك وانفث فيهما واقرأ السور الثلاث، ثم امسح ما استطعت من جسدك، وكرّر ذلك ثلاث مرات.'),
 qEntry('last2','خواتيم سورة البقرة',['last2'],1,B(5009),'وردت قراءتهما في الليل.'),
 dEntry('name','باسمك اللهم أموت وأحيا','بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.',1,B(6324)),
 dEntry('side','دعاء وضع الجنب','بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، إِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.',1,B(6320)),
 dEntry('surrender','دعاء تفويض الأمر لله','اللَّهُمَّ أَسْلَمْتُ وَجْهِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، اللَّهُمَّ آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ.',1,B(247),'يتوضأ المسلم ويضطجع على شقه الأيمن، ويجعل هذا الدعاء آخر كلامه.'),
 COMMON_DHIKR.find(x=>x.id==='fitra'),
 dEntry('punishment','دعاء الوقاية من العذاب','اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.',3,D(5045)),
 dEntry('subhan','تسبيح قبل النوم','سُبْحَانَ اللَّهِ.',33,M(2727)),
 dEntry('hamd','تحميد قبل النوم','الْحَمْدُ لِلَّهِ.',33,M(2727)),
 dEntry('takbir','تكبير قبل النوم','اللَّهُ أَكْبَرُ.',34,M(2727))
 ]},
 ruqyah:{title:'الرقية الشرعية',desc:'آيات وأدعية مأثورة للرقية والدعاء',icon:'♡',items:[
 qEntry('fatihah','سورة الفاتحة',['fatihah'],null,B(5736)),
 qEntry('kursi','آية الكرسي',['kursi'],null,null,'تلاوة من القرآن الكريم دون تعيين عدد للرقية هنا.'),
 qEntry('three','الإخلاص والمعوذتان',THREE,null,M('2192a'),'تلاوة القرآن والنفث كما ورد في السنة؛ دون تعيين عدد لهذه الجلسة.'),
 dEntry('shifa','دعاء الشفاء','أَذْهِبِ الْبَأْسَ رَبَّ النَّاسِ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا.',null,B(5675)),
 dEntry('jibril','رقية جبريل عليه السلام','بِسْمِ اللَّهِ أَرْقِيكَ، مِنْ كُلِّ شَيْءٍ يُؤْذِيكَ، مِنْ شَرِّ كُلِّ نَفْسٍ أَوْ عَيْنِ حَاسِدٍ، اللَّهُ يَشْفِيكَ، بِسْمِ اللَّهِ أَرْقِيكَ.',null,M(2186),'دعاء مأثور عند رقية الغير.'),
 dEntry('pain1','عند الشعور بألم – أولاً','بِسْمِ اللَّهِ.',3,M(2202),'وضع اليد على موضع الألم عند الدعاء، كما ورد في الحديث.'),
 dEntry('pain2','عند الشعور بألم – ثانياً','أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ.',7,M(2202),'يُقال بعد البسملة ثلاث مرات.'),
 dEntry('refuge','الاستعاذة بكلمات الله','أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',null,M('2709a'))
 ]}
};
const ADHKAR_KEYS=Object.keys(ADHKAR_GROUPS);
const ADHKAR_GOAL=item=>item.count??1;
function adhkarDay(group,day=dateKey()){
 const raw=state.dailyAdhkar?.[day]?.[group];
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 return raw;
}
function adhkarCount(group,item,day=dateKey()){return Math.min(ADHKAR_GOAL(item),Math.max(0,Math.floor(Number(adhkarDay(group,day)[item.id])||0)))}
function adhkarStats(group,day=dateKey()){
 const items=ADHKAR_GROUPS[group].items;
 let total=items.length,done=items.filter(item=>adhkarCount(group,item,day)===ADHKAR_GOAL(item)).length;
 return {total,done,pct:Math.round(done/total*100)};
}
function adhkarFontValue(){return Math.min(36,Math.max(21,Math.floor(Number(state.dailyAdhkarFont)||26)))}
function setAdhkarCount(group,id,amount){
 if(!ADHKAR_KEYS.includes(group))return false;
 const item=ADHKAR_GROUPS[group].items.find(x=>x.id===id);if(!item)return false;
 const value=Math.min(ADHKAR_GOAL(item),Math.max(0,Math.floor(Number(amount)||0)));
 const all=state.dailyAdhkar&&typeof state.dailyAdhkar==='object'&&!Array.isArray(state.dailyAdhkar)?state.dailyAdhkar:{};
 const day=dateKey(),record={...(all[day]||{})};
 record[group]={...adhkarDay(group,day),[id]:value};
 state.dailyAdhkar={...all,[day]:record};
 const keys=Object.keys(state.dailyAdhkar).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort().slice(-90);
 state.dailyAdhkar=Object.fromEntries(keys.map(k=>[k,state.dailyAdhkar[k]]));
 if((group==='morning'||group==='evening')&&adhkarStats(group).pct===100){
   const old=Array.isArray(state.checks?.[day])?state.checks[day]:[];
   state.checks={...(state.checks||{}),[day]:[...new Set([...old,group==='morning'?1:2])]};
 }
 save();return true;
}
function resetAdhkarGroup(group){
 if(!ADHKAR_KEYS.includes(group))return;
 const day=dateKey(),all=state.dailyAdhkar&&typeof state.dailyAdhkar==='object'?state.dailyAdhkar:{};
 const record={...(all[day]||{})};delete record[group];state.dailyAdhkar={...all,[day]:record};save();
}
function adhkarTabs(active){return '<nav class="adhkar-tabs" aria-label="أقسام الأذكار">'+ADHKAR_KEYS.map(key=>'<button class="adhkar-tab '+(active===key?'active':'')+'" data-page="'+key+'" '+(active===key?'aria-current="page"':'')+'><span aria-hidden="true">'+ADHKAR_GROUPS[key].icon+'</span>'+esc(ADHKAR_GROUPS[key].title)+'</button>').join('')+'</nav>'}
function adhkarHub(){
 return title('الأذكار والرقية الشرعية','أذكار مأثورة مع مراجعها ومتابعة قراءتك اليومية')+'<div class="adhkar-hub">'+ADHKAR_KEYS.map(key=>{const g=ADHKAR_GROUPS[key],s=adhkarStats(key);return '<button class="card adhkar-entry" data-page="'+key+'"><div class="adhkar-entry-top"><span class="adhkar-icon" aria-hidden="true">'+g.icon+'</span><div><h2>'+esc(g.title)+'</h2><p>'+esc(g.desc)+'</p></div></div><div class="adhkar-overview"><b>'+s.done+' / '+s.total+' '+(key==='ruqyah'?'مادة مقروءة':'أذكار مكتملة')+'</b><span>'+s.pct+'%</span></div><div class="progress"><div style="width:'+s.pct+'%"></div></div></button>'}).join('')+'</div><p class="muted">تُحفظ المتابعة في هذا الجهاز وتبدأ من جديد كل يوم. النصوص مختارة ومرفقة بمراجعها؛ اقرأ منها ما تيسّر.</p>'+button('tasbeeh','السبحة وأذكار ما بعد الصلاة','button secondary')
}
function adhkarItem(group,item){
 const n=adhkarCount(group,item),goal=ADHKAR_GOAL(item),done=n===goal,numbered=item.count!==null;
 const text=item.passages?item.passages.map(x=>'<div class="adhkar-passage"><small>'+esc(x.label)+'</small><div class="adhkar-arabic">'+esc(x.text)+'</div></div>').join(''):'<div class="adhkar-arabic">'+esc(item.text)+'</div>';
 const refs=item.refs.filter(Boolean).map(r=>'<a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.label)+'</a>').join(' • ');
 return '<article class="card adhkar-item '+(done?'adhkar-done':'')+'" id="adhkar-'+item.id+'"><div class="adhkar-item-head"><h2>'+esc(item.title)+'</h2><span class="adhkar-tag">'+(done?'✓ مكتمل':numbered?(goal===1?'مرة واحدة':goal+' مرات'):'قراءة بلا عدد محدد')+'</span></div>'+text+(item.note?'<p class="adhkar-note">'+esc(item.note)+'</p>':'')+'<p class="adhkar-refs"><b>المصدر:</b> '+refs+'</p><div class="adhkar-controls"><div class="adhkar-count" aria-live="polite">'+(numbered?'<b>'+n+' / '+goal+'</b><small>تمّت القراءة</small>':'<b>'+(done?'✓ تمت القراءة':'لم تُسجّل بعد')+'</b><small>متابعة فقط، لا عدد ملزم</small>')+'</div><div class="row"><button class="button outline" data-adhkar-action="undo" data-adhkar-group="'+group+'" data-adhkar-id="'+item.id+'" '+(n===0?'disabled':'')+' aria-label="التراجع عن تسجيل قراءة '+esc(item.title)+'">− تراجع</button><button class="button" data-adhkar-action="inc" data-adhkar-group="'+group+'" data-adhkar-id="'+item.id+'" '+(done?'disabled':'')+'>'+(done?'مكتمل ✓':numbered&&goal>1?'+١ قراءة':'تمت القراءة')+'</button>'+(numbered&&goal>3&&!done?'<button class="button secondary" data-adhkar-action="complete" data-adhkar-group="'+group+'" data-adhkar-id="'+item.id+'">أكملت العدد</button>':'')+'</div></div>'+(numbered?'<div class="progress"><div style="width:'+n/goal*100+'%"></div></div>':'')+'</article>';
}
function adhkarSummary(group){
 const s=adhkarStats(group);
 return '<div class="adhkar-summary-text"><div><small>متابعة اليوم</small><strong>'+s.done+' / '+s.total+'</strong><span> '+(group==='ruqyah'?'مواد مقروءة':'أذكار مكتملة')+'</span></div><b>'+s.pct+'%</b></div><div class="progress"><div style="width:'+s.pct+'%"></div></div>';
}
function adhkarPage(group){
 const g=ADHKAR_GROUPS[group];if(!g)return adhkarHub();
 const intro=group==='ruqyah'?'<div class="adhkar-info"><b>الرقية بالقرآن والدعاء</b><p>اقرأ ما تيسّر من القرآن والأدعية المأثورة، ولا يُشترط إكمال جميع المواد أو الالتزام بعدد لم يرد في الدليل. الرقية دعاء وعبادة، وليست بديلاً عن الرعاية الطبية؛ اطلب المشورة الطبية عند وجود أعراض أو مرض.</p><a href="https://sunnah.com/muslim:2200" target="_blank" rel="noopener noreferrer">المرجع: صحيح مسلم 2200</a></div>':'';
 return title(g.title,g.desc)+adhkarTabs(group)+intro+'<section class="card adhkar-summary"><div id="adhkarSummary" aria-live="polite">'+adhkarSummary(group)+'</div><div class="adhkar-tools"><div class="row"><button class="button secondary" data-adhkar-font="-2" aria-label="تصغير خط الذكر">أ−</button><button class="button secondary" data-adhkar-font="2" aria-label="تكبير خط الذكر">أ+</button></div><button class="text-button" data-adhkar-reset="'+group+'">إعادة بدء الورد اليوم</button></div></section><div id="adhkarItems" class="adhkar-items" style="--adhkar-font:'+adhkarFontValue()+'px">'+g.items.map(x=>adhkarItem(group,x)).join('')+'</div><p class="muted">الآيات مكتوبة بالرسم الإملائي مع روابط إلى المصحف، والأدعية مأثورة مع المراجع. الأعداد غير الواردة لا تُفرض؛ علامة القراءة لتنظيم المتابعة فقط.</p>'+button('adhkar','جميع أقسام الأذكار','button secondary');
}
function registerAdhkarListeners(){
 let lastAdhkarDay=dateKey();setInterval(()=>{const d=dateKey();if(d!==lastAdhkarDay){lastAdhkarDay=d;if(current==='adhkar'||ADHKAR_KEYS.includes(current))render()}},60000);
 document.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  if(el.dataset.adhkarAction){
   const group=el.dataset.adhkarGroup,id=el.dataset.adhkarId,item=ADHKAR_GROUPS[group]?.items.find(x=>x.id===id);if(!item)return;
   const n=adhkarCount(group,item),action=el.dataset.adhkarAction;
   if(!['inc','undo','complete'].includes(action))return;
   if(action==='complete'&&!confirm('هل أتممت قراءة الذكر بالعدد الوارد؟'))return;
   if(!setAdhkarCount(group,id,action==='complete'?ADHKAR_GOAL(item):n+(action==='undo'?-1:1)))return;
   const row=document.getElementById('adhkar-'+id),summary=$('#adhkarSummary');
   if(row){row.outerHTML=adhkarItem(group,item);const next=document.querySelector('#adhkar-'+id+' [data-adhkar-action="'+(action==='undo'?'undo':'inc')+'"]');if(next&&!next.disabled)next.focus({preventScroll:true});}
   if(summary)summary.innerHTML=adhkarSummary(group);
   if(action!=='undo'&&adhkarStats(group).pct===100)toast('تمت متابعة الورد المختار');
   return;
  }
  if(el.dataset.adhkarFont){state.dailyAdhkarFont=Math.min(36,Math.max(21,adhkarFontValue()+Number(el.dataset.adhkarFont)));save();$('#adhkarItems')?.style.setProperty('--adhkar-font',state.dailyAdhkarFont+'px');return}
  if(el.dataset.adhkarReset){if(confirm('إعادة ضبط متابعة هذا القسم لليوم فقط؟')){resetAdhkarGroup(el.dataset.adhkarReset);render()}return}
 });
}
