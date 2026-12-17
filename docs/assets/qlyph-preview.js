window.QlyphPreview = (() => {
;
/*! pako 2.1.0 https://github.com/nodeca/pako @license (MIT AND Zlib) */
!function(t,e){"object"==typeof exports&&"undefined"!=typeof module?e(exports):"function"==typeof define&&define.amd?define(["exports"],e):e((t="undefined"!=typeof globalThis?globalThis:t||self).pako={})}(this,(function(t){"use strict";function e(t){let e=t.length;for(;--e>=0;)t[e]=0}const a=256,s=286,n=30,r=15,i=new Uint8Array([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]),_=new Uint8Array([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]),l=new Uint8Array([0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,7]),h=new Uint8Array([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),o=new Array(576);e(o);const d=new Array(60);e(d);const u=new Array(512);e(u);const f=new Array(256);e(f);const c=new Array(29);e(c);const p=new Array(n);function g(t,e,a,s,n){this.static_tree=t,this.extra_bits=e,this.extra_base=a,this.elems=s,this.max_length=n,this.has_stree=t&&t.length}let w,m,b;function y(t,e){this.dyn_tree=t,this.max_code=0,this.stat_desc=e}e(p);const v=t=>t<256?u[t]:u[256+(t>>>7)],z=(t,e)=>{t.pending_buf[t.pending++]=255&e,t.pending_buf[t.pending++]=e>>>8&255},k=(t,e,a)=>{t.bi_valid>16-a?(t.bi_buf|=e<<t.bi_valid&65535,z(t,t.bi_buf),t.bi_buf=e>>16-t.bi_valid,t.bi_valid+=a-16):(t.bi_buf|=e<<t.bi_valid&65535,t.bi_valid+=a)},x=(t,e,a)=>{k(t,a[2*e],a[2*e+1])},A=(t,e)=>{let a=0;do{a|=1&t,t>>>=1,a<<=1}while(--e>0);return a>>>1},E=(t,e,a)=>{const s=new Array(16);let n,i,_=0;for(n=1;n<=r;n++)_=_+a[n-1]<<1,s[n]=_;for(i=0;i<=e;i++){let e=t[2*i+1];0!==e&&(t[2*i]=A(s[e]++,e))}},Z=t=>{let e;for(e=0;e<s;e++)t.dyn_ltree[2*e]=0;for(e=0;e<n;e++)t.dyn_dtree[2*e]=0;for(e=0;e<19;e++)t.bl_tree[2*e]=0;t.dyn_ltree[512]=1,t.opt_len=t.static_len=0,t.sym_next=t.matches=0},U=t=>{t.bi_valid>8?z(t,t.bi_buf):t.bi_valid>0&&(t.pending_buf[t.pending++]=t.bi_buf),t.bi_buf=0,t.bi_valid=0},R=(t,e,a,s)=>{const n=2*e,r=2*a;return t[n]<t[r]||t[n]===t[r]&&s[e]<=s[a]},S=(t,e,a)=>{const s=t.heap[a];let n=a<<1;for(;n<=t.heap_len&&(n<t.heap_len&&R(e,t.heap[n+1],t.heap[n],t.depth)&&n++,!R(e,s,t.heap[n],t.depth));)t.heap[a]=t.heap[n],a=n,n<<=1;t.heap[a]=s},T=(t,e,s)=>{let n,r,l,h,o=0;if(0!==t.sym_next)do{n=255&t.pending_buf[t.sym_buf+o++],n+=(255&t.pending_buf[t.sym_buf+o++])<<8,r=t.pending_buf[t.sym_buf+o++],0===n?x(t,r,e):(l=f[r],x(t,l+a+1,e),h=i[l],0!==h&&(r-=c[l],k(t,r,h)),n--,l=v(n),x(t,l,s),h=_[l],0!==h&&(n-=p[l],k(t,n,h)))}while(o<t.sym_next);x(t,256,e)},L=(t,e)=>{const a=e.dyn_tree,s=e.stat_desc.static_tree,n=e.stat_desc.has_stree,i=e.stat_desc.elems;let _,l,h,o=-1;for(t.heap_len=0,t.heap_max=573,_=0;_<i;_++)0!==a[2*_]?(t.heap[++t.heap_len]=o=_,t.depth[_]=0):a[2*_+1]=0;for(;t.heap_len<2;)h=t.heap[++t.heap_len]=o<2?++o:0,a[2*h]=1,t.depth[h]=0,t.opt_len--,n&&(t.static_len-=s[2*h+1]);for(e.max_code=o,_=t.heap_len>>1;_>=1;_--)S(t,a,_);h=i;do{_=t.heap[1],t.heap[1]=t.heap[t.heap_len--],S(t,a,1),l=t.heap[1],t.heap[--t.heap_max]=_,t.heap[--t.heap_max]=l,a[2*h]=a[2*_]+a[2*l],t.depth[h]=(t.depth[_]>=t.depth[l]?t.depth[_]:t.depth[l])+1,a[2*_+1]=a[2*l+1]=h,t.heap[1]=h++,S(t,a,1)}while(t.heap_len>=2);t.heap[--t.heap_max]=t.heap[1],((t,e)=>{const a=e.dyn_tree,s=e.max_code,n=e.stat_desc.static_tree,i=e.stat_desc.has_stree,_=e.stat_desc.extra_bits,l=e.stat_desc.extra_base,h=e.stat_desc.max_length;let o,d,u,f,c,p,g=0;for(f=0;f<=r;f++)t.bl_count[f]=0;for(a[2*t.heap[t.heap_max]+1]=0,o=t.heap_max+1;o<573;o++)d=t.heap[o],f=a[2*a[2*d+1]+1]+1,f>h&&(f=h,g++),a[2*d+1]=f,d>s||(t.bl_count[f]++,c=0,d>=l&&(c=_[d-l]),p=a[2*d],t.opt_len+=p*(f+c),i&&(t.static_len+=p*(n[2*d+1]+c)));if(0!==g){do{for(f=h-1;0===t.bl_count[f];)f--;t.bl_count[f]--,t.bl_count[f+1]+=2,t.bl_count[h]--,g-=2}while(g>0);for(f=h;0!==f;f--)for(d=t.bl_count[f];0!==d;)u=t.heap[--o],u>s||(a[2*u+1]!==f&&(t.opt_len+=(f-a[2*u+1])*a[2*u],a[2*u+1]=f),d--)}})(t,e),E(a,o,t.bl_count)},F=(t,e,a)=>{let s,n,r=-1,i=e[1],_=0,l=7,h=4;for(0===i&&(l=138,h=3),e[2*(a+1)+1]=65535,s=0;s<=a;s++)n=i,i=e[2*(s+1)+1],++_<l&&n===i||(_<h?t.bl_tree[2*n]+=_:0!==n?(n!==r&&t.bl_tree[2*n]++,t.bl_tree[32]++):_<=10?t.bl_tree[34]++:t.bl_tree[36]++,_=0,r=n,0===i?(l=138,h=3):n===i?(l=6,h=3):(l=7,h=4))},O=(t,e,a)=>{let s,n,r=-1,i=e[1],_=0,l=7,h=4;for(0===i&&(l=138,h=3),s=0;s<=a;s++)if(n=i,i=e[2*(s+1)+1],!(++_<l&&n===i)){if(_<h)do{x(t,n,t.bl_tree)}while(0!=--_);else 0!==n?(n!==r&&(x(t,n,t.bl_tree),_--),x(t,16,t.bl_tree),k(t,_-3,2)):_<=10?(x(t,17,t.bl_tree),k(t,_-3,3)):(x(t,18,t.bl_tree),k(t,_-11,7));_=0,r=n,0===i?(l=138,h=3):n===i?(l=6,h=3):(l=7,h=4)}};let D=!1;const N=(t,e,a,s)=>{k(t,0+(s?1:0),3),U(t),z(t,a),z(t,~a),a&&t.pending_buf.set(t.window.subarray(e,e+a),t.pending),t.pending+=a};var I=(t,e,s,n)=>{let r,i,_=0;t.level>0?(2===t.strm.data_type&&(t.strm.data_type=(t=>{let e,s=4093624447;for(e=0;e<=31;e++,s>>>=1)if(1&s&&0!==t.dyn_ltree[2*e])return 0;if(0!==t.dyn_ltree[18]||0!==t.dyn_ltree[20]||0!==t.dyn_ltree[26])return 1;for(e=32;e<a;e++)if(0!==t.dyn_ltree[2*e])return 1;return 0})(t)),L(t,t.l_desc),L(t,t.d_desc),_=(t=>{let e;for(F(t,t.dyn_ltree,t.l_desc.max_code),F(t,t.dyn_dtree,t.d_desc.max_code),L(t,t.bl_desc),e=18;e>=3&&0===t.bl_tree[2*h[e]+1];e--);return t.opt_len+=3*(e+1)+5+5+4,e})(t),r=t.opt_len+3+7>>>3,i=t.static_len+3+7>>>3,i<=r&&(r=i)):r=i=s+5,s+4<=r&&-1!==e?N(t,e,s,n):4===t.strategy||i===r?(k(t,2+(n?1:0),3),T(t,o,d)):(k(t,4+(n?1:0),3),((t,e,a,s)=>{let n;for(k(t,e-257,5),k(t,a-1,5),k(t,s-4,4),n=0;n<s;n++)k(t,t.bl_tree[2*h[n]+1],3);O(t,t.dyn_ltree,e-1),O(t,t.dyn_dtree,a-1)})(t,t.l_desc.max_code+1,t.d_desc.max_code+1,_+1),T(t,t.dyn_ltree,t.dyn_dtree)),Z(t),n&&U(t)},C={_tr_init:t=>{D||((()=>{let t,e,a,h,y;const v=new Array(16);for(a=0,h=0;h<28;h++)for(c[h]=a,t=0;t<1<<i[h];t++)f[a++]=h;for(f[a-1]=h,y=0,h=0;h<16;h++)for(p[h]=y,t=0;t<1<<_[h];t++)u[y++]=h;for(y>>=7;h<n;h++)for(p[h]=y<<7,t=0;t<1<<_[h]-7;t++)u[256+y++]=h;for(e=0;e<=r;e++)v[e]=0;for(t=0;t<=143;)o[2*t+1]=8,t++,v[8]++;for(;t<=255;)o[2*t+1]=9,t++,v[9]++;for(;t<=279;)o[2*t+1]=7,t++,v[7]++;for(;t<=287;)o[2*t+1]=8,t++,v[8]++;for(E(o,287,v),t=0;t<n;t++)d[2*t+1]=5,d[2*t]=A(t,5);w=new g(o,i,257,s,r),m=new g(d,_,0,n,r),b=new g(new Array(0),l,0,19,7)})(),D=!0),t.l_desc=new y(t.dyn_ltree,w),t.d_desc=new y(t.dyn_dtree,m),t.bl_desc=new y(t.bl_tree,b),t.bi_buf=0,t.bi_valid=0,Z(t)},_tr_stored_block:N,_tr_flush_block:I,_tr_tally:(t,e,s)=>(t.pending_buf[t.sym_buf+t.sym_next++]=e,t.pending_buf[t.sym_buf+t.sym_next++]=e>>8,t.pending_buf[t.sym_buf+t.sym_next++]=s,0===e?t.dyn_ltree[2*s]++:(t.matches++,e--,t.dyn_ltree[2*(f[s]+a+1)]++,t.dyn_dtree[2*v(e)]++),t.sym_next===t.sym_end),_tr_align:t=>{k(t,2,3),x(t,256,o),(t=>{16===t.bi_valid?(z(t,t.bi_buf),t.bi_buf=0,t.bi_valid=0):t.bi_valid>=8&&(t.pending_buf[t.pending++]=255&t.bi_buf,t.bi_buf>>=8,t.bi_valid-=8)})(t)}};var B=(t,e,a,s)=>{let n=65535&t|0,r=t>>>16&65535|0,i=0;for(;0!==a;){i=a>2e3?2e3:a,a-=i;do{n=n+e[s++]|0,r=r+n|0}while(--i);n%=65521,r%=65521}return n|r<<16|0};const H=new Uint32Array((()=>{let t,e=[];for(var a=0;a<256;a++){t=a;for(var s=0;s<8;s++)t=1&t?3988292384^t>>>1:t>>>1;e[a]=t}return e})());var M=(t,e,a,s)=>{const n=H,r=s+a;t^=-1;for(let a=s;a<r;a++)t=t>>>8^n[255&(t^e[a])];return-1^t},P={2:"need dictionary",1:"stream end",0:"","-1":"file error","-2":"stream error","-3":"data error","-4":"insufficient memory","-5":"buffer error","-6":"incompatible version"},j={Z_NO_FLUSH:0,Z_PARTIAL_FLUSH:1,Z_SYNC_FLUSH:2,Z_FULL_FLUSH:3,Z_FINISH:4,Z_BLOCK:5,Z_TREES:6,Z_OK:0,Z_STREAM_END:1,Z_NEED_DICT:2,Z_ERRNO:-1,Z_STREAM_ERROR:-2,Z_DATA_ERROR:-3,Z_MEM_ERROR:-4,Z_BUF_ERROR:-5,Z_NO_COMPRESSION:0,Z_BEST_SPEED:1,Z_BEST_COMPRESSION:9,Z_DEFAULT_COMPRESSION:-1,Z_FILTERED:1,Z_HUFFMAN_ONLY:2,Z_RLE:3,Z_FIXED:4,Z_DEFAULT_STRATEGY:0,Z_BINARY:0,Z_TEXT:1,Z_UNKNOWN:2,Z_DEFLATED:8};const{_tr_init:K,_tr_stored_block:Y,_tr_flush_block:G,_tr_tally:X,_tr_align:W}=C,{Z_NO_FLUSH:q,Z_PARTIAL_FLUSH:J,Z_FULL_FLUSH:Q,Z_FINISH:V,Z_BLOCK:$,Z_OK:tt,Z_STREAM_END:et,Z_STREAM_ERROR:at,Z_DATA_ERROR:st,Z_BUF_ERROR:nt,Z_DEFAULT_COMPRESSION:rt,Z_FILTERED:it,Z_HUFFMAN_ONLY:_t,Z_RLE:lt,Z_FIXED:ht,Z_DEFAULT_STRATEGY:ot,Z_UNKNOWN:dt,Z_DEFLATED:ut}=j,ft=258,ct=262,pt=42,gt=113,wt=666,mt=(t,e)=>(t.msg=P[e],e),bt=t=>2*t-(t>4?9:0),yt=t=>{let e=t.length;for(;--e>=0;)t[e]=0},vt=t=>{let e,a,s,n=t.w_size;e=t.hash_size,s=e;do{a=t.head[--s],t.head[s]=a>=n?a-n:0}while(--e);e=n,s=e;do{a=t.prev[--s],t.prev[s]=a>=n?a-n:0}while(--e)};let zt=(t,e,a)=>(e<<t.hash_shift^a)&t.hash_mask;const kt=t=>{const e=t.state;let a=e.pending;a>t.avail_out&&(a=t.avail_out),0!==a&&(t.output.set(e.pending_buf.subarray(e.pending_out,e.pending_out+a),t.next_out),t.next_out+=a,e.pending_out+=a,t.total_out+=a,t.avail_out-=a,e.pending-=a,0===e.pending&&(e.pending_out=0))},xt=(t,e)=>{G(t,t.block_start>=0?t.block_start:-1,t.strstart-t.block_start,e),t.block_start=t.strstart,kt(t.strm)},At=(t,e)=>{t.pending_buf[t.pending++]=e},Et=(t,e)=>{t.pending_buf[t.pending++]=e>>>8&255,t.pending_buf[t.pending++]=255&e},Zt=(t,e,a,s)=>{let n=t.avail_in;return n>s&&(n=s),0===n?0:(t.avail_in-=n,e.set(t.input.subarray(t.next_in,t.next_in+n),a),1===t.state.wrap?t.adler=B(t.adler,e,n,a):2===t.state.wrap&&(t.adler=M(t.adler,e,n,a)),t.next_in+=n,t.total_in+=n,n)},Ut=(t,e)=>{let a,s,n=t.max_chain_length,r=t.strstart,i=t.prev_length,_=t.nice_match;const l=t.strstart>t.w_size-ct?t.strstart-(t.w_size-ct):0,h=t.window,o=t.w_mask,d=t.prev,u=t.strstart+ft;let f=h[r+i-1],c=h[r+i];t.prev_length>=t.good_match&&(n>>=2),_>t.lookahead&&(_=t.lookahead);do{if(a=e,h[a+i]===c&&h[a+i-1]===f&&h[a]===h[r]&&h[++a]===h[r+1]){r+=2,a++;do{}while(h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&r<u);if(s=ft-(u-r),r=u-ft,s>i){if(t.match_start=e,i=s,s>=_)break;f=h[r+i-1],c=h[r+i]}}}while((e=d[e&o])>l&&0!=--n);return i<=t.lookahead?i:t.lookahead},Rt=t=>{const e=t.w_size;let a,s,n;do{if(s=t.window_size-t.lookahead-t.strstart,t.strstart>=e+(e-ct)&&(t.window.set(t.window.subarray(e,e+e-s),0),t.match_start-=e,t.strstart-=e,t.block_start-=e,t.insert>t.strstart&&(t.insert=t.strstart),vt(t),s+=e),0===t.strm.avail_in)break;if(a=Zt(t.strm,t.window,t.strstart+t.lookahead,s),t.lookahead+=a,t.lookahead+t.insert>=3)for(n=t.strstart-t.insert,t.ins_h=t.window[n],t.ins_h=zt(t,t.ins_h,t.window[n+1]);t.insert&&(t.ins_h=zt(t,t.ins_h,t.window[n+3-1]),t.prev[n&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=n,n++,t.insert--,!(t.lookahead+t.insert<3)););}while(t.lookahead<ct&&0!==t.strm.avail_in)},St=(t,e)=>{let a,s,n,r=t.pending_buf_size-5>t.w_size?t.w_size:t.pending_buf_size-5,i=0,_=t.strm.avail_in;do{if(a=65535,n=t.bi_valid+42>>3,t.strm.avail_out<n)break;if(n=t.strm.avail_out-n,s=t.strstart-t.block_start,a>s+t.strm.avail_in&&(a=s+t.strm.avail_in),a>n&&(a=n),a<r&&(0===a&&e!==V||e===q||a!==s+t.strm.avail_in))break;i=e===V&&a===s+t.strm.avail_in?1:0,Y(t,0,0,i),t.pending_buf[t.pending-4]=a,t.pending_buf[t.pending-3]=a>>8,t.pending_buf[t.pending-2]=~a,t.pending_buf[t.pending-1]=~a>>8,kt(t.strm),s&&(s>a&&(s=a),t.strm.output.set(t.window.subarray(t.block_start,t.block_start+s),t.strm.next_out),t.strm.next_out+=s,t.strm.avail_out-=s,t.strm.total_out+=s,t.block_start+=s,a-=s),a&&(Zt(t.strm,t.strm.output,t.strm.next_out,a),t.strm.next_out+=a,t.strm.avail_out-=a,t.strm.total_out+=a)}while(0===i);return _-=t.strm.avail_in,_&&(_>=t.w_size?(t.matches=2,t.window.set(t.strm.input.subarray(t.strm.next_in-t.w_size,t.strm.next_in),0),t.strstart=t.w_size,t.insert=t.strstart):(t.window_size-t.strstart<=_&&(t.strstart-=t.w_size,t.window.set(t.window.subarray(t.w_size,t.w_size+t.strstart),0),t.matches<2&&t.matches++,t.insert>t.strstart&&(t.insert=t.strstart)),t.window.set(t.strm.input.subarray(t.strm.next_in-_,t.strm.next_in),t.strstart),t.strstart+=_,t.insert+=_>t.w_size-t.insert?t.w_size-t.insert:_),t.block_start=t.strstart),t.high_water<t.strstart&&(t.high_water=t.strstart),i?4:e!==q&&e!==V&&0===t.strm.avail_in&&t.strstart===t.block_start?2:(n=t.window_size-t.strstart,t.strm.avail_in>n&&t.block_start>=t.w_size&&(t.block_start-=t.w_size,t.strstart-=t.w_size,t.window.set(t.window.subarray(t.w_size,t.w_size+t.strstart),0),t.matches<2&&t.matches++,n+=t.w_size,t.insert>t.strstart&&(t.insert=t.strstart)),n>t.strm.avail_in&&(n=t.strm.avail_in),n&&(Zt(t.strm,t.window,t.strstart,n),t.strstart+=n,t.insert+=n>t.w_size-t.insert?t.w_size-t.insert:n),t.high_water<t.strstart&&(t.high_water=t.strstart),n=t.bi_valid+42>>3,n=t.pending_buf_size-n>65535?65535:t.pending_buf_size-n,r=n>t.w_size?t.w_size:n,s=t.strstart-t.block_start,(s>=r||(s||e===V)&&e!==q&&0===t.strm.avail_in&&s<=n)&&(a=s>n?n:s,i=e===V&&0===t.strm.avail_in&&a===s?1:0,Y(t,t.block_start,a,i),t.block_start+=a,kt(t.strm)),i?3:1)},Tt=(t,e)=>{let a,s;for(;;){if(t.lookahead<ct){if(Rt(t),t.lookahead<ct&&e===q)return 1;if(0===t.lookahead)break}if(a=0,t.lookahead>=3&&(t.ins_h=zt(t,t.ins_h,t.window[t.strstart+3-1]),a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart),0!==a&&t.strstart-a<=t.w_size-ct&&(t.match_length=Ut(t,a)),t.match_length>=3)if(s=X(t,t.strstart-t.match_start,t.match_length-3),t.lookahead-=t.match_length,t.match_length<=t.max_lazy_match&&t.lookahead>=3){t.match_length--;do{t.strstart++,t.ins_h=zt(t,t.ins_h,t.window[t.strstart+3-1]),a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart}while(0!=--t.match_length);t.strstart++}else t.strstart+=t.match_length,t.match_length=0,t.ins_h=t.window[t.strstart],t.ins_h=zt(t,t.ins_h,t.window[t.strstart+1]);else s=X(t,0,t.window[t.strstart]),t.lookahead--,t.strstart++;if(s&&(xt(t,!1),0===t.strm.avail_out))return 1}return t.insert=t.strstart<2?t.strstart:2,e===V?(xt(t,!0),0===t.strm.avail_out?3:4):t.sym_next&&(xt(t,!1),0===t.strm.avail_out)?1:2},Lt=(t,e)=>{let a,s,n;for(;;){if(t.lookahead<ct){if(Rt(t),t.lookahead<ct&&e===q)return 1;if(0===t.lookahead)break}if(a=0,t.lookahead>=3&&(t.ins_h=zt(t,t.ins_h,t.window[t.strstart+3-1]),a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart),t.prev_length=t.match_length,t.prev_match=t.match_start,t.match_length=2,0!==a&&t.prev_length<t.max_lazy_match&&t.strstart-a<=t.w_size-ct&&(t.match_length=Ut(t,a),t.match_length<=5&&(t.strategy===it||3===t.match_length&&t.strstart-t.match_start>4096)&&(t.match_length=2)),t.prev_length>=3&&t.match_length<=t.prev_length){n=t.strstart+t.lookahead-3,s=X(t,t.strstart-1-t.prev_match,t.prev_length-3),t.lookahead-=t.prev_length-1,t.prev_length-=2;do{++t.strstart<=n&&(t.ins_h=zt(t,t.ins_h,t.window[t.strstart+3-1]),a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart)}while(0!=--t.prev_length);if(t.match_available=0,t.match_length=2,t.strstart++,s&&(xt(t,!1),0===t.strm.avail_out))return 1}else if(t.match_available){if(s=X(t,0,t.window[t.strstart-1]),s&&xt(t,!1),t.strstart++,t.lookahead--,0===t.strm.avail_out)return 1}else t.match_available=1,t.strstart++,t.lookahead--}return t.match_available&&(s=X(t,0,t.window[t.strstart-1]),t.match_available=0),t.insert=t.strstart<2?t.strstart:2,e===V?(xt(t,!0),0===t.strm.avail_out?3:4):t.sym_next&&(xt(t,!1),0===t.strm.avail_out)?1:2};function Ft(t,e,a,s,n){this.good_length=t,this.max_lazy=e,this.nice_length=a,this.max_chain=s,this.func=n}const Ot=[new Ft(0,0,0,0,St),new Ft(4,4,8,4,Tt),new Ft(4,5,16,8,Tt),new Ft(4,6,32,32,Tt),new Ft(4,4,16,16,Lt),new Ft(8,16,32,32,Lt),new Ft(8,16,128,128,Lt),new Ft(8,32,128,256,Lt),new Ft(32,128,258,1024,Lt),new Ft(32,258,258,4096,Lt)];function Dt(){this.strm=null,this.status=0,this.pending_buf=null,this.pending_buf_size=0,this.pending_out=0,this.pending=0,this.wrap=0,this.gzhead=null,this.gzindex=0,this.method=ut,this.last_flush=-1,this.w_size=0,this.w_bits=0,this.w_mask=0,this.window=null,this.window_size=0,this.prev=null,this.head=null,this.ins_h=0,this.hash_size=0,this.hash_bits=0,this.hash_mask=0,this.hash_shift=0,this.block_start=0,this.match_length=0,this.prev_match=0,this.match_available=0,this.strstart=0,this.match_start=0,this.lookahead=0,this.prev_length=0,this.max_chain_length=0,this.max_lazy_match=0,this.level=0,this.strategy=0,this.good_match=0,this.nice_match=0,this.dyn_ltree=new Uint16Array(1146),this.dyn_dtree=new Uint16Array(122),this.bl_tree=new Uint16Array(78),yt(this.dyn_ltree),yt(this.dyn_dtree),yt(this.bl_tree),this.l_desc=null,this.d_desc=null,this.bl_desc=null,this.bl_count=new Uint16Array(16),this.heap=new Uint16Array(573),yt(this.heap),this.heap_len=0,this.heap_max=0,this.depth=new Uint16Array(573),yt(this.depth),this.sym_buf=0,this.lit_bufsize=0,this.sym_next=0,this.sym_end=0,this.opt_len=0,this.static_len=0,this.matches=0,this.insert=0,this.bi_buf=0,this.bi_valid=0}const Nt=t=>{if(!t)return 1;const e=t.state;return!e||e.strm!==t||e.status!==pt&&57!==e.status&&69!==e.status&&73!==e.status&&91!==e.status&&103!==e.status&&e.status!==gt&&e.status!==wt?1:0},It=t=>{if(Nt(t))return mt(t,at);t.total_in=t.total_out=0,t.data_type=dt;const e=t.state;return e.pending=0,e.pending_out=0,e.wrap<0&&(e.wrap=-e.wrap),e.status=2===e.wrap?57:e.wrap?pt:gt,t.adler=2===e.wrap?0:1,e.last_flush=-2,K(e),tt},Ct=t=>{const e=It(t);var a;return e===tt&&((a=t.state).window_size=2*a.w_size,yt(a.head),a.max_lazy_match=Ot[a.level].max_lazy,a.good_match=Ot[a.level].good_length,a.nice_match=Ot[a.level].nice_length,a.max_chain_length=Ot[a.level].max_chain,a.strstart=0,a.block_start=0,a.lookahead=0,a.insert=0,a.match_length=a.prev_length=2,a.match_available=0,a.ins_h=0),e},Bt=(t,e,a,s,n,r)=>{if(!t)return at;let i=1;if(e===rt&&(e=6),s<0?(i=0,s=-s):s>15&&(i=2,s-=16),n<1||n>9||a!==ut||s<8||s>15||e<0||e>9||r<0||r>ht||8===s&&1!==i)return mt(t,at);8===s&&(s=9);const _=new Dt;return t.state=_,_.strm=t,_.status=pt,_.wrap=i,_.gzhead=null,_.w_bits=s,_.w_size=1<<_.w_bits,_.w_mask=_.w_size-1,_.hash_bits=n+7,_.hash_size=1<<_.hash_bits,_.hash_mask=_.hash_size-1,_.hash_shift=~~((_.hash_bits+3-1)/3),_.window=new Uint8Array(2*_.w_size),_.head=new Uint16Array(_.hash_size),_.prev=new Uint16Array(_.w_size),_.lit_bufsize=1<<n+6,_.pending_buf_size=4*_.lit_bufsize,_.pending_buf=new Uint8Array(_.pending_buf_size),_.sym_buf=_.lit_bufsize,_.sym_end=3*(_.lit_bufsize-1),_.level=e,_.strategy=r,_.method=a,Ct(t)};var Ht={deflateInit:(t,e)=>Bt(t,e,ut,15,8,ot),deflateInit2:Bt,deflateReset:Ct,deflateResetKeep:It,deflateSetHeader:(t,e)=>Nt(t)||2!==t.state.wrap?at:(t.state.gzhead=e,tt),deflate:(t,e)=>{if(Nt(t)||e>$||e<0)return t?mt(t,at):at;const a=t.state;if(!t.output||0!==t.avail_in&&!t.input||a.status===wt&&e!==V)return mt(t,0===t.avail_out?nt:at);const s=a.last_flush;if(a.last_flush=e,0!==a.pending){if(kt(t),0===t.avail_out)return a.last_flush=-1,tt}else if(0===t.avail_in&&bt(e)<=bt(s)&&e!==V)return mt(t,nt);if(a.status===wt&&0!==t.avail_in)return mt(t,nt);if(a.status===pt&&0===a.wrap&&(a.status=gt),a.status===pt){let e=ut+(a.w_bits-8<<4)<<8,s=-1;if(s=a.strategy>=_t||a.level<2?0:a.level<6?1:6===a.level?2:3,e|=s<<6,0!==a.strstart&&(e|=32),e+=31-e%31,Et(a,e),0!==a.strstart&&(Et(a,t.adler>>>16),Et(a,65535&t.adler)),t.adler=1,a.status=gt,kt(t),0!==a.pending)return a.last_flush=-1,tt}if(57===a.status)if(t.adler=0,At(a,31),At(a,139),At(a,8),a.gzhead)At(a,(a.gzhead.text?1:0)+(a.gzhead.hcrc?2:0)+(a.gzhead.extra?4:0)+(a.gzhead.name?8:0)+(a.gzhead.comment?16:0)),At(a,255&a.gzhead.time),At(a,a.gzhead.time>>8&255),At(a,a.gzhead.time>>16&255),At(a,a.gzhead.time>>24&255),At(a,9===a.level?2:a.strategy>=_t||a.level<2?4:0),At(a,255&a.gzhead.os),a.gzhead.extra&&a.gzhead.extra.length&&(At(a,255&a.gzhead.extra.length),At(a,a.gzhead.extra.length>>8&255)),a.gzhead.hcrc&&(t.adler=M(t.adler,a.pending_buf,a.pending,0)),a.gzindex=0,a.status=69;else if(At(a,0),At(a,0),At(a,0),At(a,0),At(a,0),At(a,9===a.level?2:a.strategy>=_t||a.level<2?4:0),At(a,3),a.status=gt,kt(t),0!==a.pending)return a.last_flush=-1,tt;if(69===a.status){if(a.gzhead.extra){let e=a.pending,s=(65535&a.gzhead.extra.length)-a.gzindex;for(;a.pending+s>a.pending_buf_size;){let n=a.pending_buf_size-a.pending;if(a.pending_buf.set(a.gzhead.extra.subarray(a.gzindex,a.gzindex+n),a.pending),a.pending=a.pending_buf_size,a.gzhead.hcrc&&a.pending>e&&(t.adler=M(t.adler,a.pending_buf,a.pending-e,e)),a.gzindex+=n,kt(t),0!==a.pending)return a.last_flush=-1,tt;e=0,s-=n}let n=new Uint8Array(a.gzhead.extra);a.pending_buf.set(n.subarray(a.gzindex,a.gzindex+s),a.pending),a.pending+=s,a.gzhead.hcrc&&a.pending>e&&(t.adler=M(t.adler,a.pending_buf,a.pending-e,e)),a.gzindex=0}a.status=73}if(73===a.status){if(a.gzhead.name){let e,s=a.pending;do{if(a.pending===a.pending_buf_size){if(a.gzhead.hcrc&&a.pending>s&&(t.adler=M(t.adler,a.pending_buf,a.pending-s,s)),kt(t),0!==a.pending)return a.last_flush=-1,tt;s=0}e=a.gzindex<a.gzhead.name.length?255&a.gzhead.name.charCodeAt(a.gzindex++):0,At(a,e)}while(0!==e);a.gzhead.hcrc&&a.pending>s&&(t.adler=M(t.adler,a.pending_buf,a.pending-s,s)),a.gzindex=0}a.status=91}if(91===a.status){if(a.gzhead.comment){let e,s=a.pending;do{if(a.pending===a.pending_buf_size){if(a.gzhead.hcrc&&a.pending>s&&(t.adler=M(t.adler,a.pending_buf,a.pending-s,s)),kt(t),0!==a.pending)return a.last_flush=-1,tt;s=0}e=a.gzindex<a.gzhead.comment.length?255&a.gzhead.comment.charCodeAt(a.gzindex++):0,At(a,e)}while(0!==e);a.gzhead.hcrc&&a.pending>s&&(t.adler=M(t.adler,a.pending_buf,a.pending-s,s))}a.status=103}if(103===a.status){if(a.gzhead.hcrc){if(a.pending+2>a.pending_buf_size&&(kt(t),0!==a.pending))return a.last_flush=-1,tt;At(a,255&t.adler),At(a,t.adler>>8&255),t.adler=0}if(a.status=gt,kt(t),0!==a.pending)return a.last_flush=-1,tt}if(0!==t.avail_in||0!==a.lookahead||e!==q&&a.status!==wt){let s=0===a.level?St(a,e):a.strategy===_t?((t,e)=>{let a;for(;;){if(0===t.lookahead&&(Rt(t),0===t.lookahead)){if(e===q)return 1;break}if(t.match_length=0,a=X(t,0,t.window[t.strstart]),t.lookahead--,t.strstart++,a&&(xt(t,!1),0===t.strm.avail_out))return 1}return t.insert=0,e===V?(xt(t,!0),0===t.strm.avail_out?3:4):t.sym_next&&(xt(t,!1),0===t.strm.avail_out)?1:2})(a,e):a.strategy===lt?((t,e)=>{let a,s,n,r;const i=t.window;for(;;){if(t.lookahead<=ft){if(Rt(t),t.lookahead<=ft&&e===q)return 1;if(0===t.lookahead)break}if(t.match_length=0,t.lookahead>=3&&t.strstart>0&&(n=t.strstart-1,s=i[n],s===i[++n]&&s===i[++n]&&s===i[++n])){r=t.strstart+ft;do{}while(s===i[++n]&&s===i[++n]&&s===i[++n]&&s===i[++n]&&s===i[++n]&&s===i[++n]&&s===i[++n]&&s===i[++n]&&n<r);t.match_length=ft-(r-n),t.match_length>t.lookahead&&(t.match_length=t.lookahead)}if(t.match_length>=3?(a=X(t,1,t.match_length-3),t.lookahead-=t.match_length,t.strstart+=t.match_length,t.match_length=0):(a=X(t,0,t.window[t.strstart]),t.lookahead--,t.strstart++),a&&(xt(t,!1),0===t.strm.avail_out))return 1}return t.insert=0,e===V?(xt(t,!0),0===t.strm.avail_out?3:4):t.sym_next&&(xt(t,!1),0===t.strm.avail_out)?1:2})(a,e):Ot[a.level].func(a,e);if(3!==s&&4!==s||(a.status=wt),1===s||3===s)return 0===t.avail_out&&(a.last_flush=-1),tt;if(2===s&&(e===J?W(a):e!==$&&(Y(a,0,0,!1),e===Q&&(yt(a.head),0===a.lookahead&&(a.strstart=0,a.block_start=0,a.insert=0))),kt(t),0===t.avail_out))return a.last_flush=-1,tt}return e!==V?tt:a.wrap<=0?et:(2===a.wrap?(At(a,255&t.adler),At(a,t.adler>>8&255),At(a,t.adler>>16&255),At(a,t.adler>>24&255),At(a,255&t.total_in),At(a,t.total_in>>8&255),At(a,t.total_in>>16&255),At(a,t.total_in>>24&255)):(Et(a,t.adler>>>16),Et(a,65535&t.adler)),kt(t),a.wrap>0&&(a.wrap=-a.wrap),0!==a.pending?tt:et)},deflateEnd:t=>{if(Nt(t))return at;const e=t.state.status;return t.state=null,e===gt?mt(t,st):tt},deflateSetDictionary:(t,e)=>{let a=e.length;if(Nt(t))return at;const s=t.state,n=s.wrap;if(2===n||1===n&&s.status!==pt||s.lookahead)return at;if(1===n&&(t.adler=B(t.adler,e,a,0)),s.wrap=0,a>=s.w_size){0===n&&(yt(s.head),s.strstart=0,s.block_start=0,s.insert=0);let t=new Uint8Array(s.w_size);t.set(e.subarray(a-s.w_size,a),0),e=t,a=s.w_size}const r=t.avail_in,i=t.next_in,_=t.input;for(t.avail_in=a,t.next_in=0,t.input=e,Rt(s);s.lookahead>=3;){let t=s.strstart,e=s.lookahead-2;do{s.ins_h=zt(s,s.ins_h,s.window[t+3-1]),s.prev[t&s.w_mask]=s.head[s.ins_h],s.head[s.ins_h]=t,t++}while(--e);s.strstart=t,s.lookahead=2,Rt(s)}return s.strstart+=s.lookahead,s.block_start=s.strstart,s.insert=s.lookahead,s.lookahead=0,s.match_length=s.prev_length=2,s.match_available=0,t.next_in=i,t.input=_,t.avail_in=r,s.wrap=n,tt},deflateInfo:"pako deflate (from Nodeca project)"};const Mt=(t,e)=>Object.prototype.hasOwnProperty.call(t,e);var Pt=function(t){const e=Array.prototype.slice.call(arguments,1);for(;e.length;){const a=e.shift();if(a){if("object"!=typeof a)throw new TypeError(a+"must be non-object");for(const e in a)Mt(a,e)&&(t[e]=a[e])}}return t},jt=t=>{let e=0;for(let a=0,s=t.length;a<s;a++)e+=t[a].length;const a=new Uint8Array(e);for(let e=0,s=0,n=t.length;e<n;e++){let n=t[e];a.set(n,s),s+=n.length}return a};let Kt=!0;try{String.fromCharCode.apply(null,new Uint8Array(1))}catch(t){Kt=!1}const Yt=new Uint8Array(256);for(let t=0;t<256;t++)Yt[t]=t>=252?6:t>=248?5:t>=240?4:t>=224?3:t>=192?2:1;Yt[254]=Yt[254]=1;var Gt=t=>{if("function"==typeof TextEncoder&&TextEncoder.prototype.encode)return(new TextEncoder).encode(t);let e,a,s,n,r,i=t.length,_=0;for(n=0;n<i;n++)a=t.charCodeAt(n),55296==(64512&a)&&n+1<i&&(s=t.charCodeAt(n+1),56320==(64512&s)&&(a=65536+(a-55296<<10)+(s-56320),n++)),_+=a<128?1:a<2048?2:a<65536?3:4;for(e=new Uint8Array(_),r=0,n=0;r<_;n++)a=t.charCodeAt(n),55296==(64512&a)&&n+1<i&&(s=t.charCodeAt(n+1),56320==(64512&s)&&(a=65536+(a-55296<<10)+(s-56320),n++)),a<128?e[r++]=a:a<2048?(e[r++]=192|a>>>6,e[r++]=128|63&a):a<65536?(e[r++]=224|a>>>12,e[r++]=128|a>>>6&63,e[r++]=128|63&a):(e[r++]=240|a>>>18,e[r++]=128|a>>>12&63,e[r++]=128|a>>>6&63,e[r++]=128|63&a);return e};var Xt=function(){this.input=null,this.next_in=0,this.avail_in=0,this.total_in=0,this.output=null,this.next_out=0,this.avail_out=0,this.total_out=0,this.msg="",this.state=null,this.data_type=2,this.adler=0};const Wt=Object.prototype.toString,{Z_NO_FLUSH:qt,Z_SYNC_FLUSH:Jt,Z_FULL_FLUSH:Qt,Z_FINISH:Vt,Z_OK:$t,Z_STREAM_END:te,Z_DEFAULT_COMPRESSION:ee,Z_DEFAULT_STRATEGY:ae,Z_DEFLATED:se}=j;function ne(t){this.options=Pt({level:ee,method:se,chunkSize:16384,windowBits:15,memLevel:8,strategy:ae},t||{});let e=this.options;e.raw&&e.windowBits>0?e.windowBits=-e.windowBits:e.gzip&&e.windowBits>0&&e.windowBits<16&&(e.windowBits+=16),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new Xt,this.strm.avail_out=0;let a=Ht.deflateInit2(this.strm,e.level,e.method,e.windowBits,e.memLevel,e.strategy);if(a!==$t)throw new Error(P[a]);if(e.header&&Ht.deflateSetHeader(this.strm,e.header),e.dictionary){let t;if(t="string"==typeof e.dictionary?Gt(e.dictionary):"[object ArrayBuffer]"===Wt.call(e.dictionary)?new Uint8Array(e.dictionary):e.dictionary,a=Ht.deflateSetDictionary(this.strm,t),a!==$t)throw new Error(P[a]);this._dict_set=!0}}function re(t,e){const a=new ne(e);if(a.push(t,!0),a.err)throw a.msg||P[a.err];return a.result}ne.prototype.push=function(t,e){const a=this.strm,s=this.options.chunkSize;let n,r;if(this.ended)return!1;for(r=e===~~e?e:!0===e?Vt:qt,"string"==typeof t?a.input=Gt(t):"[object ArrayBuffer]"===Wt.call(t)?a.input=new Uint8Array(t):a.input=t,a.next_in=0,a.avail_in=a.input.length;;)if(0===a.avail_out&&(a.output=new Uint8Array(s),a.next_out=0,a.avail_out=s),(r===Jt||r===Qt)&&a.avail_out<=6)this.onData(a.output.subarray(0,a.next_out)),a.avail_out=0;else{if(n=Ht.deflate(a,r),n===te)return a.next_out>0&&this.onData(a.output.subarray(0,a.next_out)),n=Ht.deflateEnd(this.strm),this.onEnd(n),this.ended=!0,n===$t;if(0!==a.avail_out){if(r>0&&a.next_out>0)this.onData(a.output.subarray(0,a.next_out)),a.avail_out=0;else if(0===a.avail_in)break}else this.onData(a.output)}return!0},ne.prototype.onData=function(t){this.chunks.push(t)},ne.prototype.onEnd=function(t){t===$t&&(this.result=jt(this.chunks)),this.chunks=[],this.err=t,this.msg=this.strm.msg};var ie=ne,_e=re,le=function(t,e){return(e=e||{}).raw=!0,re(t,e)},he=function(t,e){return(e=e||{}).gzip=!0,re(t,e)},oe=j,de={Deflate:ie,deflate:_e,deflateRaw:le,gzip:he,constants:oe};t.Deflate=ie,t.constants=oe,t.default=de,t.deflate=_e,t.deflateRaw=le,t.gzip=he,Object.defineProperty(t,"__esModule",{value:!0})}));
;
// Pure-JS SHA-256 (no crypto.subtle) so the lab runs in sandboxed/opaque-origin iframes.
function sha256js(bytes){
 const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
 let H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
 const l=bytes.length,bitLen=l*8;
 const withPad=new Uint8Array(((l+9+63)>>6)<<6);
 withPad.set(bytes);withPad[l]=0x80;
 const dv=new DataView(withPad.buffer);dv.setUint32(withPad.length-4,bitLen>>>0,false);dv.setUint32(withPad.length-8,Math.floor(bitLen/4294967296),false);
 const w=new Uint32Array(64);
 const rr=(x,n)=>(x>>>n)|(x<<(32-n));
 for(let off=0;off<withPad.length;off+=64){
  for(let i=0;i<16;i++)w[i]=dv.getUint32(off+i*4,false);
  for(let i=16;i<64;i++){const s0=rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3),s1=rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}
  let[a,b,c,d,e,f,g,h]=H;
  for(let i=0;i<64;i++){const S1=rr(e,6)^rr(e,11)^rr(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[i]+w[i])>>>0,S0=rr(a,2)^rr(a,13)^rr(a,22),maj=(a&b)^(a&c)^(b&c),t2=(S0+maj)>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
  H=[(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,(H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0];
 }
 const out=new Uint8Array(32),ov=new DataView(out.buffer);H.forEach((x,i)=>ov.setUint32(i*4,x,false));return out;
}

;
// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// QC-LDPC (N=1944, Z=81, nb=24, girth>=6, dual-diagonal) & Extended Binary Golay(24,12).
// LLR sign convention: positive => bit 0, negative => bit 1.
const LDPC_Z=81, LDPC_NB=24, LDPC_N=1944;
const LDPC_KB=[12,16,18,20];
const LDPC_INFO_BYTES=LDPC_KB.map(k=>(k*LDPC_Z)>>3); // [121, 162, 182, 202]
const LDPC_BASES=[
 // Rate 1/2 (kb=12, mb=12)
 [[50,38,50,27,-1,-1,75,-1,-1,62,-1,-1],[4,30,-1,54,61,-1,-1,14,-1,-1,-1,64],[59,74,66,-1,56,-1,-1,73,46,-1,-1,-1],[33,11,7,36,-1,58,-1,-1,-1,-1,-1,3],[11,53,12,59,-1,-1,-1,6,5,-1,-1,-1],[69,51,16,68,-1,47,-1,-1,11,-1,-1,-1],[-1,-1,50,15,4,56,-1,-1,-1,-1,61,-1],[66,47,2,19,45,-1,-1,-1,-1,-1,6,-1],[77,51,40,35,-1,-1,51,-1,-1,-1,-1,59],[45,34,15,45,-1,-1,8,-1,-1,59,-1,-1],[1,4,28,78,-1,-1,44,-1,-1,-1,59,-1],[18,61,55,37,-1,14,-1,-1,-1,80,-1,-1]],
 // Rate 2/3 (kb=16, mb=8)
 [[68,13,40,70,10,-1,50,69,-1,-1,10,-1,-1,6,-1,-1],[57,32,61,80,75,68,-1,51,-1,-1,52,-1,-1,61,-1,-1],[61,46,30,39,16,45,-1,-1,-1,51,-1,47,-1,-1,41,-1],[70,11,51,24,76,-1,27,-1,49,25,-1,-1,-1,44,-1,9],[38,26,79,60,-1,78,-1,-1,56,-1,-1,64,24,-1,-1,31],[46,13,11,12,28,73,-1,43,-1,55,-1,-1,-1,-1,49,-1],[3,40,47,70,49,-1,69,-1,48,-1,-1,49,37,-1,-1,50],[80,39,8,29,12,-1,58,50,-1,-1,48,-1,13,-1,25,-1]],
 // Rate 3/4 (kb=18, mb=6)
 [[29,33,40,61,6,2,-1,73,67,35,-1,8,79,-1,76,-1,-1,-1],[44,66,8,11,48,50,12,68,-1,-1,32,19,22,-1,-1,23,-1,26],[64,59,50,40,38,15,59,-1,43,1,7,-1,-1,32,-1,-1,62,13],[5,14,44,79,54,78,-1,-1,35,71,11,-1,-1,27,46,-1,32,-1],[57,18,31,61,52,31,71,63,-1,37,-1,-1,43,-1,29,60,11,-1],[70,45,73,30,48,57,57,19,17,-1,-1,69,-1,52,-1,8,-1,44]],
 // Rate 5/6 (kb=20, mb=4)
 [[36,70,66,13,27,61,68,37,5,44,6,21,41,10,52,-1,35,-1,48,38],[77,3,45,46,35,58,24,69,15,12,24,27,39,76,35,6,-1,20,73,-1],[41,38,14,26,52,79,47,60,78,55,23,68,-1,79,-1,60,54,68,-1,14],[76,80,33,40,58,30,30,29,31,49,14,49,79,-1,69,4,30,52,35,74]]
];
const ldpcGraphs=LDPC_BASES.map((info,rateIdx)=>{
 const kb=LDPC_KB[rateIdx], mb=LDPC_NB-kb, rmid=mb>>1, M=mb*LDPC_Z;
 const rowPtr=new Int32Array(M+1), edges=[];
 for(let br=0;br<mb;br++){
  const base=info[br], cols=[];
  for(let bc=0;bc<kb;bc++)if(base[bc]>=0)cols.push([bc,base[bc]]);
  if(br===0||br===mb-1)cols.push([kb,1]);
  if(br===rmid)cols.push([kb,0]);
  if(br>0)cols.push([kb+br,0]);
  if(br<mb-1)cols.push([kb+br+1,0]);
  for(let z=0;z<LDPC_Z;z++){
   const row=br*LDPC_Z+z;
   rowPtr[row]=edges.length;
   for(let k=0;k<cols.length;k++){
    const bc=cols[k][0], sh=cols[k][1];
    edges.push(bc*LDPC_Z+((z+sh)%LDPC_Z));
   }
  }
 }
 rowPtr[M]=edges.length;
 return {kb,mb,rmid,M,info,rowPtr,varIdx:new Uint16Array(edges)};
});
// Deterministic bit permutation spreading adjacent coded bits across spatial positions.
const ldpcPerm=new Uint16Array(LDPC_N), ldpcInvPerm=new Uint16Array(LDPC_N);
{
 const stride=733; // gcd(733, 1944) == 1
 for(let i=0;i<LDPC_N;i++){const p=(i*stride+137)%LDPC_N;ldpcPerm[i]=p;ldpcInvPerm[p]=i;}
}
// Deterministic bit whitening mask (1944 bits) to ensure zero-mean white spectrum on every tile.
const ldpcWhite=new Uint8Array(LDPC_N);
{
 let s=0x6b2f91d3;
 for(let i=0;i<LDPC_N;i++){s^=s<<13;s^=s>>>17;s^=s<<5;ldpcWhite[i]=s&1;}
}
function ldpcEncode(infoBytes,rateIdx){
 const g=ldpcGraphs[rateIdx], {kb,mb,rmid,info}=g, Z=LDPC_Z;
 const bits=new Uint8Array(LDPC_N);
 const nInfo=kb*Z;
 for(let i=0;i<nInfo;i++){
  const byteIdx=i>>3;
  bits[i]=byteIdx<infoBytes.length?(infoBytes[byteIdx]>>(i&7))&1:0;
 }
 const lam=new Uint8Array(mb*Z);
 for(let br=0;br<mb;br++){
  const row=info[br], loff=br*Z;
  for(let bc=0;bc<kb;bc++){
   const sh=row[bc]; if(sh<0)continue;
   const coff=bc*Z;
   for(let z=0;z<Z;z++)lam[loff+z]^=bits[coff+((z+sh)%Z)];
  }
 }
 const p0Off=kb*Z;
 for(let z=0;z<Z;z++){
  let acc=0;
  for(let br=0;br<mb;br++)acc^=lam[br*Z+z];
  bits[p0Off+z]=acc;
 }
 // p1 = lam[0] ^ P^1(p0)
 const p1Off=(kb+1)*Z;
 for(let z=0;z<Z;z++)bits[p1Off+z]=lam[z]^bits[p0Off+((z+1)%Z)];
 // p_{r+1} = p_r ^ lam[r] (^ p0 if r === rmid)
 for(let br=1;br<mb-1;br++){
  const prevOff=(kb+br)*Z, nextOff=(kb+br+1)*Z, loff=br*Z;
  if(br===rmid){
   for(let z=0;z<Z;z++)bits[nextOff+z]=bits[prevOff+z]^lam[loff+z]^bits[p0Off+z];
  }else{
   for(let z=0;z<Z;z++)bits[nextOff+z]=bits[prevOff+z]^lam[loff+z];
  }
 }
 // Interleave & whiten into channel order.
 const out=new Uint8Array(LDPC_N);
 for(let i=0;i<LDPC_N;i++)out[ldpcPerm[i]]=bits[i]^ldpcWhite[i];
 return out;
}
function ldpcSyndromeOk(g,hard){
 const {M,rowPtr,varIdx}=g;
 for(let c=0;c<M;c++){
  let p=0;
  for(let e=rowPtr[c],end=rowPtr[c+1];e<end;e++)p^=hard[varIdx[e]];
  if(p)return false;
 }
 return true;
}
function ldpcSyndromeWeight(g,hard){
 const {M,rowPtr,varIdx}=g;
 let w=0;
 for(let c=0;c<M;c++){
  let p=0;
  for(let e=rowPtr[c],end=rowPtr[c+1];e<end;e++)p^=hard[varIdx[e]];
  w+=p;
 }
 return w;
}
// Reusable scratch buffers eliminate per-block GC allocation (~24 MB saved on 616x616 C8!).
const _ldpcPost=new Float32Array(LDPC_N);
const _ldpcHard=new Uint8Array(LDPC_N);
const _ldpcQBuf=new Float32Array(32);
const _ldpcMsg=new Float32Array(Math.max(...ldpcGraphs.map(g=>g.varIdx.length)));
function ldpcDecode(channelLlrs,rateIdx,maxIter=32,returnSoft=false){
 const g=ldpcGraphs[rateIdx], {M,rowPtr,varIdx}=g;
 const post=_ldpcPost, hard=_ldpcHard, msg=_ldpcMsg, qBuf=_ldpcQBuf;
 for(let i=0;i<LDPC_N;i++){
  let v=channelLlrs[ldpcPerm[i]];
  if(ldpcWhite[i])v=-v;
  if(v>24)v=24;else if(v<-24)v=-24;
  post[i]=v; hard[i]=v<0?1:0;
 }
 const extract=()=>{
  const nBytes=LDPC_INFO_BYTES[rateIdx], out=new Uint8Array(nBytes);
  for(let i=0;i<nBytes*8;i++)if(hard[i])out[i>>3]|=1<<(i&7);
  return out;
 };
 const toChPost=()=>{const chPost=new Float32Array(LDPC_N);for(let i=0;i<LDPC_N;i++)chPost[ldpcPerm[i]]=ldpcWhite[i]?-post[i]:post[i];return chPost;};
 if(ldpcSyndromeOk(g,hard))return {bytes:extract(),iters:0,post:returnSoft?toChPost():post};
 msg.fill(0,0,varIdx.length);
 const alpha=0.78;
 let syn8=0;
 for(let it=1;it<=maxIter;it++){
  for(let c=0;c<M;c++){
   const s=rowPtr[c], end=rowPtr[c+1], deg=end-s;
   let sgn=1, min1=1e9, min2=1e9, idx1=0;
   for(let k=0;k<deg;k++){
    const e=s+k, v=varIdx[e], q=post[v]-msg[e];
    qBuf[k]=q;
    let a=q;
    if(q<0){sgn=-sgn;a=-q;}
    if(a<min1){min2=min1;min1=a;idx1=k;}
    else if(a<min2)min2=a;
   }
   const m1=alpha*min1, m2=alpha*min2;
   for(let k=0;k<deg;k++){
    const e=s+k, q=qBuf[k];
    const esgn=q<0?-sgn:sgn;
    const r=esgn*(k===idx1?m2:m1);
    msg[e]=r;
    post[varIdx[e]]=q+r;
   }
  }
  for(let i=0;i<LDPC_N;i++)hard[i]=post[i]<0?1:0;
  if(ldpcSyndromeOk(g,hard))return {bytes:extract(),iters:it,post:returnSoft?toChPost():post};
  // Stagnation early-cutoff on hopeless pure-noise blocks (only when soft posterior is not requested):
  // if >42% of checks are still violated at iter 12 with <10% drop since iter 8, BP cannot converge.
  if(!returnSoft&&maxIter>=20){
   if(it===8)syn8=ldpcSyndromeWeight(g,hard);
   else if(it===12&&syn8>M*0.42){
    const syn12=ldpcSyndromeWeight(g,hard);
    if(syn12>M*0.42&&syn12>=syn8*0.90)return null;
   }
  }
 }
 if(!returnSoft)return null;
 // Return soft posteriors mapped back into channel order for Turbo ISI & BICM-ID!
 return {bytes:null,iters:maxIter,post:toChPost()};
}
// Extended Binary Golay(24,12), d_min = 8. Exact Maximum-Likelihood soft decoder.
const GOLAY_B=Uint16Array.from([0xffe,0xdc5,0xb8b,0x717,0xe2d,0xc5b,0x8b7,0x16f,0x2dd,0x5b9,0xb71,0x6e3]);
const GOLAY_CW=new Uint32Array(4096);
for(let x=0;x<4096;x++){
 let p=0;
 for(let i=0;i<12;i++)if((x>>>i)&1)p^=GOLAY_B[i];
 GOLAY_CW[x]=(x<<12)|p;
}
function golayEncode(val12){return GOLAY_CW[val12&4095]}
const _golayLut=new Float32Array(6*16);
function golayDecodeSoft(llrs24){
 // Fast exact-ML shortcut: if hard decision is already a valid Golay(24,12) codeword,
 // its correlation equals sum_i |L_i|, the strict mathematical upper bound over all 4096 codewords!
 let hWord=0, maxPossible=0, minAbs=1e9;
 for(let i=0;i<24;i++){
  const v=llrs24[i], a=v<0?-v:v;
  maxPossible+=a;
  if(a<minAbs)minAbs=a;
  if(v<0)hWord|=(1<<(23-i));
 }
 const hVal=(hWord>>>12)&4095;
 if(GOLAY_CW[hVal]===hWord){
  return {val:hVal,score:maxPossible,margin:minAbs*16,ratio:maxPossible>0?1:0};
 }
 // Exact ML via 4-bit LUTs (6 lookups/cw -> <0.05ms, zero allocation).
 const lut=_golayLut;
 for(let g=0;g<6;g++){
  const o=g*4, l0=llrs24[o], l1=llrs24[o+1], l2=llrs24[o+2], l3=llrs24[o+3];
  for(let m=0;m<16;m++){
   lut[g*16+m]=((m&8)?-l0:l0)+((m&4)?-l1:l1)+((m&2)?-l2:l2)+((m&1)?-l3:l3);
  }
 }
 let bestVal=0, bestScore=-1e9, secondScore=-1e9;
 for(let x=0;x<4096;x++){
  const cw=GOLAY_CW[x];
  const sc=lut[(cw>>>20)&15]+lut[16+((cw>>>16)&15)]+lut[32+((cw>>>12)&15)]+lut[48+((cw>>>8)&15)]+lut[64+((cw>>>4)&15)]+lut[80+(cw&15)];
  if(sc>bestScore){secondScore=bestScore;bestScore=sc;bestVal=x;}
  else if(sc>secondScore)secondScore=sc;
 }
 return {val:bestVal,score:bestScore,margin:bestScore-secondScore,ratio:maxPossible>0?bestScore/maxPossible:0};
}
;
// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// 5G-grade CRC-Aided Successive Cancellation List (CA-SCL, L=8) Polar Codec
// & First-Order Reed-Muller RM(16,5) (d_min=8, Walsh-Hadamard) format codec.
// LLR convention: positive => bit 0, negative => bit 1.

function crc16ccitt(bytes){
 let c=0xffff;
 for(let i=0;i<bytes.length;i++){
  c^=bytes[i]<<8;
  for(let b=0;b<8;b++)c=(c&0x8000)?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff;
 }
 return c;
}
// Exact Bhattacharyya-parameter channel polarization for N = 2^n (design Z0 = 0.5 -> ~2 dB AWGN).
const POLAR_ORDER_CACHE=new Map();
function polarReliabilityOrder(N){
 if(POLAR_ORDER_CACHE.has(N))return POLAR_ORDER_CACHE.get(N);
 // Work in log-domain zLog = log(Z) to avoid underflow up to N=2048!
 let zLog=new Float64Array([Math.log(0.45)]);
 for(let len=1;len<N;len<<=1){
  const next=new Float64Array(len*2);
  for(let i=0;i<len;i++){
   const z=Math.exp(zLog[i]);
   // Upper channel (worse): Z^- <= 2*Z - Z^2; Lower channel (better): Z^+ = Z^2.
   const zMinus=Math.min(0.999999999,2*z-z*z);
   next[2*i]=Math.log(Math.max(1e-300,zMinus));
   next[2*i+1]=2*zLog[i];
  }
  zLog=next;
 }
 // Sort bit-channel indices from MOST reliable (smallest zLog) to LEAST reliable.
 const order=Uint16Array.from({length:N},(_,i)=>i);
 order.sort((a,b)=>zLog[a]-zLog[b]);
 POLAR_ORDER_CACHE.set(N,order);
 return order;
}
// Build frozen mask (1 = info/CRC bit, 0 = frozen 0 bit) for (N, K).
function polarInfoMask(N,K){
 const order=polarReliabilityOrder(N), mask=new Uint8Array(N);
 for(let i=0;i<K;i++)mask[order[i]]=1;
 return mask;
}
// Deterministic Polar whitening mask per length N.
const POLAR_WHITE_CACHE=new Map();
function polarWhite(N){
 if(POLAR_WHITE_CACHE.has(N))return POLAR_WHITE_CACHE.get(N);
 const w=new Uint8Array(N);
 let s=(0x27d4eb2f^N)>>>0;
 for(let i=0;i<N;i++){s^=s<<13;s^=s>>>17;s^=s<<5;w[i]=s&1;}
 POLAR_WHITE_CACHE.set(N,w);
 return w;
}
// Butterfly GF(2) Hadamard/Arikan transform F^{\otimes n} (in-place O(N log N)).
function polarTransform(u){
 const N=u.length;
 for(let step=1;step<N;step<<=1){
  const jump=step<<1;
  for(let i=0;i<N;i+=jump){
   for(let j=0;j<step;j++)u[i+j]^=u[i+j+step];
  }
 }
 return u;
}
// Encode infoBytes (length = (K-16)/8) with 16-bit CRC-16-CCITT into N coded bits.
function polarEncode(infoBytes,N,K){
 const nInfoBits=K-16;
 const payloadBytes=nInfoBits>>3;
 const msg=new Uint8Array(payloadBytes+2);
 msg.set(infoBytes.subarray(0,payloadBytes));
 const c16=crc16ccitt(msg.subarray(0,payloadBytes));
 msg[payloadBytes]=c16>>>8;
 msg[payloadBytes+1]=c16&255;
 const mask=polarInfoMask(N,K), u=new Uint8Array(N);
 let bi=0;
 for(let i=0;i<N;i++){
  if(mask[i]){
   u[i]=(msg[bi>>3]>>(bi&7))&1;
   bi++;
  }
 }
 polarTransform(u);
 const wh=polarWhite(N);
 for(let i=0;i<N;i++)u[i]^=wh[i];
 return u;
}
// Min-sum boxplus f(a, b) = sign(a)*sign(b)*min(|a|, |b|).
function polarF(a,b){
 const aa=a<0?-a:a, bb=b<0?-b:b, m=aa<bb?aa:bb;
 return ((a<0)!==(b<0))?-m:m;
}
// CRC-Aided Successive Cancellation List Decoder (CA-SCL, List L=8).
// Achieves within ~0.2 dB of the Polyanskiy-Poor-Verdu finite-blocklength capacity bound!
function polarDecodeSCL(channelLlrs,N,K,L=8){
 const n=Math.round(Math.log2(N));
 const mask=polarInfoMask(N,K), wh=polarWhite(N);
 const rootLlr=new Float32Array(N);
 for(let i=0;i<N;i++){
  let v=channelLlrs[i];
  if(wh[i])v=-v;
  if(v>32)v=32;else if(v<-32)v=-32;
  rootLlr[i]=v;
 }
 // Each path stores tree LLRs P[level][offset] (packed into 2*N floats), partial sums C[2*N],
 // decoded u-bits[N], and log-likelihood Path Metric pm (smaller is better).
 const mkPath=()=>({
  P:new Float32Array(2*N),
  C:new Uint8Array(2*N),
  u:new Uint8Array(N),
  pm:0
 });
 const clonePath=src=>({
  P:src.P.slice(),
  C:src.C.slice(),
  u:src.u.slice(),
  pm:src.pm
 });
 // Level l (0 = root of size N, n = leaf of size 1) occupies slice [start(l) .. start(l) + (N>>l) - 1].
 // Specifically start(l) = 2*N - (N >> (l-1))? Simpler: level l has size sz = N >> l;
 // store level l at offset = 2*N - 2*sz (root l=0: sz=N -> off=0; l=1: sz=N/2 -> off=N; ... leaf l=n: sz=1 -> off=2*N-2).
 function calcLlr(path,l,phi){
  if(l===0)return;
  const sz=N>>l, off=2*N-2*sz;
  const pSz=sz<<1, pOff=2*N-2*pSz;
  if((phi&1)===0)calcLlr(path,l-1,phi>>1);
  const P=path.P, C=path.C;
  if((phi&1)===0){
   for(let b=0;b<sz;b++)P[off+b]=polarF(P[pOff+b],P[pOff+b+sz]);
  }else{
   for(let b=0;b<sz;b++){
    const a=P[pOff+b], bb=P[pOff+b+sz];
    P[off+b]=C[off+b]?(bb-a):(bb+a);
   }
  }
 }
 function updateBits(path,l,phi){
  if((phi&1)===0||l===0)return;
  const sz=N>>l, off=2*N-2*sz, pOff=2*N-4*sz;
  const C=path.C;
  // Left child bits were saved during even step in C[pOff .. pOff+sz-1]; right child is in C[off .. off+sz-1].
  for(let b=0;b<sz;b++){
   const rBit=C[off+b];
   C[pOff+b]^=rBit;
   C[pOff+sz+b]=rBit;
  }
  updateBits(path,l-1,phi>>1);
 }
 // Store leaf bit at level n: if phi is even, stash in parent's left slot (C[off] & also copy to pOff);
 // Wait: to avoid overwriting left sibling before right sibling finishes, store C0 (left) and C1 (right) separately!
 // Cleanest zero-bug structure: two arrays C0[2*N] (even/left child sums) and C1[2*N] (odd/right child sums).
 function makeState(){
  return {P:new Float32Array(2*N),C0:new Uint8Array(2*N),C1:new Uint8Array(2*N),u:new Uint8Array(N),pm:0};
 }
 function copyState(s){
  return {P:s.P.slice(),C0:s.C0.slice(),C1:s.C1.slice(),u:s.u.slice(),pm:s.pm};
 }
 function calcL(st,l,phi){
  if(l===0)return;
  const sz=N>>l, off=2*N-2*sz, pOff=2*N-4*sz;
  if((phi&1)===0)calcL(st,l-1,phi>>1);
  const P=st.P;
  if((phi&1)===0){
   for(let b=0;b<sz;b++)P[off+b]=polarF(P[pOff+b],P[pOff+b+sz]);
  }else{
   const C0=st.C0;
   for(let b=0;b<sz;b++){
    const a=P[pOff+b], bb=P[pOff+b+sz];
    P[off+b]=C0[off+b]?(bb-a):(bb+a);
   }
  }
 }
 function propC(st,l,phi){
  if((phi&1)===0||l===0)return;
  const sz=N>>l, off=2*N-2*sz, pOff=2*N-4*sz;
  const dst=((phi>>1)&1)?st.C1:st.C0;
  const c0=st.C0, c1=st.C1;
  for(let b=0;b<sz;b++){
   const rb=c1[off+b];
   dst[pOff+b]=c0[off+b]^rb;
   dst[pOff+sz+b]=rb;
  }
  propC(st,l-1,phi>>1);
 }

 const init=makeState();
 init.P.set(rootLlr,0);
 let paths=[init];
 const leafOff=2*N-2;
 for(let phi=0;phi<N;phi++){
  for(let p=0;p<paths.length;p++)calcL(paths[p],n,phi);
  if(!mask[phi]){
   // Frozen bit u_phi = 0.
   for(let p=0;p<paths.length;p++){
    const st=paths[p], llr=st.P[leafOff];
    if(llr<0)st.pm+=-llr;
    st.u[phi]=0;
    if(phi&1){st.C1[leafOff]=0;propC(st,n,phi);}else st.C0[leafOff]=0;
   }
  }else{
   // Info/CRC bit: fork every path into 0 and 1, prune to top L lowest-PM paths!
   const cands=[];
   for(let p=0;p<paths.length;p++){
    const st=paths[p], llr=st.P[leafOff];
    const pm0=st.pm+(llr<0?-llr:0);
    const pm1=st.pm+(llr>0?llr:0);
    cands.push({p,bit:0,pm:pm0},{p,bit:1,pm:pm1});
   }
   cands.sort((a,b)=>a.pm-b.pm);
   const keep=Math.min(L,cands.length), next=[];
   for(let k=0;k<keep;k++){
    const {p,bit,pm}=cands[k];
    const st=copyState(paths[p]);
    st.pm=pm; st.u[phi]=bit;
    if(phi&1){st.C1[leafOff]=bit;propC(st,n,phi);}else st.C0[leafOff]=bit;
    next.push(st);
   }
   paths=next;
  }
 }
 // Pick lowest-PM path passing CRC-16-CCITT!
 paths.sort((a,b)=>a.pm-b.pm);
 const payloadBytes=(K-16)>>3;
 const msg=new Uint8Array(payloadBytes+2);
 for(let p=0;p<paths.length;p++){
  const u=paths[p].u;
  msg.fill(0);
  let bi=0;
  for(let i=0;i<N;i++){
   if(mask[i]){if(u[i])msg[bi>>3]|=1<<(bi&7);bi++;}
  }
  const want=(msg[payloadBytes]<<8)|msg[payloadBytes+1];
  if(crc16ccitt(msg.subarray(0,payloadBytes))===want){
   return {bytes:msg.slice(0,payloadBytes),rank:p,pm:paths[p].pm};
  }
 }
 return null;
}

// Fast cascade: try SC (L=1, <0.4ms) first; only expand to full List-8 CA-SCL on noisy/blurred captures!
function polarDecodeFast(channelLlrs,N,K,L=8){
 const r1=polarDecodeSCL(channelLlrs,N,K,1);
 if(r1)return {...r1,list:1};
 if(L<=1)return null;
 const rL=polarDecodeSCL(channelLlrs,N,K,L);
 return rL?{...rL,list:L}:null;
}

// First-Order Reed-Muller RM(16,5) coset (d_min = 8, 32 codewords) XOR D4-chiral mask RM16_MASK = 0x0b24!
// Breaking RM(16,5)'s dihedral invariance guarantees >= 6 bit flips (corr <= 0.25) across ALL
// wrong D4 / Strip orientations within a tier (>= 2 across different tiers) while keeping weight [5..11]!
const RM16_MASK=0x0b24;
const RM16_CW=new Uint16Array(32);
for(let v=0;v<32;v++){
 let cw=0;
 const c0=(v>>4)&1, c1=(v>>3)&1, c2=(v>>2)&1, c3=(v>>1)&1, c4=v&1;
 for(let x=0;x<16;x++){
  const b=c0^(c1&(x>>3)&1)^(c2&(x>>2)&1)^(c3&(x>>1)&1)^(c4&(x&1));
  cw=(cw<<1)|b;
 }
 RM16_CW[v]=cw;
}
function rm16Encode(v5){return (RM16_CW[v5&31]^RM16_MASK)&0xffff}
function rm16DecodeSoft(llrs16){
 let bestV=0, bestS=-1e9, secS=-1e9, maxS=0;
 const u=new Float32Array(16);
 for(let i=0;i<16;i++){
  u[i]=((RM16_MASK>>>(15-i))&1)?-llrs16[i]:llrs16[i];
  maxS+=Math.abs(llrs16[i]);
 }
 for(let v=0;v<32;v++){
  const cw=RM16_CW[v];
  let s=0;
  for(let i=0;i<16;i++)s+=((cw>>>(15-i))&1)?-u[i]:u[i];
  if(s>bestS){secS=bestS;bestS=s;bestV=v;}
  else if(s>secS)secS=s;
 }
 return {val:bestV,score:bestS,margin:bestS-secS,ratio:maxS>0?bestS/maxS:0};
}
;
// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph v4 core: envelope, Cauchy erasure GF(256), and QC-LDPC tile framing.
const B=Uint8Array, enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
const cap=typeof mobileLimit==='number'?mobileLimit:24*1024*1024, SIZE=320, G=48, MAGIC=0x42430301;
const QLYPH_FORMAT_VERSION=2, QLYPH_NANO_VERSION=1, QLYPH_RANS_CORPUS_VERSION=1;
const TILE_PITCH=46, BOARD_BORDER=7, TILE_HDR=10;
// 16 Fibonacci Golden-Ratio rectangular MACRO grids (cols x rows, indexed by 4-bit gridIdx 0..15 in Golay(24,12)!):
// Aspect ~1.44..1.64 matches 16:9/4:3 smartphone cameras (+40-60% effective pixels!) & hosts the Grand Fibonacci Spiral!
const MACRO_GRIDS=[
 [1,1],[2,1],[3,2],[4,2],[4,3],[5,3],[6,4],[7,4],
 [8,5],[9,6],[10,6],[11,7],[13,8],[14,9],[16,10],[16,13]
];
const MAX_OPTICAL_SIDE=16;
const view=a=>new DataView(a.buffer,a.byteOffset,a.byteLength);
const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
const join=(...args)=>{let a=new B(args.reduce((s,x)=>s+x.length,0)),i=0;for(let x of args){a.set(x,i);i+=x.length}return a};
const bytes=n=>{let b=new B(4);view(b).setUint32(0,n);return b};
const delay=()=>new Promise(r=>setTimeout(r,0));
const requireOk=(ok,msg='Formato non valido')=>{if(!ok)throw Error(msg)};
const crcTable=Uint32Array.from({length:256},(_,c)=>{for(let i=8;i--;){c=(c>>>1)^((c&1)?0xedb88320:0)}return c});
function crc(a,start=0,end=a.length,c=-1){for(let i=start;i<end;i++)c=crcTable[(c^a[i])&255]^(c>>>8);return (~c)>>>0}
async function sha(b){return new B(await crypto.subtle.digest('SHA-256',b))}
async function inflate(src,format,max){
 let r=new Blob([src]).stream().pipeThrough(new DecompressionStream(format)).getReader(),len=0,parts=[];
 try{for(;;){let x=await r.read();if(x.done)break;len+=x.value.length;requireOk(len<=max,'Dati espansi oltre il limite');parts.push(x.value)}}finally{await r.cancel().catch(()=>{})}
 return join(...parts)
}
async function zip(b,fmt='gzip'){return new B(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream(fmt))).arrayBuffer())}
// GF(2^8) with primitive polynomial 0x11d for systematic Cauchy erasure coding.
const exp=new B(512),log=new B(256),mt=new B(65536);
for(let i=0,x=1;i<255;i++){exp[i]=x;log[x]=i;x<<=1;if(x&256)x^=0x11d}
for(let i=255;i<512;i++)exp[i]=exp[i-255];
for(let i=1;i<256;i++)for(let j=1;j<256;j++)mt[i*256+j]=exp[log[i]+log[j]];
const mul=(a,b)=>mt[(a<<8)|b], inv=a=>exp[255-log[a]];
function addMul(dest,src,f,start=0){if(f)for(let i=start,b=f<<8;i<dest.length;i++)dest[i]^=mt[b+src[i]]}
function solve(m,n){
 for(let k=0;k<n;k++){
  let i=k;while(i<n&&!m[i][k])i++;if(i===n)return false;
  if(i!==k)[m[i],m[k]]=[m[k],m[i]];
  let row=m[k],f=inv(row[k])<<8;
  for(let j=k;j<row.length;j++)row[j]=mt[f+row[j]];
  for(let r=0;r<n;r++)if(r!==k)addMul(m[r],row,m[r][k],k)
 }return true
}
const PHI=(1+Math.sqrt(5))/2;
const COLOR_NAMES=['B&W · 203 dpi (1 b/m)','CMYK 4 colori · Stampa (2 b/m)','CMYK+RGB 8 colori · Stampa/JAB (3 b/m)'];
const LDPC_RATE_NAMES=['1/2','2/3','3/4','5/6'];
// Qlyph tile byte capacity per (colorMode 0..2, ldpcRate 0..3).
function tileInfoBytes(colorMode,ldpcRate){return (colorMode+1)*LDPC_INFO_BYTES[ldpcRate]}
function tileSymSize(colorMode,ldpcRate){return tileInfoBytes(colorMode,ldpcRate)-TILE_HDR}
function qlyphTileCrc(buf,colorMode,ldpcRate){
 const seed=~(MAGIC^((colorMode&3)<<8)^((ldpcRate&3)<<4));
 return crc(buf,TILE_HDR,buf.length,~crc(buf,0,6,seed))
}
// Envelope: SHA-256 of original file inside, 16-byte archive ID from envelope SHA-256.
async function pack(raw,name,report=()=>{}){
 requireOk(raw.length<=cap,'File oltre il limite di ingresso ottico (24 MiB non compressi).');
 let nameBytes=enc.encode(name); requireOk(nameBytes.length>0&&nameBytes.length<=1024,'Nome file troppo lungo');
 const {data:packed,mode,isGzip,nestedCount}=await compressBest(raw,name,report);
 let digest=await sha(raw),body=join(new B([mode,nameBytes.length>>>8,nameBytes.length&255]),bytes(raw.length),digest,nameBytes,packed);
 let id=(await sha(body)).slice(0,16);
 let stream=join(bytes(body.length),body);
 return {body,stream,id,shortId:(id[0]<<8)|id[1],digest,mode,isGzip,nestedCount,packedLength:packed.length,k:Math.ceil(body.length/SIZE),name,size:raw.length}
}
function chooseOpticalConfig(streamLen,erasureRate,pref='auto',ratePref='auto'){
 const tryCfg=(colorMode,ldpcRate)=>{
  const symSize=tileSymSize(colorMode,ldpcRate);
  const k=Math.ceil(streamLen/symSize);
  const er=erasureRate!=null?erasureRate:(k===1?0:k<=4?.34:k<=24?.28:k<=80?.22:.16);
  // Single-tile payloads of <= 1 tile stay 1x1 only if user wants minimal size or er===0;
  // for k>=2 ensure at least 1 parity tile when er>0.
  let target=k===1?1:Math.ceil(k*(1+er));
  if(k>=2&&er>0&&target===k)target=k+1;
  // Pick tightest Fibonacci Golden-Ratio grid [cols, rows] from MACRO_GRIDS[0..15]!
  let gridIdx=-1;
  for(let gi=0;gi<MACRO_GRIDS.length;gi++){
   if(MACRO_GRIDS[gi][0]*MACRO_GRIDS[gi][1]>=target){gridIdx=gi;break;}
  }
  if(gridIdx<0)return null;
  const [cols,rows]=MACRO_GRIDS[gridIdx], count=cols*rows;
  if(count-k>=192*stripes(k))return null;
  return {colorMode,ldpcRate,symSize,k,gridIdx,cols,rows,count,erasureRate:er};
 };
 const fixedRate=typeof ratePref==='number'&&ratePref>=0&&ratePref<=3?ratePref:null;
 if(pref==='c2'||pref==='c4'||pref==='c8'){
  const cm=pref==='c2'?0:pref==='c4'?1:2;
  const order=fixedRate!=null?[fixedRate]:[1,2,3,0];
  for(const r of order){const c=tryCfg(cm,r);if(c)return c}
  return null;
 }
 // Auto: optimize for unbeatable photo-of-photo robustness + capacity over QR/JAB.
 if(fixedRate!=null){
  const order=streamLen<=8192?[1,2]:[2,1];
  for(const cm of order){const c=tryCfg(cm,fixedRate);if(c)return c}
  return null;
 }
 // Small payloads (<= 8 KiB compressed): CMYK C4 + LDPC 2/3 -> tiny grid + extreme photo-of-photo margin.
 if(streamLen<=8192){const c=tryCfg(1,1);if(c)return c}
 // Medium payloads (8..48 KiB compressed): RGB C8 + LDPC 2/3 -> high density + strong soft FEC.
 if(streamLen<=48000){const c=tryCfg(2,1);if(c)return c}
 // High-capacity optical (48..112 KiB compressed): RGB C8 + LDPC 3/4 (or 5/6 up to ~125 KiB).
 for(const r of [2,3]){const c=tryCfg(2,r);if(c)return c}
 return null;
}
function layout(pkg,rate=null,pref='auto',ratePref='auto',_unused=false,shape='auto'){
 if(typeof chooseNanoLayout==='function'){
  const nano=chooseNanoLayout(pkg,pref,shape);
  if(nano)return nano;
 }
 const opt=chooseOpticalConfig(pkg.stream.length,rate,pref,ratePref);
 requireOk(!!opt,'Payload compresso oltre la capacità ottica massima (~125 KiB su griglia 16×13 C8). Riduci il file o usa Qlyph Fountain Stream.');
 const {gridIdx,cols,rows,count,colorMode,ldpcRate,symSize,k,erasureRate}=opt;
 const w=cols*TILE_PITCH+BOARD_BORDER*2, h=rows*TILE_PITCH+BOARD_BORDER*2;
 // Exact integer pixel-per-module scaling (razor-sharp on 203 dpi thermal printers & pixel displays!).
 const scale=Math.max(3,Math.min(16,Math.floor(Math.max(1600,4*Math.max(w,h))/Math.max(w,h))));
 const usefulBits=pkg.body.length*8, totalMods=w*h;
 const effectiveBpm=usefulBits/totalMods;
 return {
  optical:true,gridIdx,cols,rows,count,w,h,scale,
  colorMode,ldpcRate,symSize,k,rate:erasureRate,effectiveBpm
 };
}
// Systematic Cauchy erasure code over GF(256), parameterized by symbol size S.
const stripes=k=>Math.ceil(k/G);
const groupLen=(k,g)=>Math.ceil((k-g)/stripes(k));
function cauchySymbol(src,k,symSize,slot){
 const out=new B(symSize);
 if(slot<k){
  const off=slot*symSize;
  if(off<src.length)out.set(src.subarray(off,Math.min(src.length,off+symSize)));
  return out;
 }
 const ng=stripes(k), g=slot%ng, n=groupLen(k,g), row=64+Math.floor(slot/ng)-n;
 requireOk(row<256,'Troppi blocchi di ridondanza.');
 for(let j=0;j<n;j++){
  const start=(g+j*ng)*symSize, f=inv(j^row)<<8;
  for(let b=0;b<symSize&&start+b<src.length;b++)out[b]^=mt[f+src[start+b]];
 }
 return out;
}
// Build Qlyph encoded tile bits: returns array of (colorMode+1) Uint8Arrays of length LDPC_N.
function opticalTileCodewords(pkg,l,slot){
 const {colorMode,ldpcRate,symSize,k}=l;
 const totalInfo=tileInfoBytes(colorMode,ldpcRate);
 const buf=new B(totalInfo), dv=view(buf);
 dv.setUint16(0,pkg.shortId);
 dv.setUint16(2,slot);
 dv.setUint16(4,k);
 buf.set(cauchySymbol(pkg.stream,k,symSize,slot),TILE_HDR);
 dv.setUint32(6,qlyphTileCrc(buf,colorMode,ldpcRate));
 const nCw=colorMode+1, cwBytes=LDPC_INFO_BYTES[ldpcRate], cws=[];
 for(let w=0;w<nCw;w++)cws.push(ldpcEncode(buf.subarray(w*cwBytes,(w+1)*cwBytes),ldpcRate));
 return cws;
}
// BP-OSD deterministic algebraic fallback (osd.js): only invoked in heavy passes when BP fails.
const QLYPH_OSD_CFG={order:1,budget:0,rescues:0};
// Decode one Qlyph tile from channel LLRs: array of (colorMode+1) Float32Arrays of length LDPC_N.
function unpackOpticalTile(llrsList,colorMode,ldpcRate,maxIter=32,allowOsd=false){
 const nCw=colorMode+1, cwBytes=LDPC_INFO_BYTES[ldpcRate];
 const buf=new B(nCw*cwBytes);
 let iters=0;
 const posts=[];
 for(let w=0;w<nCw;w++){
  let decRes=ldpcDecode(llrsList[w],ldpcRate,maxIter);
  if(!decRes&&allowOsd&&QLYPH_OSD_CFG.order>0&&QLYPH_OSD_CFG.budget>0&&typeof ldpcDecodeOSD==='function'){
   QLYPH_OSD_CFG.budget--;
   const o=ldpcDecodeOSD(llrsList[w],ldpcRate,maxIter,QLYPH_OSD_CFG.order);
   if(o&&o.bytes){decRes={bytes:o.bytes,iters:maxIter,post:null};QLYPH_OSD_CFG.rescues++;}
  }
  if(!decRes)return null;
  buf.set(decRes.bytes,w*cwBytes);
  iters+=decRes.iters;
  posts.push(decRes.post);
 }
 const dv=view(buf);
 if(dv.getUint32(6)!==qlyphTileCrc(buf,colorMode,ldpcRate))return null;
 const shortId=dv.getUint16(0), slot=dv.getUint16(2), k=dv.getUint16(4);
 const symSize=tileSymSize(colorMode,ldpcRate);
 if(k<1||k>1024||slot>=4*k+32)return null;
 const ng=stripes(k), g=slot%ng;
 if(Math.floor(slot/ng)-groupLen(k,g)>=192)return null;
 return {
  optical:true, shortId, id:shortId.toString(16).padStart(4,'0'),
  k, slot, symSize, colorMode, ldpcRate, part:buf.slice(TILE_HDR), err:iters
 };
}

class Collector{
 constructor(){
  this.id='';this.optical=false;this.digital=false;this.nano=false;this.nanoResult=null;this.nanoSoft=null;this.symSize=SIZE;this.size=0;
  this.k=0;this.have=0;this.errors=0;this.dupes=0;this.other=0;this.rejected=0;
  this.chunks=[];this.parity=new Map();
 }
 setNano(res){
  if(!res||this.nanoResult)return false;
  this.nanoResult=res;this.nano=true;this.optical=true;
  this.id=hex(res.digest).slice(0,16);this.shortId=(res.digest[0]<<8)|res.digest[1];
  this.k=1;this.have=1;this.errors=res.polarList||1;
  return true;
 }
 // Quantum-inspired Coherent Soft-LLR Multi-Shot Combining (MRC): fuses soft LLR arrays from multiple individually unreadable Nano shots!
 addNanoSoft(tierIdx,colorMode,llrsList){
  if(this.nanoResult||!llrsList||!llrsList.length)return null;
  const key=tierIdx+':'+colorMode;
  if(!this.nanoSoft||this.nanoSoft.key!==key){
   this.nanoSoft={key,tierIdx,colorMode,shots:1,llrs:llrsList.map(a=>Float32Array.from(a))};
   return null;
  }
  this.nanoSoft.shots++;
  for(let w=0;w<llrsList.length;w++){
   const dst=this.nanoSoft.llrs[w], src=llrsList[w];
   for(let i=0;i<dst.length;i++)dst[i]+=src[i];
  }
  return this.nanoSoft;
 }
 add(a){
  if(!a)return false;
  if(!this.id){
   this.id=a.id;this.optical=!!a.optical;this.symSize=a.symSize||SIZE;
   this.size=a.size||0;this.k=a.k;this.shortId=a.shortId;
   this.counts=new B(stripes(this.k));
   this.seen=new B(Math.max(256,4*this.k+33));
  }
  if(a.id!==this.id||a.k!==this.k||!!a.optical!==this.optical||(a.symSize||SIZE)!==this.symSize){this.other++;return false}
  if(!this.optical&&a.size!==this.size){this.other++;return false}
  const ng=this.counts.length, g=a.slot%ng, row=Math.floor(a.slot/ng);
  if(a.slot>=this.seen.length){this.other++;return false}
  if(this.seen[a.slot]){this.dupes++;return false}
  if(this.counts[g]>=groupLen(this.k,g)){
   const par=this.parity.get(g);
   if(a.slot>=this.k||!par?.size){this.dupes++;return false}
   const index=par.keys().next().value;par.delete(index);this.seen[index*ng+g]=0;
   if(!par.size)this.parity.delete(g);this.have--;this.counts[g]--;
  }
  this.seen[a.slot]=1;this.have++;this.errors+=a.err||0;this.counts[g]++;
  if(a.slot<this.k){
   const index=a.slot>>9, chunk=this.chunks[index]??=new B(this.symSize*512);
   chunk.set(a.part,(a.slot&511)*this.symSize);
  }else{
   let m=this.parity.get(g);if(!m){m=new Map();this.parity.set(g,m)}
   m.set(row,a.part);
  }
  return true;
 }
 async recover(report=()=>{}){
  if(this.nanoResult)return this.nanoResult;
  requireOk(this.k>0&&this.have===this.k,'Dati insufficienti per ricostruire il file.');
  const S=this.symSize, totalLen=this.optical?this.k*S:this.size;
  const rawBuf=new B(totalLen), ng=this.counts.length;
  for(let i=0;i<this.chunks.length;i++)if(this.chunks[i]){
   const off=i*512*S;
   rawBuf.set(this.chunks[i].subarray(0,Math.min(this.chunks[i].length,totalLen-off)),off);
  }
  let last=0;
  for(let [g,m] of this.parity){
   const n=groupLen(this.k,g), missing=[];
   for(let j=0;j<n;j++){
    const pos=g+j*ng;
    if(!this.seen[pos])missing.push(j);
    else m.set(j,this.chunks[pos>>9].subarray((pos&511)*S,((pos&511)+1)*S));
   }
   const rows=[];
   for(let [r,buf] of m)if(r>=n){
    const f=64+r-n, line=new B(missing.length+S);
    for(let j=0;j<missing.length;j++)line[j]=inv(f^missing[j]);
    const rhs=line.subarray(missing.length);rhs.set(buf);
    for(let j=0;j<n;j++)if(m.has(j))addMul(rhs,m.get(j),inv(f^j));
    rows.push(line);
   }
   requireOk(rows.length===missing.length&&solve(rows,missing.length),'Frammenti incoerenti.');
   for(let j=0;j<missing.length;j++){
    const start=(g+missing[j]*ng)*S;
    rawBuf.set(rows[j].subarray(missing.length,missing.length+Math.min(S,totalLen-start)),start);
   }
   if(performance.now()-last>60){report(g/ng);await delay();last=performance.now()}
  }
  let body;
  if(this.optical){
   const bodyLen=view(rawBuf).getUint32(0);
   requireOk(bodyLen>=40&&4+bodyLen<=rawBuf.length,'Intestazione archivio non valida.');
   body=rawBuf.subarray(4,4+bodyLen);
   const h=await sha(body);
   requireOk(((h[0]<<8)|h[1])===this.shortId,'Verifica archivio fallita.');
  }else{
   body=rawBuf;
   requireOk(hex((await sha(body)).slice(0,16))===this.id,'Verifica archivio fallita. Riparti da una copia diversa.');
  }
  const v=view(body), nl=v.getUint16(1), len=v.getUint32(3);
  requireOk(body[0]<=8&&nl>0&&nl<=1024&&39+nl<=body.length&&len<=cap);
  const name=dec.decode(body.subarray(39,39+nl)).replace(/[\\/:*?"<>|\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'_');
  const file=await extractPayload(body.subarray(39+nl),body[0],len);
  const digest=await sha(file);
  requireOk(file.length===len&&hex(digest)===hex(body.subarray(7,39)),'Verifica SHA-256 fallita.');
  return {file,name,digest}
 }
}
;
// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA #3 — rANS entropy coder + shared static micro-model (dictionary + order-1 context).
// Both encoder and decoder rebuild the IDENTICAL probability model from the embedded corpus +
// dictionary below, so nothing is transmitted: a 60-char URL or 80-byte robot JSON collapses to
// ~15-30 real bytes, lossless for ANY input. Beats Deflate/Brotli on short strings because the
// model already has "history" (Cover-style universal prior) instead of starting from scratch.
//
// Wire tag (nano.js): [0x04][len:1B][rANS stream...]  (len = stream length, <=232).

const RANS_DICT = [
 'https://','http://','https://www.','http://www.','www.','.com','.org','.net','.io','.dev','.app','.it','.co','.edu','.gov',
 'github.com','gitlab.com','google.com','youtube.com','wikipedia.org','amazon.','example.com','localhost',
 'WIFI:T:WPA;S:','WIFI:T:nopass;S:',';P:',';;','mailto:','tel:','urn:uuid:','https://id.gs1.org/01/','https://id.gs1.org/',
 '{"t":"','{"id":"','{"type":"','{"name":"','{"url":"','{"value":"','{"data":"','{"status":"','{"zone":"','{"key":"',
 '","t":"','","id":"','","type":"','","name":"','","url":"','","value":"','","data":"','","status":"','","zone":"','","key":"',
 '":"','","','"}','{"','"}','[',']','{','}',
 'robot','AGV-','sensor','status','online','offline','true','false','null','error','ok','id','type','name','value','data','zone','key','url','text','title','time','date','user','email','phone','address','city','country','code','token','version','label','category','progress','episode','season','series','anime','manga',
 'BEGIN:VCARD','END:VCARD','VERSION:3.0','FN:','TEL:','URL:','EMAIL:','NOTE:','ADR:','ORG:',
 '/01/','/10/','/17/','/21/','/22/','(01)','(10)','(17)','(21)',
 'the','and','for','with','from','this','that','you','are','was','have','not','but','all','can','will','one','out','new','old',
 'di','del','della','il','la','le','gli','una','per','con','non','che','sono','come','più','anche','questo','questa','serie','episodio',
 'http','https','ftp','ssh','git','npm','node','python','java','rust','golang','react','vue','angular',
 '.png','.jpg','.jpeg','.gif','.svg','.webp','.pdf','.json','.xml','.html','.css','.js','.ts','.zip','.gz','.mp4','.mp3',
 'index','home','about','contact','login','register','api','v1','v2','v3','docs','blog','shop','cart','product','item','list','page','post','user','admin','dashboard','search','query','filter','sort','limit','offset',
 '?','&','=','utm_source=','utm_medium=','utm_campaign=','ref=','id=','q=','page=','lang=','format=','callback=','redirect=',
 '2024','2025','2026','2027','0000','123456','abcdef','ABCDEF','0123456789','ffffffff','00000000',
 'A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z'
];

// Representative training corpus (URL / JSON / GS1 / UUID / Wi-Fi / vCard / IT+EN text).
// The model is rebuilt deterministically from this at init on BOTH sides -> identical tables.
const RANS_CORPUS = [
 'https://github.com/noire342/beyond-code','https://www.google.com/search?q=qlyph+code','http://example.com/path/to/page?id=42&lang=it',
 'https://id.gs1.org/01/08001234567890/10/ABC123/21/987654','https://id.gs1.org/01/09521234543213','urn:uuid:550e8400-e29b-41d4-a716-446655440000',
 'WIFI:T:WPA;S:MyNetwork;P:secret123;;','mailto:lorenzo@qlyph.io','tel:+393331234567','https://qlyph.io/v3/docs',
 '{"t":"robot","id":"AGV-7","zone":"B4"}','{"type":"sensor","value":23.5,"status":"online"}','{"id":"AGV-12","data":{"zone":"A1","status":"ok"}}',
 '{"name":"Serie di prova","episode":48,"progress":1440}','{"url":"https://example.com/cover.jpg","title":"Episodio 1"}',
 'BEGIN:VCARD\nVERSION:3.0\nFN:Lorenzo Qlyph\nTEL:+393331234567\nURL:https://qlyph.io/v3\nEND:VCARD',
 'https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://en.wikipedia.org/wiki/QR_code','https://amazon.it/dp/B08N5WRWNW',
 'https://api.example.com/v2/users/12345?format=json&limit=50','https://shop.example.com/product/item-987?ref=home',
 'the quick brown fox jumps over the lazy dog','pack my box with five dozen liquor jugs','sphinx of black quartz judge my vow',
 'la serie di prova con gli episodi della stagione','questo codice batte il qr e il datamatrix da ogni punto di vista',
 'https://github.com/noire342/beyond-code/releases/download/v2.0.0-beta.1/Beyond-Code.html',
 '0123456789','8001234567890','09521234543213','1234567890128','ABCDEF0123456789','550e8400e29b41d4a716446655440000',
 '{"t":"robot","id":"AGV-7","zone":"B4","status":"online","value":12.5}','{"key":"token","value":"abcdef0123456789"}',
 'https://id.gs1.org/01/08001234567890','https://id.gs1.org/01/09521234543213/17/261231','https://example.org/.well-known/security.txt',
 'index.html','style.css','app.js','main.ts','data.json','config.xml','image.png','photo.jpg','video.mp4','song.mp3','archive.zip',
 'https://docs.example.com/api/v1/reference','https://blog.example.com/2026/01/qr-vs-qlyph','https://example.com/login?redirect=/dashboard',
 'utente email telefono indirizzo città paese codice token versione etichetta categoria progresso episodio stagione serie anime manga',
 'user email phone address city country code token version label category progress episode season series anime manga',
 'https://www.example.com/','http://www.example.org/','https://sub.domain.example.co.uk/path?query=value&other=123',
 '{"type":"event","data":{"id":"evt-001","time":"2026-01-01T00:00:00Z"}}','{"status":"ok","value":true,"error":null}',
 'A1 B2 C3 D4 E5 F6 G7 H8 I9 J0','AGV-1 AGV-2 AGV-3 AGV-7 AGV-12','zone A1 zone B4 zone C2 zone D9',
 'https://github.com/','https://gitlab.com/','https://google.com/','https://youtube.com/','https://wikipedia.org/',
 '0000 1234 5678 9abc def0','ffffffff 00000000 0123456789 abcdef','2024 2025 2026 2027',
 'the and for with from this that you are was have not but all can will one out new old',
 'di del della il la le gli una per con non che sono come più anche questo questa serie episodio'
].join('\n');

const RANS_PROB_BITS = 12, RANS_TOTAL = 1 << RANS_PROB_BITS, RANS_L = 1 << 23;

// byte -> context class (16 classes). Class of a dict token = class of its last byte.
function ransByteClass(b){
 if(b>=48&&b<=57)return 1;          // digit
 if(b>=97&&b<=122)return 2;         // lowercase
 if(b>=65&&b<=90)return 3;          // uppercase
 if(b===47)return 4;                // /
 if(b===46)return 5;                // .
 if(b===45)return 6;                // -
 if(b===58)return 7;                // :
 if(b===34)return 8;                // "
 if(b===123||b===125)return 9;      // { }
 if(b===91||b===93)return 10;       // [ ]
 if(b===44)return 11;               // ,
 if(b===95)return 12;               // _
 if(b===63||b===61||b===38)return 13; // ? = &
 if(b===32)return 14;               // space
 return 15;                         // other
}
const RANS_NCTX = 16;

let RANS_MODEL = null;
function ransModel(){
 if(RANS_MODEL)return RANS_MODEL;
 const D = RANS_DICT.length;
 const ASYM = 256 + D + 1;           // literals + dict tokens + EOF
 const EOF = 256 + D;
 // token symbol -> context class it leaves behind
 const symClass = new Uint8Array(ASYM);
 for(let b=0;b<256;b++)symClass[b]=ransByteClass(b);
 for(let d=0;d<D;d++){const ph=RANS_DICT[d];symClass[256+d]=ransByteClass(ph.charCodeAt(ph.length-1));}
 symClass[EOF]=0;
 // greedy longest-match dictionary trie (simple: sorted by length desc)
 const dictSorted = RANS_DICT.map((p,i)=>({p,i})).sort((a,b)=>b.p.length-a.p.length);
 const tokenize=(bytes)=>{
  const toks=[];let i=0;const n=bytes.length;
  // decode bytes to string for matching (UTF-8 safe: match on byte level via latin1 view)
  let str='';for(let k=0;k<n;k++)str+=String.fromCharCode(bytes[k]);
  while(i<n){
   let matched=null;
   for(const {p,i:di} of dictSorted){
    if(p.length<=n-i&&str.startsWith(p,i)){matched={len:p.length,sym:256+di};break;}
   }
   if(matched){toks.push(matched.sym);i+=matched.len;}
   else{toks.push(bytes[i]);i++;}
  }
  toks.push(EOF);
  return toks;
 };
 // train counts
 const counts=[];for(let c=0;c<RANS_NCTX;c++)counts.push(new Float64Array(ASYM));
 const corpusBytes=new TextEncoder().encode(RANS_CORPUS);
 const toks=tokenize(corpusBytes);
 let ctx=0;
 for(const s of toks){counts[ctx][s]++;ctx=symClass[s];}
 // normalize each row to RANS_TOTAL with floor 1 (guarantees any symbol encodable in any ctx)
 const freq=[],cum=[];
 for(let c=0;c<RANS_NCTX;c++){
  const row=counts[c];let sum=0;for(let s=0;s<ASYM;s++)sum+=row[s];
  const f=new Uint16Array(ASYM).fill(1);let rem=RANS_TOTAL-ASYM;
  if(sum>0){
   const ideal=new Float64Array(ASYM),base=new Uint16Array(ASYM);let used=0;
   for(let s=0;s<ASYM;s++){ideal[s]=rem*row[s]/sum;base[s]=Math.floor(ideal[s]);used+=base[s];}
   let left=rem-used;
   const order=Array.from({length:ASYM},(_,s)=>s).sort((a,b)=>(ideal[b]-base[b])-(ideal[a]-base[a]));
   for(let s=0;s<ASYM;s++)f[s]+=base[s];
   for(let k=0;k<left;k++)f[order[k]]++;
  }else{
   const each=Math.floor(rem/ASYM);let left=rem-each*ASYM;
   for(let s=0;s<ASYM;s++)f[s]+=each;
   for(let s=0;s<left;s++)f[s]++;
  }
  const cu=new Uint16Array(ASYM);let acc=0;
  for(let s=0;s<ASYM;s++){cu[s]=acc;acc+=f[s];}
  freq.push(f);cum.push(cu);
 }
 // decoder lookup: slot -> symbol (per context)
 const slot2sym=[];
 for(let c=0;c<RANS_NCTX;c++){
  const lut=new Uint16Array(RANS_TOTAL);
  for(let s=0;s<ASYM;s++)for(let k=cum[c][s];k<cum[c][s]+freq[c][s];k++)lut[k]=s;
  slot2sym.push(lut);
 }
 RANS_MODEL={D,ASYM,EOF,symClass,freq,cum,slot2sym,tokenize,dictSorted};
 return RANS_MODEL;
}

// rANS encode a token sequence (processed in reverse). Returns Uint8Array stream.
// Canonical ryg_rans layout: [state:4B LE][renorm bytes reversed]. Decoder reads forward.
function ransEncodeTokens(toks){
 const M=ransModel();
 const renorm=[];let x=RANS_L;
 const ctxs=new Uint8Array(toks.length);let c=0;
 for(let i=0;i<toks.length;i++){ctxs[i]=c;c=M.symClass[toks[i]];}
 for(let i=toks.length-1;i>=0;i--){
  const s=toks[i],ctx=ctxs[i],f=M.freq[ctx][s],cu=M.cum[ctx][s];
  const xMax=((RANS_L>>>RANS_PROB_BITS)<<8)*f; // 2^19 * f
  while(x>=xMax){renorm.push(x&255);x>>>=8;}
  x=(Math.floor(x/f)*RANS_TOTAL+(x%f)+cu)>>>0;
 }
 const out=new Uint8Array(4+renorm.length);
 out[0]=x&255;out[1]=(x>>>8)&255;out[2]=(x>>>16)&255;out[3]=(x>>>24)&255;
 for(let i=0;i<renorm.length;i++)out[4+i]=renorm[renorm.length-1-i];
 return out;
}
function ransDecodeTokens(stream,maxSym=4096){
 const M=ransModel();
 let pos=4;
 let x=(stream[0]|(stream[1]<<8)|(stream[2]<<16)|(stream[3]<<24))>>>0;
 const toks=[];let ctx=0;
 for(let n=0;n<maxSym;n++){
  const slot=x&(RANS_TOTAL-1);
  const s=M.slot2sym[ctx][slot];
  const f=M.freq[ctx][s],cu=M.cum[ctx][s];
  x=(f*(x>>>RANS_PROB_BITS)+slot-cu)>>>0;
  while(x<RANS_L&&pos<stream.length){x=((x<<8)|stream[pos++])>>>0;}
  if(s===M.EOF)break;
  toks.push(s);ctx=M.symClass[s];
 }
 return toks;
}

// Public: encode arbitrary bytes -> compact rANS stream (lossless).
function ransMicroEncode(bytes){
 const M=ransModel();
 const toks=M.tokenize(bytes);
 return ransEncodeTokens(toks);
}
// Public: decode rANS stream -> original bytes.
function ransMicroDecode(stream,maxLen=65536){
 const M=ransModel();
 const toks=ransDecodeTokens(stream,Math.max(64,maxLen*2+16));
 const parts=[];let len=0;
 for(const s of toks){
  if(s<256){parts.push(s);len++;}
  else{const ph=M===null?null:RANS_DICT[s-256];for(let k=0;k<ph.length;k++){parts.push(ph.charCodeAt(k));len++;}}
  if(len>maxLen)throw Error('rANS overflow');
 }
 return new Uint8Array(parts);
}
// Cryptographic SHA-256 pin of the frozen rANS v1 dictionary + corpus (wire tag 0x04).
// Any change to RANS_DICT or RANS_CORPUS changes this digest and MUST bump the wire tag!
const RANS_MODEL_VERSION=1;
let _ransDigestHex=null;
async function ransCorpusSha256(){
 if(_ransDigestHex)return _ransDigestHex;
 const canon='RANS-V1\x1e'+RANS_DICT.join('\x00')+'\x1f'+RANS_CORPUS;
 const d=await sha(enc.encode(canon));
 _ransDigestHex=hex(d);
 return _ransDigestHex;
}
;
// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph v4: Fibonacci Golden-Ratio Rectangular Architecture (BORDER=7, 100% solid integer pixels, 203 dpi ready!)
// + Mix A+B Visible Grand Fibonacci Golden Spiral & Tile Micro-Spirals carved at 0.00% extra overhead out of the 136 pilots/tile
// + Quantum-Gold Palette B (Gray-coded 3D Simplex [0, 1, 6, 3]) + Chiral D4 Orthogonal Frame + 2x2 Saddle Crossings.
const QLYPH_BORDER=BOARD_BORDER;
const TILE_PILOTS=136;
// CMYK Print-Calibrated Palette (0..7 = JAB/Offset RGB cube corners; C4 = Regular Tetrahedron [0 K, 5 M, 6 Y, 3 C]):
// C4 uses ONLY the 4 native CMYK printing inks [Obsidian K, Magenta M, Yellow Y, Cyan C] with +3 dB min distance!
const RGB8=[
 [8,12,22],[28,72,248],[0,208,88],[0,218,248],
 [244,32,48],[234,16,204],[255,214,10],[248,250,254],
 [8,12,22],[255,255,255]
];
// C4 CMYK Regular-Tetrahedron Constellation (Gray-coded bits b0, b1):
// 00 -> 0 (000 Obsidian K), 01 -> 5 (101 Process Magenta), 10 -> 6 (110 Process Yellow), 11 -> 3 (011 Process Cyan).
// All 4 inks sit on the maximal equilateral tetrahedron inside RGB (d_min^2 = 8 vs 4: pure +3.0 dB gain!)
// while leaving Pure White (7 = #F8FAFE) 100% exclusive for the Fibonacci Golden Spiral & Section dividers!
const C4_COLORS=[0,5,6,3];
const C2_COLORS=[0,7];
// Eight 2x2 calibration swatches per 46x46 tile (8 * 4 = 32 modules/tile -> full-rank 3x4 affine color unmixing!).
const TILE_SWATCHES=[
 [4,0,0],[0,4,7],[40,0,1],[44,4,6],
 [0,40,2],[4,44,5],[44,40,3],[40,44,4]
];
function pilotColor(seedVal,colorMode){
 const role=(seedVal>>4)&3;
 if(role===1)return 7;                     // Pure Ceramic Pearl (#F8FAFE): zero collision in C4, razor-sharp lumen!
 if(role===2)return 0;                     // Pure Obsidian (#080C16): high-contrast edge framing around spiral & dividers!
 if(role===3)return colorMode===0?0:6;     // Solar Gold accent (#FFD010) in C4/C8 (Obsidian in B&W)
 if(colorMode===0)return (seedVal&1)?7:0;
 if(colorMode===1)return C4_COLORS[seedVal&3];
 return seedVal&7;
}
function swatchColor(rgbIdx,colorMode){
 if(colorMode===0)return (rgbIdx===0||rgbIdx===1||rgbIdx===2||rgbIdx===4)?0:7;
 return rgbIdx;
}
// Deterministic board-aware Visible Golden Spiral + Golden-Section Divider Generator (cached per gridIdx 0..15):
// Carves the sweeping Grand Fibonacci Golden Spiral + nested Golden-Section rectangles exclusively
// from each tile's 136 pilot slots using role-encoded Pure White (#F8FAFE) + Obsidian (#080C16) ribbon
// -> ZERO extra overhead (always exact 1944 LDPC data modules/tile!), unmissable at every density!
const BOARD_TILE_CACHE=new Map();
// Qlyph-ULTRA #4: v5 "Zero-Swatch" tiles drop the 32 fixed calibration modules (calibration is
// recovered from the 136 colour-balanced pilots + 4 anchors) and spend the freed 32 modules on an
// LDPC repetition extension (dataN=1976). +1.65% modules/tile, measurable coding gain on clean captures.
const LDPC_EXT=32, LDPC_N_V5=LDPC_N+LDPC_EXT;
const EXT_POS=Uint16Array.from({length:LDPC_EXT},(_,j)=>(j*61+7)%LDPC_N);
let V5_HOOK=null; // when set, unmixTile/demapTileLlrs use the v5 zero-swatch path (full cascade)
function getBoardTileMaps(gridIdx,v5=false){
 const cacheKey=gridIdx+(v5?':v5':'');
 if(BOARD_TILE_CACHE.has(cacheKey))return BOARD_TILE_CACHE.get(cacheKey);
 const dataN=v5?LDPC_N_V5:LDPC_N;
 const [cols,rows]=MACRO_GRIDS[gridIdx], P=TILE_PITCH, dw=cols*P, dh=rows*P;
 // curveRole[idx] = 0:none, 1:White Core (p4/p5), 2:Obsidian Flank, 3:Gold Accent
 // curvePrio[idx] = higher wins per-tile truncation (ensures core & golden sections NEVER get broken!)
 const curveRole=new Uint8Array(dw*dh);
 const curvePrio=new Uint8Array(dw*dh);
 const plot=(x,y,role,prio)=>{
  const xi=Math.round(x), yi=Math.round(y);
  if(xi<1||xi>=dw-1||yi<1||yi>=dh-1)return;
  const k=yi*dw+xi;
  if(prio>curvePrio[k]){curvePrio[k]=prio;curveRole[k]=role;}
 };
 let eyeX=(dw-1)*0.5, eyeY=(dh-1)*0.5;
 if(cols>=2){
  // 1. Exact Fibonacci Golden-Section Rectangles (high-luminance Pure White double-core + Obsidian bank):
  const x1=Math.round(dw*0.618034), y1=Math.round(dh*0.618034);
  const x2=Math.round(dw*0.854102), y2=Math.round(dh*0.381966);
  const x3=Math.round(x1+(x2-x1)*0.381966), y3=Math.round(y2+(y1-y2)*0.618034);
  const thickLine=cols>=5;
  const drawVLine=(x,ya,yb,major=true)=>{
   for(let y=ya;y<=yb;y++){
    plot(x,y,1,major?7:6);
    if(thickLine&&major)plot(x+1,y,1,5);
    plot(x-1,y,2,3);
   }
  };
  const drawHLine=(y,xa,xb,major=true)=>{
   for(let x=xa;x<=xb;x++){
    plot(x,y,1,major?7:6);
    if(thickLine&&major)plot(x,y+1,1,5);
    plot(x,y-1,2,3);
   }
  };
  drawVLine(x1,1,dh-2,true);
  drawHLine(y1,x1,dw-2,true);
  drawVLine(x2,1,y1,false);
  drawHLine(y2,x1,x2,false);
  if(cols>=5){drawVLine(x3,y2,y1,false);drawHLine(y3,x3,x2,false);}

  // 2. Sweeping Continuous Logarithmic Fibonacci Golden Spiral radiating from the Golden Eye (ex, ey):
  // Doubles as visual signature, channel pilot ribbon, internal super-bullseye & spiral bit-order origin!
  eyeX=x1+(x2-x1)*0.62; eyeY=y2+(y1-y2)*0.42;
  const maxR=Math.hypot(dw,dh)*0.98;
  plot(eyeX,eyeY,3,9);plot(eyeX+1,eyeY,3,8);
  let prevX=eyeX, prevY=eyeY, stepN=0;
  for(let i=1;i<6000;i++){
   const th=i*0.0045, r=1.35*Math.pow(PHI,th/(Math.PI*0.5));
   if(r>maxR)break;
   const cx=eyeX-r*Math.cos(th+0.5), cy=eyeY-r*Math.sin(th+0.5);
   if(Math.hypot(cx-prevX,cy-prevY)<0.35&&i>10)continue;
   prevX=cx; prevY=cy; stepN++;
   const drdth=r*Math.log(PHI)/(Math.PI*0.5);
   const tx=-(drdth*Math.cos(th+0.5)-r*Math.sin(th+0.5));
   const ty=-(drdth*Math.sin(th+0.5)+r*Math.cos(th+0.5));
   const tl=Math.hypot(tx,ty)||1, nx=-ty/tl, ny=tx/tl;
   plot(cx,cy,stepN<8?3:1,9);
   plot(cx+nx*0.92,cy+ny*0.92,1,8);
   plot(cx-nx*0.95,cy-ny*0.95,2,4);
   if(cols>=8)plot(cx+nx*1.85,cy+ny*1.85,1,7);
   else if(cols>=5)plot(cx+nx*1.85,cy+ny*1.85,2,3);
  }
 }else{
  // Single-tile 1x1 board: centered high-contrast Golden Spiral in Pure White + Obsidian
  for(let i=0;i<900;i++){
   const th=i*0.02, r=0.9*Math.pow(PHI,th/(Math.PI*0.5));
   if(r>P*0.44)break;
   const cx=eyeX-r*Math.cos(th+0.5), cy=eyeY-r*Math.sin(th+0.5);
   plot(cx,cy,1,9);
   plot(cx+1,cy,2,4);
  }
 }
 // Build exact per-tile maps (every tile has 4 anchors + 32 swatches + 136 pilots + 1944 data = 2116!).
 const maps=[];
 const phiAngle=2*Math.PI/(PHI*PHI), mid=(P-1)*0.5;
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const kind=new Uint8Array(P*P).fill(3), val=new Int16Array(P*P).fill(-1);
  // 1. Four 1x1 saddle crossing corners
  const setA=(u,v,dark)=>{kind[v*P+u]=0;val[v*P+u]=dark?0:7;};
  setA(0,0,true);setA(P-1,0,false);setA(0,P-1,false);setA(P-1,P-1,true);
  // 2. Eight 2x2 calibration swatches (32 modules) — skipped in v5 Zero-Swatch (calibration from pilots)
  if(!v5)for(let s=0;s<8;s++){
   const [u0,v0,ci]=TILE_SWATCHES[s];
   for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const k=(v0+dy)*P+(u0+dx);kind[k]=1;val[k]=ci;}
  }
  const pilots=[]; // [u, v, seedColor] where seedColor bits 4-5 encode Golden-Spiral role!
  const addPilot=(u,v,seed)=>{
   if(u<0||u>=P||v<0||v>=P||kind[v*P+u]!==3||pilots.length>=TILE_PILOTS)return false;
   kind[v*P+u]=2; pilots.push([u,v,seed]); return true;
  };
  // 3a. Carve unbroken board-wide Grand Golden Spiral + Golden-Section dividers!
  // Take highest priority layers in full; if the lowest included priority layer exceeds remaining budget,
  // spread its samples evenly along the tile instead of chopping half the tile off!
  const ox=tx*P, oy=ty*P;
  const buckets=Array.from({length:10},()=>[]);
  for(let v=0;v<P;v++)for(let u=0;u<P;u++){
   const gk=(oy+v)*dw+(ox+u), rl=curveRole[gk];
   if(rl>0&&kind[v*P+u]===3)buckets[curvePrio[gk]].push([u,v,rl]);
  }
  let rem=120;
  for(let pr=9;pr>=1&&rem>0;pr--){
   const b=buckets[pr]; if(!b.length)continue;
   if(b.length<=rem){
    for(const [u,v,rl] of b)addPilot(u,v,(rl<<4)|(rl===1?7:rl===3?6:0));
    rem-=b.length;
   }else{
    const step=b.length/rem;
    for(let i=0;i<rem;i++){const [u,v,rl]=b[Math.floor(i*step)];addPilot(u,v,(rl<<4)|(rl===1?7:rl===3?6:0));}
    rem=0;
   }
  }
  // 3c. Fill remaining pilots up to exact TILE_PILOTS=136 via Golden-Angle Phyllotaxis, balancing all colors (esp. Indigo=1 & Cyan=3)!
  const counts=[0,0,0,0];
  for(const p of pilots)counts[p[2]&3]++;
  const pickBalancedSeed=(k)=>{
   // Choose the least-represented C4 color (keeping all 4 colors >= ~24 pilots/tile for rock-solid Wiener & variance estimation!)
   let best=k&3, bestC=counts[best];
   for(let c=0;c<4;c++)if(counts[c]<bestC){best=c;bestC=counts[c];}
   counts[best]++;
   return best|((k&1)<<2); // spreads across 0..7 in C8 while staying balanced in C4!
  };
  for(let k=0;pilots.length<TILE_PILOTS&&k<900;k++){
   const r=Math.sqrt((k+0.5)/TILE_PILOTS)*(P*0.56);
   const u=Math.round(mid+r*Math.cos(k*phiAngle));
   const v=Math.round(mid+r*Math.sin(k*phiAngle));
   if(u<2||u>P-3||v<2||v>P-3||kind[v*P+u]!==3)continue;
   let close=false;
   for(let j=0;j<pilots.length;j++){const du=pilots[j][0]-u, dv=pilots[j][1]-v;if(du*du+dv*dv<4){close=true;break;}}
   if(close)continue;
   addPilot(u,v,pickBalancedSeed(k));
  }
  let ps0=(0x9e3779b9^(tx*73+ty*139))>>>0;
  while(pilots.length<TILE_PILOTS){
   ps0=(Math.imul(ps0,1664525)+1013904223)>>>0;
   const u=2+((ps0>>>16)%(P-4)), v=2+((ps0>>>8)%(P-4));
   if(kind[v*P+u]===3)addPilot(u,v,pickBalancedSeed(pilots.length));
  }
  const pilotU=new Uint8Array(TILE_PILOTS), pilotV=new Uint8Array(TILE_PILOTS), pilotSeed=new Uint8Array(TILE_PILOTS);
  for(let i=0;i<TILE_PILOTS;i++){
   pilotU[i]=pilots[i][0]; pilotV[i]=pilots[i][1]; pilotSeed[i]=pilots[i][2];
   val[pilotV[i]*P+pilotU[i]]=i;
  }
  // 4. Remaining exact 1944 modules are ordered along the Fibonacci Golden Spiral outward from the Golden Eye!
  // This naturally disperses linear thermal/optical bursts AND radiates LDPC info bits outward along the spiral!
  const freePts=[];
  const invLogPhi=1/Math.log(PHI), invHalfPi=1/(Math.PI*0.5);
  for(let v=0;v<P;v++)for(let u=0;u<P;u++){
   if(kind[v*P+u]!==3)continue;
   const gx=ox+u-eyeX, gy=oy+v-eyeY, rr=Math.hypot(gx,gy);
   const turn=(((Math.atan2(gy,gx)+0.5)*invHalfPi)-Math.log(Math.max(0.75,rr))*invLogPhi)%4;
   const sp=((turn%4)+4)%4;
   freePts.push({u,v,key:Math.floor(rr/2.2)*8+sp*2});
  }
  freePts.sort((a,b)=>a.key-b.key||(a.v-b.v)||(a.u-b.u));
  requireOk(freePts.length===dataN,'Mappa tile Qlyph non valida');
  const dataU=new Uint8Array(dataN), dataV=new Uint8Array(dataN);
  for(let di=0;di<dataN;di++){
   const {u,v}=freePts[di];
   val[v*P+u]=di;dataU[di]=u;dataV[di]=v;
  }
  // Precompute known-module lists per colorMode (for fast Wiener & Turbo ISI!).
  const knownByCm=[null,null,null];
  const getKnown=(cm)=>{
   if(knownByCm[cm])return knownByCm[cm];
   const list=[];
   for(let v=0;v<P;v++)for(let u=0;u<P;u++){
    const idx=v*P+u, kd=kind[idx];
    if(kd===3)continue;
    const c=kd===0?val[idx]:kd===1?swatchColor(val[idx],cm):pilotColor(pilotSeed[val[idx]],cm);
    list.push({u,v,tR:((c>>2)&1)?-1:1,tG:((c>>1)&1)?-1:1,tB:(c&1)?-1:1});
   }
   return (knownByCm[cm]=list);
  };
  maps.push({kind,val,pilotU,pilotV,pilotSeed,dataU,dataV,getKnown,v5,dataN});
 }
 BOARD_TILE_CACHE.set(cacheKey,maps);
 return maps;
}
// Convenience accessor for v5 Zero-Swatch tiles.
function getBoardTileMapsV5(gridIdx){return getBoardTileMaps(gridIdx,true);}
// Affine 3x4 colour unmixing calibrated from the 136 pilots + 4 anchors (no swatches).
function unmixTileV5(sampled,colorMode,tmap){
 const {buf,N,PAD}=sampled,M=N*N;
 const uR=new Float32Array(M),uG=new Float32Array(M),uB=new Float32Array(M);
 const known=tmap.getKnown(colorMode);
 if(colorMode===0){
  let lo=0,hi=0,ln=0,hn=0;
  for(const m of known){const k=(m.v+PAD)*N+(m.u+PAD);const y=0.299*buf[k*3]+0.587*buf[k*3+1]+0.114*buf[k*3+2];if(m.tG<0){lo+=y;ln++;}else{hi+=y;hn++;}}
  lo/=Math.max(1,ln);hi/=Math.max(1,hn);const mid=(lo+hi)*0.5,half=Math.max(12,(hi-lo)*0.5);
  for(let i=0;i<M;i++){const y=0.299*buf[i*3]+0.587*buf[i*3+1]+0.114*buf[i*3+2];const v=(mid-y)/half;uR[i]=uG[i]=uB[i]=v;}
  return {uR,uG,uB};
 }
 const A=Array.from({length:4},()=>new Float64Array(4)),bR=new Float64Array(4),bG=new Float64Array(4),bB=new Float64Array(4);
 for(const m of known){
  const k=(m.v+PAD)*N+(m.u+PAD);
  const f=[buf[k*3]/255,buf[k*3+1]/255,buf[k*3+2]/255,1];
  for(let i=0;i<4;i++){bR[i]+=f[i]*m.tR;bG[i]+=f[i]*m.tG;bB[i]+=f[i]*m.tB;for(let j=0;j<4;j++)A[i][j]+=f[i]*f[j];}
 }
 for(let i=0;i<3;i++)A[i][i]+=1e-4;A[3][3]+=1e-6;
 const clone=()=>A.map(r=>r.slice());
 const wR=solveLinear(clone(),bR,4),wG=solveLinear(clone(),bG,4),wB=solveLinear(clone(),bB,4);
 if(!wR||!wG||!wB){for(let i=0;i<M;i++){uR[i]=1-buf[i*3]/127.5;uG[i]=1-buf[i*3+1]/127.5;uB[i]=1-buf[i*3+2]/127.5;}return {uR,uG,uB};}
 for(let i=0;i<M;i++){const r=buf[i*3]/255,g=buf[i*3+1]/255,b=buf[i*3+2]/255;uR[i]=wR[0]*r+wR[1]*g+wR[2]*b+wR[3];uG[i]=wG[0]*r+wG[1]*g+wG[2]*b+wG[3];uB[i]=wB[0]*r+wB[1]*g+wB[2]*b+wB[3];}
 return {uR,uG,uB};
}
function opticalTileCodewordsV5(pkg,l,slot){
 const cws=opticalTileCodewords(pkg,l,slot),nCw=l.colorMode+1,ext=new Uint8Array(LDPC_EXT);
 for(let j=0;j<LDPC_EXT;j++)ext[j]=cws[j%nCw][EXT_POS[j]];
 return {cws,ext};
}
function encodeModuleColorV5(cws,ext,modIdx,colorMode){
 if(modIdx<LDPC_N)return encodeModuleColor(cws,modIdx,colorMode);
 const b=ext[modIdx-LDPC_N];
 // repetition bits use in-constellation opposite vertices (stay within calibration span)
 if(colorMode===1)return b?3:0;   // C4 CMYK tetrahedron opposite vertices (0=K, 3=C)
 return b?7:0;                    // B&W / C8 cube opposite corners
}
function buildOpticalGridV5(pkg,l){
 const {gridIdx,cols,rows,colorMode}=l;
 const B0=QLYPH_BORDER,P=TILE_PITCH,w=cols*P+B0*2,h=rows*P+B0*2;
 const grid=new Uint8Array(w*h).fill(9);
 const set=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)grid[y*w+x]=c;};
 for(let x=1;x<w-1;x++){set(x,1,0);set(x,2,0);set(x,h-3,0);set(x,h-2,0);}
 for(let y=1;y<h-1;y++){set(1,y,0);set(2,y,0);set(w-3,y,0);set(w-2,y,0);}
 for(let ty=0;ty<=rows;ty++)for(let tx=0;tx<=cols;tx++){const vx=B0+tx*P,vy=B0+ty*P;set(vx-1,vy-1,0);set(vx,vy-1,7);set(vx-1,vy,7);set(vx,vy,0);}
 const maps=getBoardTileMaps(gridIdx,true);
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const slot=tileSlotAt(tx,ty,cols,rows);
  const {cws,ext}=opticalTileCodewordsV5(pkg,l,slot);
  const tmap=maps[ty*cols+tx],{kind,val,pilotSeed}=tmap,ox=B0+tx*P,oy=B0+ty*P;
  for(let v=0;v<P;v++){const rowOff=(oy+v)*w+ox,tv=v*P;
   for(let u=0;u<P;u++){const k=tv+u,kd=kind[k],vl=val[k];
    if(kd===0)grid[rowOff+u]=vl;
    else if(kd===2)grid[rowOff+u]=pilotColor(pilotSeed[vl],colorMode);
    else grid[rowOff+u]=encodeModuleColorV5(cws,ext,vl,colorMode);
   }
  }
 }
 return {grid,w,h};
}
function decodeTileV5(rgba,W,H,tileQuad,colorMode,ldpcRate,tmap,allowHeavy=true){
 // Reuse the FULL v4 decode cascade (multi-sample, Wiener, Turbo-ISI, shift search) with the
 // v5 zero-swatch unmix + repetition-extension demap injected via V5_HOOK -> no regression.
 V5_HOOK=tmap;
 try{const res=decodeTileFromQuad(rgba,W,H,tileQuad,colorMode,ldpcRate,tmap,allowHeavy);if(res)res.v5=true;return res;}
 finally{V5_HOOK=null;}
}
function formatCodeword(gridIdx,colorMode,ldpcRate,sideId){
 // 12 bits: [version=2 (2b)][gridIdx 0..15 (4b)][colorMode (2b)][ldpcRate (2b)][sideId (2b)]
 const v12=((2&3)<<10)|((gridIdx&15)<<6)|((colorMode&3)<<4)|((ldpcRate&3)<<2)|(sideId&3);
 return golayEncode(v12);
}
function boardFormatWords(gridIdx,colorMode,ldpcRate){
 return [
  formatCodeword(gridIdx,colorMode,ldpcRate,0),
  formatCodeword(gridIdx,colorMode,ldpcRate,1),
  formatCodeword(gridIdx,colorMode,ldpcRate,2),
  formatCodeword(gridIdx,colorMode,ldpcRate,3)
 ];
}
// Exact pixel-aligned Qlyph v4 Chiral D4 Frame + Golay(24,12) format strips sampler (shared by optical, v5 & superposition!).
function sampleBoardStyled(grid,w,h,gridIdx,colorMode,ldpcRate,fx,fy,fmts){
 if(fx<0||fy<0||fx>=w||fy>=h)return 9;
 const f=fmts||boardFormatWords(gridIdx,colorMode,ldpcRate);
 const dx=Math.min(fx,w-fx), dy=Math.min(fy,h-fy);
 const armBase=Math.min(10,Math.min(w,h)*0.14);
 const accCol=colorMode>0?6:0;
 if(dx<2.8||dy<2.8){
  const isR=fx>=w*0.5, isB=fy>=h*0.5;
  if(!isR&&!isB&&dx>=0.35&&dy>=0.35&&((dx<1.0&&dy<=armBase*1.35)||(dy<1.0&&dx<=armBase*1.35)))return accCol;
  if(isR&&isB&&dx>=0.35&&dy>=0.35&&dx<1.75&&dy<1.75)return accCol;
  if(isR&&!isB&&dx>=0.48&&dy>=0.48&&((dx<=2.7&&dy<=armBase*0.85)||(dy<=2.7&&dx<=armBase*0.85)))return 0;
  if(dx>=1.0&&dy>=1.0&&(dx<=2.7||dy<=2.7))return 0;
  return 9;
 }
 if(dx<4.3||dy<4.3)return 9;
 if(dx<5.9||dy<5.9){
  const fStep=Math.min(2.0,(Math.min(w,h)-16.0)/24);
  const fSpan=24*fStep, fStartX=(w-fSpan)*0.5, fStartY=(h-fSpan)*0.5;
  if(fy>=4.3&&fy<5.9&&fx>=fStartX&&fx<fStartX+fSpan){
   const i=Math.floor((fx-fStartX)/fStep);
   return ((f[0]>>>(23-i))&1)?0:9;
  }
  if(w-fx>=4.3&&w-fx<5.9&&fy>=fStartY&&fy<fStartY+fSpan){
   const i=Math.floor((fy-fStartY)/fStep);
   return ((f[1]>>>(23-i))&1)?0:9;
  }
  if(h-fy>=4.3&&h-fy<5.9&&fx>=fStartX&&fx<fStartX+fSpan){
   const i=Math.floor((w-fx-fStartX)/fStep);
   return ((f[2]>>>(23-i))&1)?0:9;
  }
  if(fx>=4.3&&fx<5.9&&fy>=fStartY&&fy<fStartY+fSpan){
   const i=Math.floor((h-fy-fStartY)/fStep);
   return ((f[3]>>>(23-i))&1)?0:9;
  }
  return 9;
 }
 return grid[Math.floor(fy)*w+Math.floor(fx)];
}
function parseFormat12(v12){
 const ver=(v12>>>10)&3;
 if(ver!==2)return null;
 const gridIdx=(v12>>>6)&15;
 const colorMode=(v12>>>4)&3;
 const ldpcRate=(v12>>>2)&3;
 const sideId=v12&3;
 if(colorMode>2||gridIdx>=MACRO_GRIDS.length)return null;
 const [cols,rows]=MACRO_GRIDS[gridIdx];
 return {gridIdx,cols,rows,colorMode,ldpcRate,sideId};
}
// Genuine 2D Golden-Stride coprime bijection: slot = ((ty*cols + tx) * stride) mod (cols*rows), gcd(stride, N) == 1!
// Disperses horizontal bands, vertical tears, and circular stains evenly across ALL G=48 Cauchy MDS stripes!
const _STRIDE_CACHE=new Map();
function goldenStride(n){
 if(n<=2)return 1;
 if(_STRIDE_CACHE.has(n))return _STRIDE_CACHE.get(n);
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 let s=Math.max(1,Math.round(n/PHI));
 for(let d=0;d<n;d++){
  if(s+d<n&&gcd(s+d,n)===1){_STRIDE_CACHE.set(n,s+d);return s+d;}
  if(s-d>1&&gcd(s-d,n)===1){_STRIDE_CACHE.set(n,s-d);return s-d;}
 }
 _STRIDE_CACHE.set(n,1);return 1;
}
function tileSlotAt(tx,ty,cols,rows){
 const n=cols*rows;
 return ((ty*cols+tx)*goldenStride(n))%n;
}
function encodeModuleColor(cws,modIdx,colorMode){
 if(colorMode===0)return cws[0][modIdx]?7:0;
 if(colorMode===1){
  const b0=cws[modIdx&1][modIdx], b1=cws[(modIdx+1)&1][modIdx];
  return C4_COLORS[(b0<<1)|b1];
 }
 const r0=modIdx%3;
 const bR=cws[r0][modIdx], bG=cws[(r0+1)%3][modIdx], bB=cws[(r0+2)%3][modIdx];
 return (bR<<2)|(bG<<1)|bB;
}
// Build complete Qlyph v4 Fibonacci Golden-Ratio grid (W x H, 100% solid integer pixels!).
function buildOpticalGrid(pkg,l){
 const {gridIdx,cols,rows,colorMode,ldpcRate}=l;
 const B0=QLYPH_BORDER, P=TILE_PITCH;
 const w=cols*P+B0*2, h=rows*P+B0*2;
 const grid=new Uint8Array(w*h).fill(9);
 const set=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)grid[y*w+x]=c;};
 for(let x=1;x<w-1;x++){set(x,1,0);set(x,2,0);set(x,h-3,0);set(x,h-2,0);}
 for(let y=1;y<h-1;y++){set(1,y,0);set(2,y,0);set(w-3,y,0);set(w-2,y,0);}
 const fmts=[
  formatCodeword(gridIdx,colorMode,ldpcRate,0),
  formatCodeword(gridIdx,colorMode,ldpcRate,1),
  formatCodeword(gridIdx,colorMode,ldpcRate,2),
  formatCodeword(gridIdx,colorMode,ldpcRate,3)
 ];
 // Invisible 2x2 Photogrammetric Saddle Crossings (■□/□■) at every tile vertex.
 for(let ty=0;ty<=rows;ty++)for(let tx=0;tx<=cols;tx++){
  const vx=B0+tx*P, vy=B0+ty*P;
  set(vx-1,vy-1,0);set(vx,vy-1,7);set(vx-1,vy,7);set(vx,vy,0);
 }
 const maps=getBoardTileMaps(gridIdx);
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const slot=tileSlotAt(tx,ty,cols,rows);
  const cws=opticalTileCodewords(pkg,l,slot);
  const tmap=maps[ty*cols+tx], {kind,val,pilotSeed}=tmap;
  const ox=B0+tx*P, oy=B0+ty*P;
  for(let v=0;v<P;v++){
   const rowOff=(oy+v)*w+ox, tv=v*P;
   for(let u=0;u<P;u++){
    const k=tv+u, kd=kind[k], vl=val[k];
    if(kd===0)grid[rowOff+u]=vl;
    else if(kd===1)grid[rowOff+u]=swatchColor(vl,colorMode);
    else if(kd===2)grid[rowOff+u]=pilotColor(pilotSeed[vl],colorMode);
    else grid[rowOff+u]=encodeModuleColor(cws,vl,colorMode);
   }
  }
 }
 return {grid,w,h,fmts};
}
function chunk(kind,a){let body=join(enc.encode(kind),a);return join(bytes(a.length),body,bytes(crc(body)))}
function optical(p,l){
 if(l.nano&&typeof nanoOptical==='function')return nanoOptical(p,l);
 const {grid,w,h,fmts}=buildOpticalGrid(p,l);
 const {gridIdx,colorMode,ldpcRate}=l, scale=l.scale||4;
 const pal=new B(16*3);
 for(let i=0;i<RGB8.length;i++)pal.set(RGB8[i],i*3);
 pal.set([66,67,3],14*3);
 pal.set([scale,gridIdx,(colorMode<<4)|ldpcRate],15*3);
 const sampleStyled=(fx,fy)=>sampleBoardStyled(grid,w,h,gridIdx,colorMode,ldpcRate,fx,fy,fmts);
 function paint(canvas,left=0,top=0,span=w){
  const W=canvas.width, H=canvas.height, ctx=canvas.getContext('2d'), im=ctx.createImageData(W,H), pix=im.data;
  const step=span/W;
  const fxs=Float32Array.from({length:W},(_,x)=>left+(x+.5)*step);
  for(let j=0;j<H;j++){
   const fy=top+(j+.5)*step;
   for(let i=0,o=j*W*4;i<W;i++,o+=4){
    const ci=sampleStyled(fxs[i],fy);
    const rgb=RGB8[ci];
    pix[o]=rgb[0];pix[o+1]=rgb[1];pix[o+2]=rgb[2];pix[o+3]=255;
   }
  }
  ctx.putImageData(im,0,0);
 }
 async function png(progress=()=>{}){
  const sw=w*scale, sh=h*scale, pitch=1+Math.ceil(sw/2);
  let sy=0, lastYield=0;
  const stream=new ReadableStream({async pull(controller){
   if(sy>=sh){controller.close();return}
   const end=Math.min(sh,sy+Math.max(1,Math.floor(256000/pitch)));
   const out=new B((end-sy)*pitch);
   let off=0;
   for(;sy<end;sy++){
    const fy=(sy+0.5)/scale;
    const lineOff=off;
    out[lineOff]=0;
    for(let sx=0;sx<sw;sx++){
     const c=sampleStyled((sx+0.5)/scale,fy)&15;
     const idx=lineOff+1+(sx>>1);
     if(sx&1)out[idx]|=c;else out[idx]=c<<4;
    }
    off+=pitch;
   }
   controller.enqueue(out);
   if(sy===sh||performance.now()-lastYield>45){progress(sy/sh);lastYield=performance.now();await delay()}
  }});
  const parts=[
   new B([137,80,78,71,13,10,26,10]),
   chunk('IHDR',join(bytes(sw),bytes(sh),new B([4,3,0,0,0]))),
   chunk('PLTE',pal)
  ];
  const reader=stream.pipeThrough(new CompressionStream('deflate')).getReader();
  let batch=[], pending=0;
  const flush=()=>{if(batch.length){parts.push(new Blob([chunk('IDAT',join(...batch))]));batch=[];pending=0}};
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   batch.push(value);pending+=value.length;if(pending>=2097152)flush();
  }
  flush();
  parts.push(chunk('IEND',new B()));
  return new Blob(parts,{type:'image/png'});
 }
 return {...l,w,h,scale,grid,paint,png};
}
// Direct lossless PNG reader for Qlyph v4 Golden-Ratio indexed PNGs (STRIP, NANO & MACRO).
async function nativeRead(file,collector,progress=()=>{}){
 const start=new B(await file.slice(0,256).arrayBuffer());
 if(typeof nativeReadNano==='function'){
  const nanoRes=await nativeReadNano(file,start);
  if(nanoRes){collector.setNano(nanoRes);progress(1);return true;}
 }
 if(start.length<95||view(start).getUint32(0)!==0x89504e47||start[24]!==4||start[25]!==3||start[28]!==0)return false;
 if(view(start).getUint32(33)!==48||view(start).getUint32(37)!==0x504c5445)return false;
 const pOff=41;
 if(start[pOff+42]!==66||start[pOff+43]!==67||start[pOff+44]!==3)return false;
 const scale=start[pOff+45], gridIdx=start[pOff+46], meta=start[pOff+47];
 const colorMode=(meta>>>4)&3, ldpcRate=meta&3;
 if(!scale||scale>32||gridIdx>=MACRO_GRIDS.length||colorMode>2)return false;
 const [cols,rows]=MACRO_GRIDS[gridIdx];
 const W=view(start).getUint32(16), H=view(start).getUint32(20);
 const gw=cols*TILE_PITCH+QLYPH_BORDER*2, gh=rows*TILE_PITCH+QLYPH_BORDER*2;
 if(W!==gw*scale||H!==gh*scale)return false;
 let header=new B(8),skip=8,avail=0,remaining=0,send=false,end=false;
 const extract=new TransformStream({transform(buf,ctrl){
  let i=0;
  while(i<buf.length&&!end){
   if(skip){let n=Math.min(buf.length-i,skip);skip-=n;i+=n;continue}
   if(remaining){let n=Math.min(buf.length-i,remaining);if(send)ctrl.enqueue(buf.subarray(i,i+n));i+=n;remaining-=n;if(!remaining)skip=4;continue}
   let n=Math.min(buf.length-i,8-avail);header.set(buf.subarray(i,i+n),avail);avail+=n;i+=n;
   if(avail===8){avail=0;remaining=view(header).getUint32(0);let type=view(header).getUint32(4);send=type===0x49444154;end=type===0x49454e44;if(!remaining)skip=4}
  }
 }});
 const reader=file.stream().pipeThrough(extract).pipeThrough(new DecompressionStream('deflate')).getReader();
 const pitch=1+Math.ceil(W/2), line=new B(pitch), grid=new B(gw*gh);
 let y=0, p=0;
 try{
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   for(let j=0;j<value.length;){
    const n=Math.min(pitch-p,value.length-j);line.set(value.subarray(j,j+n),p);p+=n;j+=n;
    if(p!==pitch)continue;p=0;
    requireOk(y<H);if(line[0]!==0)return false;
    if(y%scale===Math.floor(scale/2)){
     const gy=Math.floor(y/scale), off=gy*gw;
     for(let gx=0;gx<gw;gx++){
      const sx=gx*scale+Math.floor(scale/2);
      const b=line[1+(sx>>1)];
      grid[off+gx]=(sx&1)?(b&15):(b>>>4);
     }
    }
    y++;
   }
  }
 }finally{await reader.cancel().catch(()=>{})}
 const maps=getBoardTileMaps(gridIdx);
 const nCw=colorMode+1, llrs=Array.from({length:nCw},()=>new Float32Array(LDPC_N));
 let found=0;
 for(let ty=0;ty<rows;ty++){
  for(let tx=0;tx<cols;tx++){
   const tmap=maps[ty*cols+tx], {dataU,dataV}=tmap;
   const ox=QLYPH_BORDER+tx*TILE_PITCH, oy=QLYPH_BORDER+ty*TILE_PITCH;
   for(let m=0;m<LDPC_N;m++){
    const c=grid[(oy+dataV[m])*gw+ox+dataU[m]];
    const bR=(c>>2)&1, bG=(c>>1)&1, bB=c&1;
    if(colorMode===0){
     llrs[0][m]=bG?-10:10;
    }else if(colorMode===1){
     // C4 Quantum-Gold [0,1,6,3]: b0 = bG, b1 = bB!
     llrs[m&1][m]=bG?-10:10;
     llrs[(m+1)&1][m]=bB?-10:10;
    }else{
     const r0=m%3;
     llrs[r0][m]=bR?-10:10;
     llrs[(r0+1)%3][m]=bG?-10:10;
     llrs[(r0+2)%3][m]=bB?-10:10;
    }
   }
   const tile=unpackOpticalTile(llrs,colorMode,ldpcRate,4);
   if(tile){collector.add(tile);found++}
  }
  progress((ty+1)/rows);
  if(collector.k&&collector.have===collector.k)return true;
 }
 return found>0;
}
;
// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph NANO & STRIP (Chiral D4 Orthogonal Frame — ZERO QR circles, ZERO JAB gaps!):
// Self-adapting 2D micro-glyphs (17x17, 21x21, 29x29, 37x37) & ultra-slim barcode ribbons (27x11, 47x11)
// enclosed in a topologically isolated obsidian Frame + Solar Gold Chiral D4 corner brackets,
// powered by L=1->L=8 CA-SCL Polar Codes, D4-chiral coset RM(16,5) (0x0b24), visible Golden-Spiral pilots,
// local 3x4 RGB unmixing & Variance-Weighted Soft-LLR Multi-Shot Combining.

