import { mkdtemp, copyFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { createWorker, OEM, PSM } from 'tesseract.js';

export const MAX_PHOTO = 6 * 1024 * 1024;
class InvalidPhoto extends Error {}
export { InvalidPhoto };
export async function preparePhoto(file:{mimetype:string,buffer:Buffer}|undefined):Promise<Buffer>{
 if(!file||!Buffer.isBuffer(file.buffer)||!file.buffer.length||file.buffer.length>MAX_PHOTO)throw new InvalidPhoto('Выбери файл PNG, JPG или WebP до 6 МБ.');
 const types:Record<string,string>={'image/jpeg':'jpeg','image/png':'png','image/webp':'webp'};
 if(!Object.hasOwn(types,file.mimetype))throw new InvalidPhoto('Подходят только PNG, JPG и WebP.');
 try{
 const src=sharp(file.buffer,{limitInputPixels:16_000_000,animated:false,failOn:'warning'});const m=await src.metadata();
 if(m.format!==types[file.mimetype]||!m.width||!m.height||m.width>12000||m.height>12000||m.width*m.height>16_000_000||((m.pages||1)>1))throw Error('format');
 return await src.rotate().flatten({background:'#ffffff'}).resize({width:2300,height:2300,fit:'inside',withoutEnlargement:true}).png().toBuffer();
 }catch{throw new InvalidPhoto('Файл повреждён, не соответствует формату или слишком велик. Выбери одно изображение до 16 Мп.');}
}
export async function recognizeLocal(png:Buffer):Promise<{text:string,confidence:number}>{
 const path=await mkdtemp(join(tmpdir(),'ponyatno-ocr-'));
 const langs=['rus','eng'];
 let worker:Awaited<ReturnType<typeof createWorker>>|undefined;
 try{
 await Promise.all(langs.map(code=>copyFile(join(dirname(require.resolve('@tesseract.js-data/'+code+'/package.json')),'4.0.0_best_int',code+'.traineddata.gz'),join(path,code+'.traineddata.gz'))));
 const w=worker=await createWorker(langs.join('+'),OEM.LSTM_ONLY,{langPath:path,cacheMethod:'none',errorHandler:()=>{}});
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
 await w.setParameters({tessedit_pageseg_mode:PSM.AUTO});
 const result=await Promise.race([w.recognize(png),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('local-ocr-timeout')),40000);})]);
 return {text:result.data.text.trim().slice(0,2000),confidence:result.data.confidence};
 }finally{clearTimeout(timer);}
 }finally{await worker?.terminate();await Promise.all(langs.map(code=>unlink(join(path,code+'.traineddata.gz')).catch(()=>{})));await rmdir(path).catch(()=>{});}
}

