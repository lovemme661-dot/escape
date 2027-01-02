// 把 book_zh.json 打包成 data/book.0.json，并更新 data/index.json 里的 book.t
// 用法：node tools/book.mjs [book_zh.json 的路径]
// 混淆方式与 js/main.js 的 openBook 配对：deflate-raw 之后逐字节异或线性同余序列
import fs from 'fs';import zlib from 'zlib';import {fileURLToPath} from 'url';
const at=p=>fileURLToPath(new URL(p,import.meta.url));
const src=process.argv[2]||at('../../book_zh.json');
const b=zlib.deflateRawSync(Buffer.from(JSON.stringify(JSON.parse(fs.readFileSync(src,'utf8')))),{level:9});
let k=0x51f7a3;for(let i=0;i<b.length;i++){k=(Math.imul(k,1103515245)+12345)>>>0;b[i]^=k>>>16&255}
const out=JSON.stringify({d:b.toString('base64')});
fs.writeFileSync(at('../data/book.0.json'),out);
const ix=JSON.parse(fs.readFileSync(at('../data/index.json'),'utf8'));ix.book={n:1,z:0,t:out.length};
fs.writeFileSync(at('../data/index.json'),JSON.stringify(ix));
console.log('book.0.json',out.length,'bytes');
