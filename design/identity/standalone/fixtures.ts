// Local presentation choices only. Never read accounts, saved games or services.
export const practiceFixtures=[
  {id:'natural',label:'Práctica local',seed:undefined,failFirstStart:false},
  {id:'repeatable',label:'Tablero repetible · cascada',seed:7,failFirstStart:false},
  {id:'startup-error',label:'Fallo inicial y reintento',seed:7,failFirstStart:true},
] as const
export type PracticeFixture=typeof practiceFixtures[number]
export function readPracticeFixture(id:string):PracticeFixture {
  return practiceFixtures.find(fixture=>fixture.id===id)??practiceFixtures[0]
}
