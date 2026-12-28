import {unpackHere} from './unpack.js';
let last=0;onmessage=async e=>{const{id,name,m,base}=e.data;try{const buf=await unpackHere(name,m,base,(a,b)=>{const t=performance.now();if(t-last>60||a==b){last=t;postMessage({id,p:[a,b]})}});postMessage({id,buf},[buf])}catch(x){postMessage({id,err:String(x.message||x)})}};