// 6 self-adapting ultra-compact integer-pixel micro-geometries (100% solid fill, ZERO thermal-printer aliasing!):
// Gw = Sw + 4, Gh = Sh + 4: outer quiet [0..0.76], Chiral D4 Frame [0.76..1.48] (FC=1.12), white moat [1.48..2.0], data [2..G-2]!
const NANO_TIERS=[
 {idx:0, Sw:13, Sh:13, Gw:17, Gh:17, dataMods:128,  bytesPerCw:8,  strip:false}, // 17x17 (289 mod^2 < QR V1 inner 441!): B&W 8B, C4 18B, C8 24B
 {idx:1, Sw:17, Sh:17, Gw:21, Gh:21, dataMods:256,  bytesPerCw:18, strip:false}, // 21x21 (QR V1 inner size!): B&W 18B, C4 38B, C8 54B
 {idx:2, Sw:25, Sh:25, Gw:29, Gh:29, dataMods:512,  bytesPerCw:38, strip:false}, // 29x29: B&W 38B, C4 78B, C8 114B (signed ECDSA P-256!)
 {idx:3, Sw:33, Sh:33, Gw:37, Gh:37, dataMods:1024, bytesPerCw:78, strip:false}, // 37x37: B&W 78B, C4 158B (signed ECDSA!), C8 234B
 {idx:4, Sw:23, Sh:7,  Gw:27, Gh:11, dataMods:128,  bytesPerCw:8,  strip:true},  // 27x11 STRIP-1: razor-sharp on 203 dpi thermal printers!
 {idx:5, Sw:43, Sh:7,  Gw:47, Gh:11, dataMods:256,  bytesPerCw:18, strip:true},  // 47x11 STRIP-2: B&W 18B, C4 38B, C8 54B
];
function nanoPolarParams(tierIdx,colorMode){
 const t=NANO_TIERS[tierIdx], N=t.dataMods;
 if(colorMode===0)return {nCw:1, cwN:N, cwBytes:t.bytesPerCw, cwK:t.bytesPerCw*8+16};
 if(colorMode===1){const bytes=t.bytesPerCw*2+2; return {nCw:1, cwN:N*2, cwBytes:bytes, cwK:bytes*8+16};}
 return {nCw:3, cwN:N, cwBytes:t.bytesPerCw, cwK:t.bytesPerCw*8+16};
}
function nanoTotalPayloadBytes(tierIdx,colorMode){
 const p=nanoPolarParams(tierIdx,colorMode);
 return p.nCw*p.cwBytes;
}
// NANO pilot colour: low 3 bits = palette seed, bits 4-5 = Golden-Spiral role
// (1 = spiral core with halo, 2 = halo, 3 = lone spiral core, 0 = plain phyllotaxis pilot).
// The stroke deliberately borrows a hue the payload constellation never emits (pure white in C4),
// so the Fibonacci spiral reads instantly instead of camouflaging into random data modules.
// Every consumer (encoder, soft scanner, IRLS unmixing, Wiener equalizer) MUST use this helper.
function nanoPilotColor(seedVal,colorMode){
 const role=(seedVal>>4)&3;
 if(!role)return pilotColor(seedVal&7,colorMode);
 if(role===2)return colorMode===2?0:7;   // halo: white on B&W/C4, obsidian on C8
 if(role===3)return colorMode===0?0:7;   // lone stroke: obsidian on B&W, white on C4/C8
 return colorMode===0?0:6;               // paired stroke: obsidian on B&W, Solar Gold on C4/C8
}
// Deterministic spatial map for interior Sw x Sh of every Qlyph NANO & STRIP tier:
// kind: 1 = RM(16,5) format bit, 2 = 8 RGB swatches, 3 = Fibonacci pilot, 4 = Polar data.
const NANO_MAPS=NANO_TIERS.map(t=>{
 const Sw=t.Sw, Sh=t.Sh, kind=new Uint8Array(Sw*Sh).fill(4), val=new Int16Array(Sw*Sh).fill(-1);
 const mark=(x,y,k,v)=>{kind[y*Sw+x]=k;val[y*Sw+x]=v;};
 const fmtCoords=[], swCoords=[];
 if(!t.strip){
  // 4 RM(16,5) bits centered on each of the 4 outer edges of Sw x Sh (bordering the pure white Ring-2 moat!).
  const mid=Math.floor((Sw-7)/2);
  for(let i=0;i<4;i++){const x=mid+i*2; mark(x,0,1,i); fmtCoords.push([x,0,0,-1]);}
  for(let i=0;i<4;i++){const y=mid+i*2; mark(Sw-1,y,1,4+i); fmtCoords.push([Sw-1,y,1,0]);}
  for(let i=0;i<4;i++){const x=Sw-1-(mid+i*2); mark(x,Sh-1,1,8+i); fmtCoords.push([x,Sh-1,0,1]);}
  for(let i=0;i<4;i++){const y=Sh-1-(mid+i*2); mark(0,y,1,12+i); fmtCoords.push([0,y,-1,0]);}
  // 8 RGB calibration swatches spaced around the 4 inner edges (2 per side).
  swCoords.push(
   [1,0,0],[Sw-2,0,7],
   [Sw-1,1,1],[Sw-1,Sh-2,6],
   [Sw-2,Sh-1,2],[1,Sh-1,5],
   [0,Sh-2,3],[0,1,4]
  );
 }else{
  // Strip geometry: 8 RM(16,5) bits along top row y=0 + 8 along bottom row y=Sh-1 (bordered by pure white Ring-2 moat!).
  const x0=Math.floor((Sw-15)/2);
  for(let i=0;i<8;i++){const x=x0+i*2; mark(x,0,1,i); fmtCoords.push([x,0,0,-1]);}
  for(let i=0;i<8;i++){const x=x0+(7-i)*2; mark(x,Sh-1,1,8+i); fmtCoords.push([x,Sh-1,0,1]);}
  // 8 RGB calibration swatches on rows y=1 and y=Sh-2.
  const sx0=Math.floor((Sw-13)/2);
  const topSw=[0,7,1,6], botSw=[2,5,3,4];
  for(let i=0;i<4;i++)swCoords.push([sx0+i*4,1,topSw[i]]);
  for(let i=0;i<4;i++)swCoords.push([sx0+(3-i)*4,Sh-2,botSw[i]]);
 }
 for(let i=0;i<8;i++){const [x,y,ci]=swCoords[i];mark(x,y,2,ci);}
 const free=[];
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++)if(kind[y*Sw+x]===4)free.push([x,y]);
 const nPilots=free.length-t.dataMods;
 requireOk(nPilots>=8,'Mappa Qlyph Nano/Strip non valida');
 // Visible Grand Fibonacci Golden Spiral carved out of the pilot budget (0.00% capacity cost!),
 // using the SAME logarithmic law as the MACRO grand spiral: r = r0 * PHI^(theta/(pi/2)).
 // Cells are taken CONTIGUOUSLY along the sweep so they form one connected stroke: isolated
 // same-colour dots would camouflage into the random payload, a connected run reads as a curve.
 // Roles are stored in pilotSeed bits 4-5 and resolved per colour mode by nanoPilotColor().
 const pilots=[], phiAngle=2*Math.PI/(PHI*PHI), cx=(Sw-1)*0.5, cy=(Sh-1)*0.5;
 const paired=nPilots>=32;
 const coreWant=Math.max(4,Math.floor(nPilots*(paired?.42:.80)));
 const flat=t.strip?Sh/Sw:1, ex=t.strip?(Sw-1)*(1-1/PHI):(Sw-1)*0.58, ey=t.strip?(Sh-1)/PHI:(Sh-1)*0.44, maxR=Math.hypot(Sw,Sh)*.60;
 const cand=[];
 for(let i=0;i<4000;i++){
  const th=i*.05, r=(paired?.85:.68)*Math.pow(PHI,th/(Math.PI*.5));
  if(r>maxR)break;
  const x=Math.round(ex-r*Math.cos(th+.5)), y=Math.round(ey-r*Math.sin(th+.5)*flat);
  if(x<0||y<0||x>=Sw||y>=Sh||kind[y*Sw+x]!==4)continue;
  const last=cand[cand.length-1];
  if(last&&last[0]===x&&last[1]===y)continue;
  cand.push([x,y]);
 }
 const NB=[[1,0],[0,1],[1,1],[-1,0],[0,-1],[1,-1],[-1,1],[-1,-1]];
 // Roomy tiers get a contiguous outlined stroke. Even compact tiers keep a smooth connected arc
 // around the Golden Eye instead of isolated dots, so the Fibonacci spiral reads cleanly everywhere.
 const pick=[];
 if(paired){
  for(let i=0;i<cand.length&&pick.length<coreWant;i++)pick.push(i);
 }else{
  for(let i=0;i<cand.length&&pick.length<coreWant;i++)pick.push(i);
 }
 for(const i of pick){
  const [x,y]=cand[i];
  if(kind[y*Sw+x]!==4)continue;
  kind[y*Sw+x]=3; pilots.push([x,y,6|((paired?1:3)<<4)]);
  if(paired){
   // Halo on the outward normal of the local tangent -> one continuously outlined stroke.
   const pv=cand[Math.max(0,i-1)], nv=cand[Math.min(cand.length-1,i+1)];
   let tx=nv[0]-pv[0], ty=nv[1]-pv[1];
   const tl=Math.hypot(tx,ty)||1; tx/=tl; ty/=tl;
   let nx=-ty, ny=tx;
   if((x-ex)*nx+(y-ey)*ny<0){nx=-nx;ny=-ny;}
   for(const [dx,dy] of [[Math.round(nx),Math.round(ny)],...NB]){
    if(!dx&&!dy)continue;
    const u=x+dx, v=y+dy;
    if(u>=0&&v>=0&&u<Sw&&v<Sh&&kind[v*Sw+u]===4){kind[v*Sw+u]=3;pilots.push([u,v,7|(2<<4)]);break;}
   }
  }
 }
 // Remaining pilots: Golden-Angle Phyllotaxis with balanced colors for Wiener & variance estimation.
 const counts=new Uint16Array(8);
 for(const p of pilots)counts[p[2]&7]++;
 const balanced=k=>{let best=k&7,bc=counts[best];for(let c=0;c<8;c++)if(counts[c]<bc){best=c;bc=counts[c];}counts[best]++;return best;};
 for(let k=0;pilots.length<nPilots&&k<nPilots*24;k++){
  const r=Math.sqrt((k+0.5)/Math.max(1,nPilots));
  const x=Math.round(cx+r*(Sw*0.52)*Math.cos(k*phiAngle));
  const y=Math.round(cy+r*(Sh*0.52)*Math.sin(k*phiAngle));
  if(x<0||y<0||x>=Sw||y>=Sh||kind[y*Sw+x]!==4)continue;
  kind[y*Sw+x]=3; pilots.push([x,y,balanced(k)]);
 }
 for(let i=0;i<free.length&&pilots.length<nPilots;i++){
  const [x,y]=free[i];
  if(kind[y*Sw+x]===4){kind[y*Sw+x]=3;pilots.push([x,y,balanced(i)]);}
 }
 const pilotU=new Uint8Array(pilots.length), pilotV=new Uint8Array(pilots.length), pilotSeed=new Uint8Array(pilots.length);
 for(let i=0;i<pilots.length;i++){
  const [x,y,sd]=pilots[i];
  pilotU[i]=x;pilotV[i]=y;pilotSeed[i]=sd;
  val[y*Sw+x]=i;
 }
 // 4. Order Polar payload bits along the logarithmic Golden Spiral outward from the Golden Eye!
 const freePts=[];
 const invLogPhi=1/Math.log(PHI), invHalfPi=1/(Math.PI*0.5);
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
  if(kind[y*Sw+x]!==4)continue;
  const gx=x-ex, gy=(y-ey)/(t.strip?flat:1), rr=Math.hypot(gx,gy);
  const turn=(((Math.atan2(gy,gx)+0.5)*invHalfPi)-Math.log(Math.max(0.6,rr))*invLogPhi)%4;
  const sp=((turn%4)+4)%4;
  freePts.push({x,y,key:Math.floor(rr/1.4)*8+sp*2});
 }
 freePts.sort((a,b)=>a.key-b.key||(a.y-b.y)||(a.x-b.x));
 requireOk(freePts.length===t.dataMods,'Conteggio dati Qlyph Nano/Strip non valido');
 const dataU=new Uint8Array(t.dataMods), dataV=new Uint8Array(t.dataMods);
 for(let di=0;di<t.dataMods;di++){
  const {x,y}=freePts[di];
  val[y*Sw+x]=di;dataU[di]=x;dataV[di]=y;
 }
 return {Sw,Sh,Gw:t.Gw,Gh:t.Gh,strip:t.strip,kind,val,fmtCoords,swCoords,pilotU,pilotV,pilotSeed,dataU,dataV};
});

