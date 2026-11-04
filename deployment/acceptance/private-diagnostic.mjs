import {closeSync,fchmodSync,lstatSync,openSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';

export function writePrivateDiagnostic(path,value){
 const parent=lstatSync(dirname(path));
 if(!parent.isDirectory()||parent.uid!==process.getuid()||(parent.mode&0o777)!==0o700)throw new Error('private_diagnostic_directory_required');
 const serialized=JSON.stringify(value,null,2)+'\n',file=openSync(path,'wx',0o600);
 try{fchmodSync(file,0o600);writeFileSync(file,serialized);}finally{closeSync(file);}
}
