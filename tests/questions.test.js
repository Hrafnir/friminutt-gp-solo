import test from 'node:test'
import assert from 'node:assert/strict'
import {languages,question,correct,quizLabels} from '../src/questions.js'

test('Alle seks spørsmål og all tilbakemelding finnes på fire språk',()=>{
 assert.deepEqual(languages.map(l=>l.code),['nb','en','uk','ar'])
 const kinds=['text','number','choice','number','choice','choice']
 for(const {code,label,dir} of languages){
  assert.ok(label)
  assert.equal(dir,code==='ar'?'rtl':'ltr')
  for(const key of ['answer','submit','wrong','boost','timeout','heading','seconds','of']){
   assert.ok(quizLabels(code)[key]?.trim())
  }
  for(const [i,kind] of kinds.entries()){
   const q=question(i,code)
   assert.ok(q.prompt.trim())
   assert.equal(q.kind,kind)
   if(kind==='choice')assert.equal(new Set(q.choices).size,3)
   else assert.equal(q.choices,undefined)
   assert.ok(!('answer' in q||'answers' in q))
  }
 }
 for(let i=0;i<6;i++)assert.equal(new Set(languages.map(l=>question(i,l.code).prompt)).size,4)
 assert.deepEqual(question(0,'unknown'),question(0,'nb'))
 assert.deepEqual(quizLabels('unknown'),quizLabels('nb'))
})

test('Rektors navn godtas med ulike tastaturer, store bokstaver og mellomrom',()=>{
 for(const answer of ['Linda',' linda ','LINDA','LİNDA','L i n d a','Лінда','ЛИНДА','ليندا','لِـنْدا']){
  assert.ok(correct(0,answer),answer)
 }
 for(const wrong of ['Lin','Linn','Linda2','Rektor Linda',''])assert.equal(correct(0,wrong),false)
})

test('Tall kan skrives med ulike siffer, men må være hele, korrekte svar',()=>{
 for(const answer of ['56',' ٥٦ ','۵۶','５６','०५६','\u200f٥٦']){
  assert.ok(correct(1,answer),answer)
 }
 assert.ok(correct(3,'٦٠'))
 for(const wrong of ['7×8','54','65','٥٧','56.0','0x38','56abc','5 6','',56,null,{}]){
  assert.equal(correct(1,wrong),false)
 }
})

test('Flervalg bruker samme fasit på hvert språk og tillater nye forsøk',()=>{
 assert.deepEqual(question(2,'nb').choices,['Stol','Gå','Oransje'])
 for(const [i,expected] of [[2,1],[4,0],[5,2]]){
  for(const choice of [0,1,2])assert.equal(correct(i,choice),choice===expected)
  for(const wrong of [null,false,undefined,String(expected),[expected],-1,3]){
   assert.equal(correct(i,wrong),false)
  }
  assert.ok(correct(i,expected))
 }
 for(const i of [-1,6,1.5,'1',null,undefined]){
  assert.equal(question(i,'nb'),null)
  assert.equal(correct(i,'56'),false)
 }
})