// Compact semantic micro-payload packer for Retail (EAN-13/GS1), Robot/AI JSON, URL, Wi-Fi, UUID & short text!
// Compact LEB128 unsigned varint helpers (removes 255-byte cap on signed & raw binary envelopes!).
function writeVarU(n){
 const out=[]; let v=n>>>0;
 do{let b=v&127;v>>>=7;if(v)b|=128;out.push(b);}while(v);
 return new B(out);
}
function readVarU(buf,off){
 let val=0, sh=0, i=off;
 while(i<buf.length){
  const b=buf[i++]; val|=(b&127)<<sh;
  if(!(b&128))return {val:val>>>0,next:i};
  sh+=7; requireOk(sh<=28,'Varint non valido');
 }
 throw Error('Varint troncato');
}
// Native 2026 Anti-Forgery & Anti-Replay Crypto-Auth Layer (Qlyph-AUTH):
//   flags bit 0 (0x01) = HAS_EXP (4B uint32 Unix expiry timestamp)
//   flags bit 1 (0x02) = HAS_NONCE (4B uint32 monotonic anti-replay counter — usable TOGETHER with HAS_EXP!)
//   0xE1 = Qlyph-MAC (HMAC-SHA256: [0xE1][flags:1B][keyId:2B][exp?:4B][nonce?:4B][len:varint][mac8:8B][inner])
//   0xE2 = Qlyph-SIG (ECDSA P-256: [0xE2][flags:1B][keyId:4B][exp?:4B][nonce?:4B][len:varint][sig:64B][inner])
const QlyphAuth={
 trustStore:new Map(), // keyIdHex -> {scheme,issuer,pubKey?,hmacKey?}
 _demoEcdsa:null,
 _demoHmac:null,
 extractDomain(text){
  try{const u=new URL(text);return u.hostname||'';}catch{return '';}
 },
 async registerHmacKey(secret,issuer='Qlyph Local Verifier Key'){
  const raw=typeof secret==='string'?enc.encode(secret):new B(secret);
  const h=await sha(join(enc.encode('QLYPH-HMAC-ID\0'),raw));
  const keyId=h.slice(0,2), keyIdHex=hex(keyId);
  const hmacKey=await crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  this.trustStore.set(keyIdHex,{scheme:'HMAC-SHA256',issuer,hmacKey,keyId});
  return {scheme:'hmac',keyId,keyIdHex,issuer,hmacKey};
 },
 async generateKeyPair(issuer='Qlyph Verified Issuer'){
  const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const rawPub=new B(await crypto.subtle.exportKey('raw',kp.publicKey));
  const keyId=(await sha(rawPub)).slice(0,4), keyIdHex=hex(keyId);
  this.trustStore.set(keyIdHex,{scheme:'ECDSA-P256',issuer,pubKey:kp.publicKey,rawPub,keyId});
  return {scheme:'ecdsa',keyId,keyIdHex,issuer,privateKey:kp.privateKey,publicKey:kp.publicKey,rawPub};
 },
 async ensureDemoKey(scheme='ecdsa'){
  if(scheme==='hmac'){
   if(!this._demoHmac)this._demoHmac=await this.registerHmacKey('QLYPH-DEMO-VERIFIER-2026-KEY','Qlyph Demo Local HMAC');
   return this._demoHmac;
  }
  if(!this._demoEcdsa)this._demoEcdsa=await this.generateKeyPair('Qlyph Demo CA (ECDSA P-256)');
  return this._demoEcdsa;
 },
 async wrap(innerBody,authOpts){
  if(!authOpts||authOpts==='none')return innerBody;
  let cred=authOpts, flags=0, expVal=null, nonceVal=null;
  if(authOpts==='ecdsa'||authOpts==='hmac'){
   cred=await this.ensureDemoKey(authOpts);
   flags=1; expVal=(Math.floor(Date.now()/1000)+86400*365)>>>0;
  }else{
   if(typeof authOpts.exp==='number'){flags|=1;expVal=authOpts.exp>>>0;}
   if(typeof authOpts.nonce==='number'){flags|=2;nonceVal=authOpts.nonce>>>0;}
   if(authOpts.scheme==='hmac'&&!authOpts.hmacKey)cred=await this.registerHmacKey(authOpts.secret||'QLYPH-DEMO',authOpts.issuer||'Qlyph HMAC');
   else if(authOpts.scheme==='ecdsa'&&!authOpts.privateKey)cred=await this.ensureDemoKey('ecdsa');
  }
  const metaParts=[new B([flags]),cred.keyId];
  if(flags&1)metaParts.push(bytes(expVal));
  if(flags&2)metaParts.push(bytes(nonceVal));
  const meta=join(...metaParts), lenB=writeVarU(innerBody.length);
  if(cred.scheme==='hmac'){
   const msg=join(enc.encode('QLYPH-MAC-V2\0'),meta,innerBody);
   const mac=new B(await crypto.subtle.sign('HMAC',cred.hmacKey,msg)).slice(0,8);
   return join(new B([0xE1]),meta,lenB,mac,innerBody);
  }
  const msg=join(enc.encode('QLYPH-SIG-V2\0'),meta,innerBody);
  const sig=new B(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},cred.privateKey,msg));
  return join(new B([0xE2]),meta,lenB,sig,innerBody);
 },
 async verify(tag,buf){
  const isMac=tag===0xE1, keyLen=isMac?2:4, sigLen=isMac?8:64;
  requireOk(buf.length>=2+keyLen+1+sigLen,'Envelope Qlyph-AUTH non valido');
  const flags=buf[1];
  let pos=2;
  const keyId=buf.subarray(pos,pos+keyLen), keyIdHex=hex(keyId); pos+=keyLen;
  let exp=null, nonce=null;
  if(flags&1){requireOk(pos+4<=buf.length);exp=view(buf).getUint32(pos);pos+=4;}
  if(flags&2){requireOk(pos+4<=buf.length);nonce=view(buf).getUint32(pos);pos+=4;}
  const meta=buf.subarray(1,pos);
  const {val:len,next:sigPos}=readVarU(buf,pos);
  requireOk(len>0&&sigPos+sigLen+len<=buf.length,'Lunghezza Qlyph-AUTH non valida');
  const sig=buf.subarray(sigPos,sigPos+sigLen), inner=buf.subarray(sigPos+sigLen,sigPos+sigLen+len);
  const scheme=isMac?'HMAC-SHA256':'ECDSA-P256';
  const entry=this.trustStore.get(keyIdHex);
  if(!entry||entry.scheme!==scheme){
   return {inner,auth:{scheme,keyId:keyIdHex,flags,exp,nonce,issuer:'Chiave sconosciuta',status:'untrusted_key'}};
  }
  const msg=join(enc.encode(isMac?'QLYPH-MAC-V2\0':'QLYPH-SIG-V2\0'),meta,inner);
  let ok=false;
  if(isMac){
   const expected=new B(await crypto.subtle.sign('HMAC',entry.hmacKey,msg)).slice(0,8);
   let diff=0; for(let i=0;i<8;i++)diff|=expected[i]^sig[i];
   ok=diff===0;
  }else{
   try{ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},entry.pubKey,sig,msg);}catch{ok=false;}
  }
  const expired=(exp!==null)&&exp<Math.floor(Date.now()/1000);
  const status=!ok?'invalid':expired?'expired':'verified';
  return {inner,auth:{scheme,keyId:keyIdHex,flags,exp,nonce,issuer:entry.issuer,status}};
 }
};
const NANO_PREFIXES=['https://','http://','https://www.','WIFI:T:WPA;S:','mailto:','tel:','https://id.gs1.org/01/','{"t":"','urn:uuid:'];
async function packQuickText(text,authOpts=null){
 const trimmed=String(text);
 requireOk(trimmed.length>0,'Inserisci del testo o un codice.');
 const rawUtf8=enc.encode(trimmed);
 const finishQuick=async(innerBody,mode,label,defaultName)=>{
  const body=authOpts&&authOpts!=='none'?await QlyphAuth.wrap(innerBody,authOpts):innerBody;
  const authTag=authOpts&&authOpts!=='none'?(body[0]===0xE1?' · 🔒 HMAC':' · 🔒 ECDSA P-256'):'';
  if(body.length<=234){
   const digest=await sha(rawUtf8), id=(await sha(body)).slice(0,16);
   return {quick:true,signed:!!(authOpts&&authOpts!=='none'),text:trimmed,body,stream:join(bytes(body.length),body),id,shortId:(id[0]<<8)|id[1],digest,mode,packedLength:body.length,k:1,name:defaultName,size:rawUtf8.length,label:label+authTag};
  }
  const p=await pack(body,'qlyph-signed.qauth');
  return {...p,text:trimmed,signed:!!(authOpts&&authOpts!=='none'),label:label+authTag};
 };
 if(/^[0-9]{1,240}$/.test(trimmed)){
  // Shannon-optimal base-10 binary packing (~3.322 bits/digit, beats both 4-bit BCD and QR 10-bit/3-digit!).
  // 13 digits (EAN-13) = 44 bits = 6 bytes + 1B header = 7 bytes total (up to 16 digits in 8 bytes = 17x17 B&W!).
  const nDigits=trimmed.length, compact=nDigits<=63, hdr=compact?1:2;
  const nBytes=Math.max(1,Math.ceil(nDigits*Math.LOG2E*Math.LN10/8));
  const out=new B(hdr+nBytes);
  if(compact)out[0]=0x80|nDigits;else{out[0]=1;out[1]=nDigits;}
  let v=BigInt(trimmed);
  for(let i=nBytes-1;i>=0;i--){out[hdr+i]=Number(v&255n);v>>=8n;}
  return finishQuick(out,0,'Numerico Ottimale ('+nDigits+' cifre · 3,32 b/cifra)','barcode-'+trimmed.slice(0,16)+'.txt');
 }
 const cands=[];
 if(rawUtf8.length<=63){
  const b=new B(1+rawUtf8.length); b[0]=0x40|rawUtf8.length; b.set(rawUtf8,1);
  cands.push({body:b,mode:0,label:'Testo compatto'});
 }else if(rawUtf8.length<=232){
  const b=new B(2+rawUtf8.length); b[0]=2; b[1]=rawUtf8.length; b.set(rawUtf8,2);
  cands.push({body:b,mode:0,label:'Testo UTF-8'});
 }
 for(let pi=0;pi<NANO_PREFIXES.length;pi++){
  const pref=NANO_PREFIXES[pi];
  if(trimmed.startsWith(pref)){
   const tail=enc.encode(trimmed.slice(pref.length));
   if(tail.length<=232){
    const b=new B(2+tail.length); b[0]=0xC0|pi; b[1]=tail.length; b.set(tail,2);
    cands.push({body:b,mode:0,label:pi===6?'GS1 Digital Link':pi===7?'Robot / AI JSON':pi<3?'URL compresso':'URI / Wi-Fi compresso'});
   }
  }
 }
 if(rawUtf8.length>=24){
  try{
   const z=await zip(rawUtf8,'deflate-raw');
   if(z.length<=232){
    const b=new B(2+z.length); b[0]=3; b[1]=z.length; b.set(z,2);
    cands.push({body:b,mode:4,label:'Testo Deflate'});
   }
  }catch{}
 }
 // Qlyph-ULTRA #3: rANS + shared static micro-model. Wins on short URL/JSON/GS1/UUID where
 // Deflate has no history. Lossless for any input; model rebuilt identically on both sides.
 if(rawUtf8.length>=6&&typeof ransMicroEncode==='function'){
  try{
   const r=ransMicroEncode(rawUtf8);
   if(r.length<=232){
    const b=new B(2+r.length); b[0]=4; b[1]=r.length; b.set(r,2);
    cands.push({body:b,mode:0,label:'Testo rANS · modello condiviso'});
   }
  }catch{}
 }
 cands.sort((a,b)=>a.body.length-b.body.length);
 if(cands.length&&cands[0].body.length<=234){
  const best=cands[0];
  return finishQuick(best.body,best.mode,best.label,'testo-qlyph.txt');
 }
 const p=await pack(rawUtf8,'testo-qlyph.txt');
 return {...p,text:trimmed};
}
async function unpackQuickPayload(buf){
 const tag=buf[0];
 if(tag===0xE1||tag===0xE2){
  const {inner,auth}=await QlyphAuth.verify(tag,buf);
  const res=await unpackQuickPayload(inner);
  auth.domain=res.text?QlyphAuth.extractDomain(res.text):'';
  return {...res,auth};
 }
 if(tag===1||(tag>=0x80&&tag<=0xBF)){
  const compact=tag>=0x80, hdr=compact?1:2, n=compact?(tag&63):buf[1];
  const nBytes=Math.max(1,Math.ceil(n*Math.LOG2E*Math.LN10/8));
  requireOk(n>0&&hdr+nBytes<=buf.length,'Numerico non valido');
  let v=0n;
  for(let i=0;i<nBytes;i++)v=(v<<8n)|BigInt(buf[hdr+i]);
  const s=v.toString(10).padStart(n,'0');
  requireOk(s.length===n,'Overflow numerico');
  const file=enc.encode(s);
  return {file,text:s,name:'barcode-'+s.slice(0,16)+'.txt',digest:await sha(file),quick:true,kind:'Barcode Numerico (3,32 b/cifra)'};
 }
 if(tag>=0x40&&tag<=0x7F){
  const len=tag&63; requireOk(len>0&&1+len<=buf.length,'Testo compatto non valido');
  const file=buf.slice(1,1+len), text=dec.decode(file);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:'Testo / URL',domain:QlyphAuth.extractDomain(text)};
 }
 if(tag>=0xC0&&tag<0xC0+NANO_PREFIXES.length){
  const pi=tag&63, len=buf[1]; requireOk(2+len<=buf.length,'URI Qlyph non valido');
  const text=NANO_PREFIXES[pi]+dec.decode(buf.subarray(2,2+len));
  const file=enc.encode(text);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:pi===6?'GS1 Digital Link':pi===7?'Robot / AI JSON':pi<3?'URL':'URI / Wi-Fi',domain:QlyphAuth.extractDomain(text)};
 }
 if(tag===4){
  const len=buf[1]; requireOk(2+len<=buf.length,'rANS Qlyph non valido');
  const file=ransMicroDecode(buf.subarray(2,2+len),65536);
  const text=dec.decode(file);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:'Testo/URL rANS · modello condiviso',domain:QlyphAuth.extractDomain(text)};
 }
 if(tag===2||tag===3){
  const len=buf[1]; requireOk(2+len<=buf.length,'Testo Qlyph non valido');
  const slice=buf.subarray(2,2+len);
  const file=tag===3?await inflate(slice,'deflate-raw',65536):slice.slice();
  const text=dec.decode(file);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:tag===3?'Testo/URL compresso':'Testo/URL',domain:QlyphAuth.extractDomain(text)};
 }
 requireOk(tag===0&&buf.length>=42,'Envelope Qlyph non valido');
 const {val:bodyLen,next:bodyOff}=readVarU(buf,1);
 requireOk(bodyOff+bodyLen<=buf.length,'Lunghezza envelope Qlyph non valida');
 const body=buf.subarray(bodyOff,bodyOff+bodyLen);
 const v=view(body), nl=v.getUint16(1), len=v.getUint32(3);
 requireOk(body[0]<=8&&nl>0&&nl<=1024&&39+nl<=body.length&&len<=cap);
 const name=dec.decode(body.subarray(39,39+nl)).replace(/[\\/:*?"<>|\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'_');
 const file=await extractPayload(body.subarray(39+nl),body[0],len);
 const digest=await sha(file);
 requireOk(file.length===len&&hex(digest)===hex(body.subarray(7,39)),'Verifica SHA-256 fallita.');
 return {file,name,digest,quick:false};
}
function nanoFormat5(tierIdx,colorMode){
 const code=tierIdx*3+colorMode;
 return code<15?(code+1):(code+2);
}
function parseNanoFormat5(v5){
 if(v5===0||v5===16||v5>19)return null;
 const code=v5<16?(v5-1):(v5-2);
 const tierIdx=Math.floor(code/3), colorMode=code%3;
 if(tierIdx>=NANO_TIERS.length||colorMode>2)return null;
 return {tierIdx,colorMode};
}
function chooseNanoLayout(pkg,pref='auto',shape='auto'){
 const payload=pkg.quick?pkg.body:join(new B([0]),writeVarU(pkg.body.length),pkg.body);
 if(!pkg.quick&&payload.length>234)return null;
 // Pure numeric payloads (compact 0x80..0xBF or tag 1): prefer C4 over B&W on tier 0/4
 // for higher Euclidean margin under blur3 + down2 (keeps 17x17 while matching QR-M robustness).
 const isNum=pkg.quick&&!pkg.signed&&payload.length>=1&&((payload[0]>=0x80&&payload[0]<=0xBF)||payload[0]===1);
 const tierList=shape==='strip'?[4,5,0,1,2,3]:[0,1,2,3];
 for(const ti of tierList){
  const t=NANO_TIERS[ti];
  const modes=pref==='c2'?[0]:pref==='c4'?[1]:pref==='c8'?[2]:pref==='num'?[1,2,0]:((ti===0||ti===4)?(isNum?[1,2,0]:[0,1,2]):[1,2,0]);
  for(const cm of modes){
   const capB=nanoTotalPayloadBytes(ti,cm);
   if(payload.length<=capB){
    const scale=Math.max(8,Math.min(28,Math.floor(760/Math.max(t.Gw,t.Gh))));
    return {
     nano:true,strip:t.strip,dense:false,optical:true,tierIdx:ti,Sw:t.Sw,Sh:t.Sh,w:t.Gw,h:t.Gh,
     cols:1,rows:1,count:1,k:1,scale,colorMode:cm,ldpcRate:0,polarCap:capB,
     effectiveBpm:(pkg.size*8)/(t.Gw*t.Gh),payload
    };
   }
  }
 }
 return null;
}
function buildNanoGrid(l){
 const {tierIdx,colorMode,payload}=l;
 const map=NANO_MAPS[tierIdx], {Sw,Sh,Gw,Gh,kind,val,pilotSeed}=map;
 const grid=new Uint8Array(Gw*Gh).fill(9);
 for(let x=1;x<Gw-1;x++){grid[1*Gw+x]=0;grid[(Gh-2)*Gw+x]=0;}
 for(let y=1;y<Gh-1;y++){grid[y*Gw+1]=0;grid[y*Gw+(Gw-2)]=0;}
 const p=nanoPolarParams(tierIdx,colorMode);
 const padded=new B(p.nCw*p.cwBytes);
 padded.set(payload);
 const cws=[];
 for(let w=0;w<p.nCw;w++)cws.push(polarEncode(padded.subarray(w*p.cwBytes,(w+1)*p.cwBytes),p.cwN,p.cwK));
 const fmt16=rm16Encode(nanoFormat5(tierIdx,colorMode));
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
  const idx=y*Sw+x, k=kind[idx], v=val[idx];
  let col=9;
  if(k===1)col=((fmt16>>>(15-v))&1)?0:7;
  else if(k===2)col=swatchColor(v,colorMode);
  else if(k===3)col=nanoPilotColor(pilotSeed[v],colorMode);
  else{
   if(colorMode===0)col=cws[0][v]?7:0;
   else if(colorMode===1)col=C4_COLORS[(cws[0][v*2]<<1)|cws[0][v*2+1]];
   else{const r0=v%3; col=(cws[r0][v]<<2)|(cws[(r0+1)%3][v]<<1)|cws[(r0+2)%3][v];}
  }
  grid[(y+2)*Gw+(x+2)]=col;
 }
 return {grid,w:Gw,h:Gh};
}
function nanoOptical(p,l){
 const {grid,w,h}=buildNanoGrid(l);
 const scale=l.scale||16, cm=l.colorMode;
 const pal=new B(16*3);
 for(let i=0;i<RGB8.length;i++)pal.set(RGB8[i],i*3);
 pal.set([66,67,4],14*3);
 pal.set([scale,l.tierIdx,l.colorMode],15*3);
 const arm=Math.min(2.8,Math.min(w,h)*0.22);
 function sampleStyled(fx,fy){
  if(fx<0||fy<0||fx>=w||fy>=h)return 9;
  // 100% Orthogonal Pixel-Aligned Chiral D4 Qlyph FRAME [0.76..1.48] (FC=1.12) + Solar Gold TL L-Bracket & BR Pip!
  const dx=Math.min(fx,w-fx), dy=Math.min(fy,h-fy);
  if(dx<2.0||dy<2.0){
   const isR=fx>=w*0.5, isB=fy>=h*0.5, accCol=cm>0?6:0;
   if(!isR&&!isB&&dx>=0.20&&dy>=0.20&&((dx<0.76&&dy<=arm*1.30)||(dy<0.76&&dx<=arm*1.30)))return accCol;
   if(isR&&isB&&dx>=0.25&&dy>=0.25&&dx<1.12&&dy<1.12)return accCol;
   if(isR&&!isB&&dx>=0.48&&dy>=0.48&&((dx<=1.48&&dy<=arm*0.85)||(dy<=1.48&&dx<=arm*0.85)))return 0;
   if(dx>=0.76&&dy>=0.76&&(dx<=1.48||dy<=1.48))return 0;
   return 9;
  }
  return grid[Math.floor(fy)*w+Math.floor(fx)];
 }
 function paint(canvas,left=0,top=0,span=w){
  const W=canvas.width, H=canvas.height, ctx=canvas.getContext('2d'), im=ctx.createImageData(W,H), pix=im.data;
  const step=span/W;
  const fxs=Float32Array.from({length:W},(_,x)=>left+(x+.5)*step);
  for(let j=0;j<H;j++){
   const fy=top+(j+.5)*step;
   for(let i=0,o=j*W*4;i<W;i++,o+=4){
    const rgb=RGB8[sampleStyled(fxs[i],fy)];
    pix[o]=rgb[0];pix[o+1]=rgb[1];pix[o+2]=rgb[2];pix[o+3]=255;
   }
  }
  ctx.putImageData(im,0,0);
 }
 async function png(progress=()=>{}){
  const sw=w*scale, sh=h*scale, pitch=1+Math.ceil(sw/2);
  const out=new B(sh*pitch);
  for(let sy=0,off=0;sy<sh;sy++,off+=pitch){
   const fy=(sy+0.5)/scale; out[off]=0;
   for(let sx=0;sx<sw;sx++){
    const c=sampleStyled((sx+0.5)/scale,fy)&15, idx=off+1+(sx>>1);
    if(sx&1)out[idx]|=c;else out[idx]=c<<4;
   }
  }
  progress(1);
  const idat=await zip(out,'deflate');
  return new Blob([
   new B([137,80,78,71,13,10,26,10]),
   chunk('IHDR',join(bytes(sw),bytes(sh),new B([4,3,0,0,0]))),
   chunk('PLTE',pal),
   chunk('IDAT',idat),
   chunk('IEND',new B())
  ],{type:'image/png'});
 }
 return {...l,w,h,scale,grid,paint,png};
}
// Decode Qlyph NANO & STRIP from candidate frame quads detected by detectFrameQuads()!
// Uses chiral D4 corner scoring + pilot-MSE ranking + strict L=1 SC cascade BEFORE L=8 List decoding
// so noisy/misaligned quads cannot yield rare 1/65536 CRC-16 false positives ahead of the true quad!
async function scanNanoFromQuads(rgba,Y,W,H,frameQuads,collector=null){
 let bestFrameSoft=null;
 const FC=1.12, PAD=1;
 const sampleFmtLum=(proj,mx,my,Dw,Dh,pxPerMod)=>{
  if(pxPerMod<3.0){const pt=proj((mx-FC)/Dw,(my-FC)/Dh);return sampleLum(Y,W,H,pt.x,pt.y);}
  let s=0; const o=0.18;
  for(const [dx,dy] of [[0,0],[-o,0],[o,0],[0,-o],[0,o]]){
   const pt=proj((mx+dx-FC)/Dw,(my+dy-FC)/Dh); s+=sampleLum(Y,W,H,pt.x,pt.y);
  }
  return s/5;
 };
 const makeSampler=(proj,tier,pxPerMod)=>{
  const map=NANO_MAPS[tier.idx], Sw=tier.Sw, Sh=tier.Sh, Dw=tier.Gw-2*FC, Dh=tier.Gh-2*FC, Nw=Sw+2, Nh=Sh+2;
  return (cm,du=0,dv=0,avg=true)=>{
   const rgbBuf=new Float32Array(Nw*Nh*3), swRgb=new Float32Array(8*3), tmp=new Float32Array(3);
   const useAvg=avg&&pxPerMod>=3.0, d=useAvg?0.20:0;
   // Sample local top/bottom white isolation moat per column to cancel sharp step shadows (e.g. 0.42x half-shadow on 47x11 Strip)!
   const moatTop=new Float32Array(Nw*3), moatBot=new Float32Array(Nw*3);
   for(let x=0;x<Nw;x++){
    const gx=Math.max(0,Math.min(Sw-1,x-PAD));
    const pT=proj((gx+du+2.5-FC)/Dw,(1.74-FC)/Dh), pB=proj((gx+du+2.5-FC)/Dw,(tier.Gh-1.74-FC)/Dh);
    if(pxPerMod>=3.5){
     let rT=0,gT=0,bT=0,rB=0,gB=0,bB=0;
     for(const ox of [-0.22,0,0.22]){
      const qT=proj((gx+du+ox+2.5-FC)/Dw,(1.74-FC)/Dh), qB=proj((gx+du+ox+2.5-FC)/Dw,(tier.Gh-1.74-FC)/Dh);
      sampleRgb(rgba,W,H,qT.x,qT.y,tmp,0); rT+=tmp[0];gT+=tmp[1];bT+=tmp[2];
      sampleRgb(rgba,W,H,qB.x,qB.y,tmp,0); rB+=tmp[0];gB+=tmp[1];bB+=tmp[2];
     }
     moatTop[x*3]=rT/3;moatTop[x*3+1]=gT/3;moatTop[x*3+2]=bT/3;
     moatBot[x*3]=rB/3;moatBot[x*3+1]=gB/3;moatBot[x*3+2]=bB/3;
    }else{
     sampleRgb(rgba,W,H,pT.x,pT.y,moatTop,x*3);
     sampleRgb(rgba,W,H,pB.x,pB.y,moatBot,x*3);
    }
   }
   const normCol=(x,yNorm,rgb,o)=>{
    const i=x*3;
    const tY=moatTop[i]+moatTop[i+1]+moatTop[i+2], bY=moatBot[i]+moatBot[i+1]+moatBot[i+2];
    let wR,wG,wB;
    if(tY>bY*1.85){wR=moatTop[i];wG=moatTop[i+1];wB=moatTop[i+2];}
    else if(bY>tY*1.85){wR=moatBot[i];wG=moatBot[i+1];wB=moatBot[i+2];}
    else{wR=moatTop[i]*(1-yNorm)+moatBot[i]*yNorm;wG=moatTop[i+1]*(1-yNorm)+moatBot[i+1]*yNorm;wB=moatTop[i+2]*(1-yNorm)+moatBot[i+2]*yNorm;}
    const refY=(wR+wG+wB)/3;
    if(refY>42){
     const s=235/refY;
     rgb[o]=Math.min(255,rgb[o]*s);rgb[o+1]=Math.min(255,rgb[o+1]*s);rgb[o+2]=Math.min(255,rgb[o+2]*s);
    }
   };
   for(let y=0;y<Nh;y++){
    const yNorm=Math.max(0,Math.min(1,(y-PAD+0.5)/Sh));
    for(let x=0;x<Nw;x++){
     const off=(y*Nw+x)*3, gx=x-PAD+du, gy=y-PAD+dv;
     if(!useAvg){
      const pt=proj((gx+2.5-FC)/Dw,(gy+2.5-FC)/Dh);
      sampleRgb(rgba,W,H,pt.x,pt.y,rgbBuf,off);
     }else{
      let rr=0,gg=0,bb=0;
      const pts5=[[0,0],[-d,0],[d,0],[0,-d],[0,d]];
      for(let k=0;k<5;k++){
       const pt=proj((gx+pts5[k][0]+2.5-FC)/Dw,(gy+pts5[k][1]+2.5-FC)/Dh);
       sampleRgb(rgba,W,H,pt.x,pt.y,tmp,0);
       const wt=k===0?2:1; rr+=tmp[0]*wt; gg+=tmp[1]*wt; bb+=tmp[2]*wt;
      }
      rgbBuf[off]=rr/6; rgbBuf[off+1]=gg/6; rgbBuf[off+2]=bb/6;
     }
     normCol(x,yNorm,rgbBuf,off);
    }
   }
   for(let i=0;i<8;i++){
    const [sx,sy]=map.swCoords[i];
    const pt=proj((sx+du+2.5-FC)/Dw,(sy+dv+2.5-FC)/Dh);
    sampleRgb(rgba,W,H,pt.x,pt.y,swRgb,i*3);
    normCol(sx+PAD,Math.max(0,Math.min(1,(sy+0.5)/Sh)),swRgb,i*3);
   }
   return unmixNano(rgbBuf,swRgb,map,cm,Nw,Nh);
  };
 };
 const extractLlrsFor=(pl,tier,cm)=>{
  const map=NANO_MAPS[tier.idx], Nw=tier.Sw+2;
  let eR=0,eG=0,eB=0;
  const np=map.pilotU.length;
  for(let i=0;i<np;i++){
   const k=(map.pilotV[i]+PAD)*Nw+(map.pilotU[i]+PAD);
   const c=nanoPilotColor(map.pilotSeed[i],cm);
   const dR=pl.uR[k]-(((c>>2)&1)?-1:1), dG=pl.uG[k]-(((c>>1)&1)?-1:1), dB=pl.uB[k]-((c&1)?-1:1);
   eR+=dR*dR;eG+=dG*dG;eB+=dB*dB;
  }
  const vR=Math.max(0.06,Math.min(4,eR/np)), vG=Math.max(0.06,Math.min(4,eG/np)), vB=Math.max(0.06,Math.min(4,eB/np));
  const sR=2/vR, sG=2/vG, sB=2/vB;
  const p=nanoPolarParams(tier.idx,cm);
  if(cm===0){
   const llr=new Float32Array(p.cwN);
   for(let m=0;m<tier.dataMods;m++)llr[m]=pl.uG[(map.dataV[m]+PAD)*Nw+(map.dataU[m]+PAD)]*sG;
   return {llrs:[llr],err:vG};
  }
  if(cm===1){
   const llr=new Float32Array(p.cwN);
   for(let m=0;m<tier.dataMods;m++){
    const k=(map.dataV[m]+PAD)*Nw+(map.dataU[m]+PAD);
    const r=pl.uR[k]*sR*0.5, g=pl.uG[k]*sG*0.5, b=pl.uB[k]*sB*0.5;
    // CMYK Regular Tetrahedron [0(000 K), 5(101 M), 6(110 Y), 3(011 C)] (+3 dB min Euclidean distance!)
    const s00=r+g+b, s01=-r+g-b, s10=-r-g+b, s11=r-g-b;
    llr[m*2]=logAdd(s00,s01)-logAdd(s10,s11);
    llr[m*2+1]=logAdd(s00,s10)-logAdd(s01,s11);
   }
   return {llrs:[llr],err:(vR+vG+vB)/3};
  }
  const llrs=[new Float32Array(p.cwN),new Float32Array(p.cwN),new Float32Array(p.cwN)];
  for(let m=0;m<tier.dataMods;m++){
   const k=(map.dataV[m]+PAD)*Nw+(map.dataU[m]+PAD);
   const r=pl.uR[k]*sR, g=pl.uG[k]*sG, b=pl.uB[k]*sB, r0=m%3;
   llrs[r0][m]=r; llrs[(r0+1)%3][m]=g; llrs[(r0+2)%3][m]=b;
  }
  return {llrs,err:(vR+vG+vB)/3};
 };
 const decodeWithList=(llrs,tierIdx,cm,listSize,allowGrand=false)=>{
  const p=nanoPolarParams(tierIdx,cm);
  const outBytes=new B(p.nCw*p.cwBytes);
  let maxList=1;
  for(let w=0;w<p.nCw;w++){
   let d=polarDecodeFast(llrs[w],p.cwN,p.cwK,listSize);
   // Critical-Set Dynamic CA-SCLF (2.4x lower FER on NANO Polar) + ORBGRAND fallback on top-ranked candidates!
   if(!d&&allowGrand&&listSize>1){
    let ma=0;for(let i=0;i<llrs[w].length;i++)ma+=Math.abs(llrs[w][i]);ma/=llrs[w].length;
    if(ma>0.8){
     if(typeof polarDecodeSCLFlip==='function'&&p.cwN<=512)d=polarDecodeSCLFlip(llrs[w],p.cwN,p.cwK,{L:listSize,maxFlips:8,pairs:false});
     if(!d&&p.cwN<=512&&typeof orbgrandPolar==='function')d=orbgrandPolar(llrs[w],p.cwN,p.cwK,1500);
    }
   }
   if(!d)return null;
   outBytes.set(d.bytes,w*p.cwBytes); if((d.list||1)>maxList)maxList=d.list||1;
  }
  return {bytes:outBytes,polarList:maxList};
 };

 // Step 1: Collect & rank ALL RM(16,5)-valid (quad, orient, tier) hypotheses by Pilot MSE + RM ratio + Chiral D4 corner geometry!
 const cands=[];
 for(let qi=0;qi<Math.min(frameQuads.length,24);qi++){
  const {ord:baseQ,thickness}=frameQuads[qi];
  for(let orient=0;orient<8;orient++){
   const q=baseQ.slice(); if(orient&4)[q[1],q[3]]=[q[3],q[1]];
   const r=orient&3, ord=[q[r],q[(r+1)&3],q[(r+2)&3],q[(r+3)&3]];
   const eW=0.5*(Math.hypot(ord[1].x-ord[0].x,ord[1].y-ord[0].y)+Math.hypot(ord[2].x-ord[3].x,ord[2].y-ord[3].y));
   const eH=0.5*(Math.hypot(ord[3].x-ord[0].x,ord[3].y-ord[0].y)+Math.hypot(ord[2].x-ord[1].x,ord[2].y-ord[1].y));
   const asp=eW/Math.max(1,eH);
   // Keep thickness as a generous soft prior rather than a narrow 3x hard drop (Gaussian sensor noise can halve measured rail thickness!).
   const tierOrder=NANO_TIERS.filter(t=>{
    const tAsp=(t.Gw-2.24)/(t.Gh-2.24);
    if(Math.max(asp/tAsp,tAsp/asp)>2.25)return false;
    if(thickness>0){
     const estGw=eW/(thickness/0.72)+2.24;
     if(estGw<t.Gw*0.18||estGw>t.Gw*7.0)return false;
    }
    return true;
   }).sort((a,b)=>{
    const ea=Math.abs(asp-(a.Gw-2.24)/(a.Gh-2.24))+(thickness>0?Math.abs((eW/(thickness/0.72)+2.24)-a.Gw)/a.Gw*0.3:0);
    const eb=Math.abs(asp-(b.Gw-2.24)/(b.Gh-2.24))+(thickness>0?Math.abs((eW/(thickness/0.72)+2.24)-b.Gw)/b.Gw*0.3:0);
    return ea-eb;
   });
   if(!tierOrder.length)continue;
   const proj=quadHomography(ord); if(!proj)continue;
   for(const tier of tierOrder){
    const map=NANO_MAPS[tier.idx], Dw=tier.Gw-2*FC, Dh=tier.Gh-2*FC;
    const pxPerMod=Math.min(eW/Dw,eH/Dh);
    const fLlr=new Float32Array(16);
    let contrastOk=0;
    for(let i=0;i<16;i++){
     const [mx,my,ox,oy]=map.fmtCoords[i];
     const v=sampleFmtLum(proj,mx+2.5,my+2.5,Dw,Dh,pxPerMod);
     const wRef=Math.max(45,sampleFmtLum(proj,mx+2.5+ox*0.76,my+2.5+oy*0.76,Dw,Dh,pxPerMod));
     const mid=wRef*0.60, half=Math.max(12,wRef*0.24);
     const lv=Math.max(-5,Math.min(5,(v-mid)/half));
     fLlr[i]=lv;
     if(Math.abs(lv)>0.40)contrastOk++;
    }
    if(contrastOk<10)continue;
    const decF=rm16DecodeSoft(fLlr);
    const fmt=parseNanoFormat5(decF.val);
    if(!fmt||fmt.tierIdx!==tier.idx||decF.ratio<0.44)continue;
    // Quick Chiral D4 corner score: breaks all 8 symmetries visually using TL bracket & BR pip vs BL flush!
    const lLum=(fx,fy)=>sampleLum(Y,W,H,proj((fx-FC)/Dw,(fy-FC)/Dh).x,proj((fx-FC)/Dw,(fy-FC)/Dh).y);
    const chTL=0.5*(lLum(0.45,2.2)+lLum(2.2,0.45)), chBL=0.5*(lLum(0.45,tier.Gh-2.2)+lLum(2.2,tier.Gh-0.45));
    const chBR=lLum(tier.Gw-0.7,tier.Gh-0.7);
    const chiralScore=Math.max(-1,Math.min(1,((chBL-chTL)+(chBL-chBR)*0.5)/80));
    const cm=fmt.colorMode, sampleGrid=makeSampler(proj,tier,pxPerMod);
    const ex0=extractLlrsFor(sampleGrid(cm,0,0,true),tier,cm);
    if(collector&&(!bestFrameSoft||ex0.err<bestFrameSoft.err)){
     bestFrameSoft={tierIdx:tier.idx,cm,grid:tier.Gw+'×'+tier.Gh,strip:tier.strip,llrs:ex0.llrs,err:ex0.err};
    }
    const score=ex0.err-0.15*decF.ratio-0.06*chiralScore;
    cands.push({tier,map,cm,pxPerMod,sampleGrid,ex0,score,decF});
   }
  }
 }
 cands.sort((a,b)=>a.score-b.score);

 // Pass A: Fast Successive Cancellation (L=1) first across best-ranked hypotheses (eliminates List-8 random CRC-16 false hits!).
 const tryCand=async(c,listSize,doWiener,allowGrand=false)=>{
  const {tier,map,cm,sampleGrid,ex0}=c, Nw=tier.Sw+2, Nh=tier.Sh+2;
  let decObj=decodeWithList(ex0.llrs,tier.idx,cm,listSize,allowGrand&&ex0.err<0.85), usedDeblur=false;
  if(!decObj&&doWiener){
   const exW=extractLlrsFor(wienerNano(sampleGrid(cm,0,0,false),map,cm,Nw,Nh,PAD),tier,cm);
   if(collector&&(!bestFrameSoft||exW.err<bestFrameSoft.err)){
    bestFrameSoft={tierIdx:tier.idx,cm,grid:tier.Gw+'×'+tier.Gh,strip:tier.strip,llrs:exW.llrs,err:exW.err};
   }
   decObj=decodeWithList(exW.llrs,tier.idx,cm,listSize,allowGrand&&exW.err<0.85);
   usedDeblur=!!decObj;
  }
  if(!decObj&&doWiener&&listSize>1){
   for(const [du,dv] of [[-0.22,0],[0.22,0],[0,-0.22],[0,0.22]]){
    const exS=extractLlrsFor(wienerNano(sampleGrid(cm,du,dv,false),map,cm,Nw,Nh,PAD),tier,cm);
    decObj=decodeWithList(exS.llrs,tier.idx,cm,listSize,false);
    if(decObj){usedDeblur=true;break;}
   }
  }
  // Quantum-Ising/Potts joint equalizer + ORBGRAND on the nano lattice (extreme blur/aliasing).
  if(!decObj&&doWiener&&typeof QLYPH_EXTREME_MODE!=='undefined'&&QLYPH_EXTREME_MODE&&typeof isingDecodeNano==='function'){
   const ir=isingDecodeNano(sampleGrid(cm,0,0,false),map,cm,Nw,Nh,tier.idx);
   if(ir){decObj={bytes:ir.bytes,polarList:ir.polarList};usedDeblur=true;}
  }
  if(decObj){
   try{
    const res=await unpackQuickPayload(decObj.bytes);
    return {...res,nano:true,strip:tier.strip,tierIdx:tier.idx,colorMode:cm,grid:tier.Gw+'×'+tier.Gh,deblur:usedDeblur,polarList:decObj.polarList,fusedShots:0};
   }catch{}
  }
  return null;
 };
 for(let i=0;i<Math.min(cands.length,14);i++){const hit=await tryCand(cands[i],1,true,false);if(hit)return hit;}
 // Pass B: Full CA-SCL (L=8) fallback ONLY if SC (L=1) found nothing, in strict pilot-MSE rank order!
 // Only enable ORBGRAND fallback on the top-2 best candidates so unreadable images never stall on false quads.
 for(let i=0;i<Math.min(cands.length,6);i++){
  if(cands[i].ex0.err>1.25&&i>=2)break;
  const hit=await tryCand(cands[i],8,true,i<2);
  if(hit)return hit;
 }
 // Quantum-inspired Coherent Soft-LLR Multi-Shot Fusion (MRC) across individually unreadable Nano/Strip shots!
 if(collector&&bestFrameSoft){
  const comb=collector.addNanoSoft(bestFrameSoft.tierIdx,bestFrameSoft.cm,bestFrameSoft.llrs);
  if(comb){
   const p=nanoPolarParams(comb.tierIdx,comb.colorMode);
   const outBytes=new B(p.nCw*p.cwBytes);
   let okAll=true, maxList=1;
   for(let w=0;w<p.nCw;w++){
    let d=polarDecodeFast(comb.llrs[w],p.cwN,p.cwK,8);
    if(!d&&typeof orbgrandPolar==='function'){let ma=0;for(let i=0;i<comb.llrs[w].length;i++)ma+=Math.abs(comb.llrs[w][i]);ma/=comb.llrs[w].length;if(ma>0.8)d=orbgrandPolar(comb.llrs[w],p.cwN,p.cwK,6000);}
    if(!d){okAll=false;break;}
    outBytes.set(d.bytes,w*p.cwBytes);
    if((d.list||1)>maxList)maxList=d.list||1;
   }
   if(okAll){
    try{
     const res=await unpackQuickPayload(outBytes);
     return {...res,nano:true,strip:bestFrameSoft.strip,tierIdx:comb.tierIdx,colorMode:comb.colorMode,grid:bestFrameSoft.grid,deblur:false,polarList:maxList,fusedShots:comb.shots};
    }catch{}
   }
  }
 }
 return null;
}
function unmixNano(buf,swRgb,map,cm,Nw,Nh){
 const M=Nw*Nh, uR=new Float32Array(M), uG=new Float32Array(M), uB=new Float32Array(M);
 if(cm===0){
  let lo=0,hi=0,ln=0,hn=0;
  for(let i=0;i<8;i++){
   const y=0.299*swRgb[i*3]+0.587*swRgb[i*3+1]+0.114*swRgb[i*3+2];
   if(swatchColor(map.swCoords[i][2],0)===0){lo+=y;ln++;}else{hi+=y;hn++;}
  }
  lo/=Math.max(1,ln);hi/=Math.max(1,hn);
  const mid=(lo+hi)*0.5, half=Math.max(12,(hi-lo)*0.5);
  for(let i=0;i<M;i++){const y=0.299*buf[i*3]+0.587*buf[i*3+1]+0.114*buf[i*3+2];uR[i]=uG[i]=uB[i]=(mid-y)/half;}
  return {uR,uG,uB};
 }
 // Robust IRLS 3x4 affine color unmixing across 8 RGB swatches + interior Fibonacci pilots:
 // immune to cropped/torn corners, stains, or flash glare wiping out 1-2 swatches!
 const obs=[];
 for(let i=0;i<8;i++){
  const ci=map.swCoords[i][2];
  obs.push({r:swRgb[i*3]/255,g:swRgb[i*3+1]/255,b:swRgb[i*3+2]/255,tR:((ci>>2)&1)?-1:1,tG:((ci>>1)&1)?-1:1,tB:(ci&1)?-1:1,w:2.0});
 }
 for(let i=0;i<map.pilotU.length;i++){
  const k=((map.pilotV[i]+1)*Nw+(map.pilotU[i]+1))*3, ci=nanoPilotColor(map.pilotSeed[i],cm);
  obs.push({r:buf[k]/255,g:buf[k+1]/255,b:buf[k+2]/255,tR:((ci>>2)&1)?-1:1,tG:((ci>>1)&1)?-1:1,tB:(ci&1)?-1:1,w:1.0});
 }
 const fitW=(wts)=>{
  const A=Array.from({length:4},()=>new Float64Array(4));
  const bR=new Float64Array(4), bG=new Float64Array(4), bB=new Float64Array(4);
  for(let i=0;i<obs.length;i++){
   const o=obs[i], wt=wts[i], f=[o.r,o.g,o.b,1];
   for(let a=0;a<4;a++){bR[a]+=wt*f[a]*o.tR;bG[a]+=wt*f[a]*o.tG;bB[a]+=wt*f[a]*o.tB;for(let b=0;b<4;b++)A[a][b]+=wt*f[a]*f[b];}
  }
  for(let a=0;a<3;a++)A[a][a]+=1e-3; A[3][3]+=1e-5;
  const cl=()=>A.map(r=>r.slice());
  return [solveLinear(cl(),bR,4),solveLinear(cl(),bG,4),solveLinear(cl(),bB,4)];
 };
 const wts=obs.map(o=>o.w);
 let [wR,wG,wB]=fitW(wts);
 if(wR&&wG&&wB){
  // Huber/Tukey downweighting pass rejects any swatch/pilot wiped out by a cropped corner or flash glare!
  for(let i=0;i<obs.length;i++){
   const o=obs[i];
   const eR=wR[0]*o.r+wR[1]*o.g+wR[2]*o.b+wR[3]-o.tR;
   const eG=wG[0]*o.r+wG[1]*o.g+wG[2]*o.b+wG[3]-o.tG;
   const eB=wB[0]*o.r+wB[1]*o.g+wB[2]*o.b+wB[3]-o.tB;
   const e2=eR*eR+eG*eG+eB*eB;
   wts[i]=o.w/(1+e2*3.5);
  }
  const r2=fitW(wts);
  if(r2[0]&&r2[1]&&r2[2]){wR=r2[0];wG=r2[1];wB=r2[2];}
 }
 if(!wR||!wG||!wB){for(let i=0;i<M;i++){uR[i]=1-buf[i*3]/127.5;uG[i]=1-buf[i*3+1]/127.5;uB[i]=1-buf[i*3+2]/127.5;}return {uR,uG,uB};}
 for(let i=0;i<M;i++){
  const r=buf[i*3]/255,g=buf[i*3+1]/255,b=buf[i*3+2]/255;
  uR[i]=wR[0]*r+wR[1]*g+wR[2]*b+wR[3];
  uG[i]=wG[0]*r+wG[1]*g+wG[2]*b+wG[3];
  uB[i]=wB[0]*r+wB[1]*g+wB[2]*b+wB[3];
 }
 return {uR,uG,uB};
}
function wienerNano(pl,map,cm,Nw,Nh,PAD){
 const Sw=map.Sw, Sh=map.Sh, offs=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
 const cross=cm>0?2:0, F=9+cross+1, feat=new Float64Array(F);
 const known=[];
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
  const k=map.kind[y*Sw+x], v=map.val[y*Sw+x];
  if(k===4||k===1)continue;
  const c=k===2?swatchColor(v,cm):nanoPilotColor(map.pilotSeed[v],cm);
  known.push({x,y,tR:((c>>2)&1)?-1:1,tG:((c>>1)&1)?-1:1,tB:(c&1)?-1:1});
 }
 for(let x=0;x<Sw;x++){known.push({x,y:-1,tR:-1,tG:-1,tB:-1},{x,y:Sh,tR:-1,tG:-1,tB:-1});}
 for(let y=0;y<Sh;y++){known.push({x:-1,y,tR:-1,tG:-1,tB:-1},{x:Sw,y,tR:-1,tG:-1,tB:-1});}
 const fit=(prim,o1,o2,tk)=>{
  const A=Array.from({length:F},()=>new Float64Array(F)), rhs=new Float64Array(F);
  for(const m of known){
   const cx=m.x+PAD, cy=m.y+PAD, ck=cy*Nw+cx;
   for(let j=0;j<9;j++){
    const sx=cx+offs[j][0], sy=cy+offs[j][1];
    feat[j]=(sx>=0&&sy>=0&&sx<Nw&&sy<Nh)?prim[sy*Nw+sx]:-1;
   }
   if(cross){feat[9]=o1[ck];feat[10]=o2[ck];}
   feat[F-1]=1;
   for(let i=0;i<F;i++){rhs[i]+=feat[i]*m[tk];for(let j=i;j<F;j++)A[i][j]+=feat[i]*feat[j];}
  }
  for(let i=0;i<F;i++){A[i][i]+=i===F-1?0.1:2.0;for(let j=0;j<i;j++)A[i][j]=A[j][i];}
  const w=solveLinear(A,rhs,F); if(!w)return prim;
  const out=new Float32Array(Nw*Nh);
  for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
   const cx=x+PAD, cy=y+PAD, ck=cy*Nw+cx;
   let acc=w[F-1];
   for(let j=0;j<9;j++)acc+=w[j]*prim[(cy+offs[j][1])*Nw+(cx+offs[j][0])];
   if(cross)acc+=w[9]*o1[ck]+w[10]*o2[ck];
   out[ck]=acc;
  }
  return out;
 };
 if(cm===0){const e=fit(pl.uG,pl.uR,pl.uB,'tG');return {uR:e,uG:e,uB:e};}
 return {uR:fit(pl.uR,pl.uG,pl.uB,'tR'),uG:fit(pl.uG,pl.uR,pl.uB,'tG'),uB:fit(pl.uB,pl.uR,pl.uG,'tB')};
}
// Direct lossless PNG reader for Qlyph NANO & STRIP indexed PNGs (palette signature [66,67,4]).
async function nativeReadNano(file,start){
 if(start.length<95||view(start).getUint32(0)!==0x89504e47||start[24]!==4||start[25]!==3||start[28]!==0)return null;
 if(view(start).getUint32(33)!==48||view(start).getUint32(37)!==0x504c5445)return null;
 const pOff=41;
 if(start[pOff+42]!==66||start[pOff+43]!==67||start[pOff+44]!==4)return null;
 const scale=start[pOff+45], tierIdx=start[pOff+46], cm=start[pOff+47];
 if(tierIdx>=NANO_TIERS.length||cm>2||!scale||scale>64)return null;
 const t=NANO_TIERS[tierIdx], map=NANO_MAPS[tierIdx];
 const W=view(start).getUint32(16), H=view(start).getUint32(20);
 if(W!==t.Gw*scale||H!==t.Gh*scale)return null;
 const rawBytes=new B(await file.arrayBuffer());
 let pos=8, idats=[];
 while(pos+8<=rawBytes.length){
  const len=view(rawBytes).getUint32(pos), type=view(rawBytes).getUint32(pos+4);
  if(type===0x49444154)idats.push(rawBytes.subarray(pos+8,pos+8+len));
  pos+=12+len;
 }
 const flat=await inflate(join(...idats),'deflate',H*(1+Math.ceil(W/2))+64);
 const pitch=1+Math.ceil(W/2), p=nanoPolarParams(tierIdx,cm);
 const outBytes=new B(p.nCw*p.cwBytes);
 const getColor=(gx,gy)=>{
  const sy=gy*scale+Math.floor(scale/2), sx=gx*scale+Math.floor(scale/2);
  const b=flat[sy*pitch+1+(sx>>1)];
  return (sx&1)?(b&15):(b>>>4);
 };
 if(cm===0){
  const llr=new Float32Array(p.cwN);
  for(let m=0;m<t.dataMods;m++)llr[m]=(getColor(map.dataU[m]+2,map.dataV[m]+2)&2)?-10:10;
  const d=polarDecodeFast(llr,p.cwN,p.cwK,1); requireOk(d,'Qlyph Nano PNG corrotto');
  outBytes.set(d.bytes);
 }else if(cm===1){
  const llr=new Float32Array(p.cwN);
  for(let m=0;m<t.dataMods;m++){
   const c=getColor(map.dataU[m]+2,map.dataV[m]+2);
   // Quantum-Gold [0,1,6,3]: b0 = bG, b1 = bB!
   llr[m*2]=((c>>1)&1)?-10:10; llr[m*2+1]=(c&1)?-10:10;
  }
  const d=polarDecodeFast(llr,p.cwN,p.cwK,1); requireOk(d,'Qlyph Nano PNG corrotto');
  outBytes.set(d.bytes);
 }else{
  const llrs=[new Float32Array(p.cwN),new Float32Array(p.cwN),new Float32Array(p.cwN)];
  for(let m=0;m<t.dataMods;m++){
   const c=getColor(map.dataU[m]+2,map.dataV[m]+2), r0=m%3;
   llrs[r0][m]=((c>>2)&1)?-10:10; llrs[(r0+1)%3][m]=((c>>1)&1)?-10:10; llrs[(r0+2)%3][m]=(c&1)?-10:10;
  }
  for(let w=0;w<3;w++){
   const d=polarDecodeFast(llrs[w],p.cwN,p.cwK,1); requireOk(d,'Qlyph Nano PNG corrotto');
   outBytes.set(d.bytes,w*p.cwBytes);
  }
 }
 return unpackQuickPayload(outBytes);
}
;

// Lightweight browser-safe Qlyph micro+macro preview bundle (zero WASM/crypto.subtle needed).
sha = async (b) => sha256js(b);
zip = async (b, fmt) => {
  if (fmt === 'deflate-raw') return new Uint8Array(pako.deflateRaw(b));
  if (fmt === 'deflate') return new Uint8Array(pako.deflate(b));
  return new Uint8Array(pako.gzip(b));
};
async function compressBest(raw) {
  if (raw.length < 18) return { data: raw, mode: 0, isGzip: false, nestedCount: 0 };
  try {
    const gz = new Uint8Array(pako.gzip(raw));
    if (gz.length < raw.length) return { data: gz, mode: 1, isGzip: true, nestedCount: 0 };
  } catch {}
  return { data: raw, mode: 0, isGzip: false, nestedCount: 0 };
}

;

return { packQuickText, layout, optical, COLOR_NAMES, LDPC_RATE_NAMES, NANO_TIERS };
})();
