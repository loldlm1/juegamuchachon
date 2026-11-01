// Off-host preparation only. Four existing LiveView owners stay connected.
export async function primeRoomAdmissions(rooms,seats,bootstrap,joinHTTP){
  const jobs=[];
  // Alternate rooms so one roster never waits through the other's whole batch.
  for(let n=bootstrap;n<seats-1;n++){
    for(let roomIndex=0;roomIndex<rooms.length;roomIndex++)jobs.push([roomIndex*seats+n,rooms[roomIndex]]);
  }
  let next=0,failed=false,failure;
  async function worker(){
    while(!failed&&next<jobs.length){
      const [actor,room]=jobs[next++];
      try{await joinHTTP(actor,room);}catch(error){if(!failed){failed=true;failure=error;}}
    }
  }
  await Promise.all(Array.from({length:Math.min(4,jobs.length)},worker));
  // Drain already-started requests before the driver's guarded failure cleanup.
  if(failed)throw failure;
}
