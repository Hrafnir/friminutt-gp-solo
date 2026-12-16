export const languages=[
 {code:'nb',label:'Norsk',dir:'ltr'},
 {code:'en',label:'English',dir:'ltr'},
 {code:'uk',label:'Українська',dir:'ltr'},
 {code:'ar',label:'العربية',dir:'rtl'}
]

const labels={
 nb:{answer:'Svar',submit:'Svar',wrong:'Prøv igjen!',boost:'Riktig! Boost!',timeout:'Tiden er ute',heading:'Spørsmål',seconds:'sek',of:'av'},
 en:{answer:'Answer',submit:'Submit',wrong:'Try again!',boost:'Correct! Boost!',timeout:'Time’s up',heading:'Question',seconds:'sec',of:'of'},
 uk:{answer:'Відповідь',submit:'Відповісти',wrong:'Спробуй ще!',boost:'Правильно! Прискорення!',timeout:'Час вийшов',heading:'Запитання',seconds:'с',of:'з'},
 ar:{answer:'الإجابة',submit:'إرسال',wrong:'حاول مجددًا!',boost:'إجابة صحيحة! تسارع!',timeout:'انتهى الوقت',heading:'السؤال',seconds:'ث',of:'من'}
}

// Keep the ordering of answers identical across languages. The race controller
// can check an index without knowing which language a driver selected.
const questions=[
 {kind:'text',answers:['linda','лінда','линда','ليندا','لندا'],
  nb:['Hva er fornavnet til rektor?'],
  en:['What is our principal’s first name?'],
  uk:['Як звати директорку нашої школи?'],
  ar:['ما الاسم الأول لمديرة مدرستنا؟']},
 {kind:'number',answer:'56',
  nb:['Hva er 7 × 8?'],
  en:['What is 7 × 8?'],
  uk:['Скільки буде 7 × 8?'],
  ar:['كم يساوي \u2066٧ × ٨\u2069؟']},
 {kind:'choice',answer:1,
  nb:['Hvilket av disse ordene er et verb?','Stol','Gå','Oransje'],
  en:['Which of these is a verb?','A chair','To walk','Orange'],
  uk:['Яке з цих слів є дієсловом?','Стілець','Іти','Помаранчевий'],
  ar:['أيّ من هذه الكلمات فعل؟','كرسي','يمشي','برتقالي']},
 {kind:'number',answer:'60',
  nb:['Hvor mange sekunder er det i ett minutt?'],
  en:['How many seconds are in one minute?'],
  uk:['Скільки секунд в одній хвилині?'],
  ar:['كم ثانية في الدقيقة الواحدة؟']},
 {kind:'choice',answer:0,
  nb:['Hvilken planet kalles den røde planeten?','Mars','Jupiter','Venus'],
  en:['Which planet is called the Red Planet?','Mars','Jupiter','Venus'],
  uk:['Яку планету називають Червоною планетою?','Марс','Юпітер','Венера'],
  ar:['أيّ كوكب يُسمّى الكوكب الأحمر؟','المريخ','المشتري','الزهرة']},
 {kind:'choice',answer:2,
  nb:['Hva betyr et svart-hvitt ruteflagg i et billøp?','Brems','Bytt dekk','Løpet er over'],
  en:['What does a black and white checkered flag mean in a race?','Slow down','Change tires','The race is over'],
  uk:['Що означає чорно-білий картатий прапор у перегонах?','Зменшити швидкість','Замінити шини','Перегони закінчено'],
  ar:['ماذا تعني راية المربعات البيضاء والسوداء في السباق؟','خفّف السرعة','غيّر الإطارات','انتهى السباق']}
]

const language=code=>languages.some(lang=>lang.code===code)?code:'nb'
export const quizLabels=lang=>labels[language(lang)]

export function question(index,lang){
 const entry=Number.isInteger(index)&&questions[index]
 if(!entry)return null
 const [prompt,...choices]=entry[language(lang)]
 return choices.length?{prompt,kind:entry.kind,choices}:{prompt,kind:entry.kind}
}

// Unicode decimal digits occur in contiguous groups of ten, starting at zero.
function digitValue(digit){
 const value=digit.codePointAt(0)
 let start=value
 while(/\p{Nd}/u.test(String.fromCodePoint(start-1)))start--
 return String((value-start)%10)
}

export function correct(index,answer){
 const entry=Number.isInteger(index)&&questions[index]
 if(!entry)return false
 if(entry.kind==='choice')return answer===entry.answer
 if(typeof answer!=='string'||answer.length>64)return false
 const value=answer.replace(/\p{Cf}/gu,'').trim()
 if(entry.kind==='number'){
  if(!/^\p{Nd}+$/u.test(value))return false
  return value.replace(/\p{Nd}/gu,digitValue).replace(/^0+/,'')===entry.answer
 }
 const name=value.normalize('NFKD').toLowerCase().replace(/[\p{M}\sـ]/gu,'')
 return entry.answers.includes(name)
}
