// Local presentation choices only. Never read accounts, saved games or services.
export const practiceFixtures=[
  {id:'natural',label:'Práctica local',seed:undefined,failFirstStart:false,help:'Tablero aleatorio local. Elige dos piezas vecinas para formar una combinación.'},
  {id:'repeatable',label:'Tablero repetible · cascada',seed:7,failFirstStart:false,help:'Intercambia la segunda pieza de la primera fila con la de abajo: 24 puntos y cascada ×3.'},
  {id:'startup-error',label:'Fallo inicial y reintento',seed:7,failFirstStart:true,help:'El primer inicio falla a propósito. Reintenta para abrir el tablero repetible.'},
  {id:'specials',label:'Poderes encadenados · explosión y limpiafila',seed:7,failFirstStart:false,help:'Toca la explosión en la fila 5, columna 4. Activa la fila vecina: 51 puntos y cascada ×2.'},
  {id:'ending',label:'Final próximo · último segundo',seed:7,failFirstStart:false,help:'Empieza en la etapa 3 con un segundo para observar el final y volver a practicar.'},
] as const
export type PracticeFixture=typeof practiceFixtures[number]
export function readPracticeFixture(id:string):PracticeFixture {
  return practiceFixtures.find(fixture=>fixture.id===id)??practiceFixtures[0]
}
