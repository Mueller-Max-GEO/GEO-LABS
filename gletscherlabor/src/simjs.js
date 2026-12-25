
  var bufferView;
  var base64ReverseLookup = new Uint8Array(123/*'z'+1*/);
  for (var i = 25; i >= 0; --i) {
    base64ReverseLookup[48+i] = 52+i; // '0-9'
    base64ReverseLookup[65+i] = i; // 'A-Z'
    base64ReverseLookup[97+i] = 26+i; // 'a-z'
  }
  base64ReverseLookup[43] = 62; // '+'
  base64ReverseLookup[47] = 63; // '/'
  /** @noinline Inlining this function would mean expanding the base64 string 4x times in the source code, which Closure seems to be happy to do. */
  function base64DecodeToExistingUint8Array(uint8Array, offset, b64) {
    var b1, b2, i = 0, j = offset, bLength = b64.length, end = offset + (bLength*3>>2) - (b64[bLength-2] == '=') - (b64[bLength-1] == '=');
    for (; i < bLength; i += 4) {
      b1 = base64ReverseLookup[b64.charCodeAt(i+1)];
      b2 = base64ReverseLookup[b64.charCodeAt(i+2)];
      uint8Array[j++] = base64ReverseLookup[b64.charCodeAt(i)] << 2 | b1 >> 4;
      if (j < end) uint8Array[j++] = b1 << 4 | b2 >> 2;
      if (j < end) uint8Array[j++] = b2 << 6 | base64ReverseLookup[b64.charCodeAt(i+3)];
    }
  }
function initActiveSegments(imports) {
  base64DecodeToExistingUint8Array(bufferView, 1048577, "ARAAAHISAADjFAAAVBcAAMUZAAA2HAAApx4AABghAACJIwAA+iUAAGsoAADcKgAATS0AAL4vAAAvMgAAx2wAYAAQAAA4bwBAPm8AgERvAMBKbwCgTG8AoL1xAKAudA==");
  base64DecodeToExistingUint8Array(bufferView, 1048672, "XynLu83MTECamZk/F7fROoKo+zYoKTA3F7fROQAAgD8AAAAAAIBFRQAAAEHNzAw/F7fROG8SgzuamRk/zczMPQAAgD8AAIA/Urgevw==");
}

  var scratchBuffer = new ArrayBuffer(16);
  var i32ScratchView = new Int32Array(scratchBuffer);
  var f32ScratchView = new Float32Array(scratchBuffer);
  var f64ScratchView = new Float64Array(scratchBuffer);
  
  function wasm2js_scratch_store_i32(index, value) {
    i32ScratchView[index] = value;
  }
      
  function wasm2js_scratch_load_f64() {
    return f64ScratchView[0];
  }
      
function asmFunc(imports) {
 var buffer = new ArrayBuffer(9306112);
 var HEAP8 = new Int8Array(buffer);
 var HEAP16 = new Int16Array(buffer);
 var HEAP32 = new Int32Array(buffer);
 var HEAPU8 = new Uint8Array(buffer);
 var HEAPU16 = new Uint16Array(buffer);
 var HEAPU32 = new Uint32Array(buffer);
 var HEAPF32 = new Float32Array(buffer);
 var HEAPF64 = new Float64Array(buffer);
 var Math_imul = Math.imul;
 var Math_fround = Math.fround;
 var Math_abs = Math.abs;
 var Math_clz32 = Math.clz32;
 var Math_min = Math.min;
 var Math_max = Math.max;
 var Math_floor = Math.floor;
 var Math_ceil = Math.ceil;
 var Math_trunc = Math.trunc;
 var Math_sqrt = Math.sqrt;
 function init($0, $1, $2) {
  $0 = $0 | 0;
  $1 = $1 | 0;
  $2 = Math_fround($2);
  var $3 = 0.0, $4 = 0.0, $5 = 0.0, $6 = 0, wasm2js_i32$0 = 0, wasm2js_f32$0 = Math_fround(0);
  HEAP32[262201] = $1;
  HEAP32[262200] = $0;
  HEAPF32[262203] = $2;
  HEAP32[262202] = Math_imul($0, $1);
  if (!HEAPU8[9276484]) {
   HEAP8[9276484] = 1;
   $1 = -2560;
   while (1) {
    $5 = +($1 | 0);
    $4 = $5 * .00390625;
    $3 = 1.0 / (Math_abs($4) * .2316418882663604 + 1.0);
    $3 = $3 * exp_($5 * -1.9531249999999996e-03 * $4) * (((($3 * -1.061405429 + 1.453152027) * $3 + -1.421413741) * $3 + .284496736) * $3 + -.254829592) + 1.0;
    $3 = ($4 < 0.0 ? -$3 : $3) * .5 + .5;
    HEAPF32[$6 + 7935728 >> 2] = $3;
    (wasm2js_i32$0 = $6 + 9276496 | 0, wasm2js_f32$0 = Math_fround($3 * $4 + exp_($5 * -.001953125 * $4) * .3989422804014327)), HEAPF32[wasm2js_i32$0 >> 2] = wasm2js_f32$0;
    $6 = $6 + 4 | 0;
    $1 = $1 + 1 | 0;
    if (($1 | 0) != 2561) {
     continue
    }
    break;
   };
   HEAPF32[1989053] = HEAPF32[1989052];
   HEAPF32[2324245] = HEAPF32[2324244];
  }
  HEAP32[262205] = 0;
  HEAP32[262204] = 0;
 }
 
 function exp_($0) {
  var $1 = 0.0, $2 = 0, $3 = 0.0, $4 = 0.0, $5 = 0.0, $6 = 0.0, $7 = 0.0, $8 = 0.0, $9 = 0.0, $10 = 0.0, $11 = 0.0, $12 = 0.0, $13 = 0.0, $14 = 0.0, $15 = 0.0, $16 = 0.0;
  $1 = ($0 < 0.0 ? -.5 : .5) + $0 * 1.4426950408889634;
  block1 : {
   if (Math_abs($1) < 2147483648.0) {
    $2 = ~~$1;
    break block1;
   }
   $2 = -2147483648;
  }
  if (($2 | 0) >= -1e3) {
   wasm2js_scratch_store_i32(0, 0);
   wasm2js_scratch_store_i32(1, $2 + 1023 << 20);
   $0 = $0 + +($2 | 0) * -.6931471805599453;
   $3 = $0 * $0 * .5;
   $1 = $3 * $0 * .3333333333333333;
   $4 = $1 * $0 * .25;
   $5 = $4 * $0 * .2;
   $6 = $5 * $0 * .16666666666666666;
   $7 = $6 * $0 * .14285714285714285;
   $8 = $7 * $0 * .125;
   $9 = $8 * $0 * .1111111111111111;
   $10 = $9 * $0 * .1;
   $11 = $10 * $0 * .09090909090909091;
   $12 = $11 * $0 * .08333333333333333;
   $13 = $12 * $0 * .07692307692307693;
   $14 = $13 * $0 * .07142857142857142;
   $15 = $14 * $0 * .06666666666666667;
   $16 = $15 * $0 * .0625;
   $0 = ($16 * $0 * .058823529411764705 + ($16 + ($15 + ($14 + ($13 + ($12 + ($11 + ($10 + ($9 + ($8 + ($7 + ($6 + ($5 + ($4 + ($1 + ($3 + ($0 + 1.0))))))))))))))))) * +wasm2js_scratch_load_f64();
  } else {
   $0 = 0.0
  }
  return $0;
 }
 
 function ptr($0) {
  $0 = $0 | 0;
  return HEAP32[($0 << 2) - -1048576 >> 2];
 }
 
 function getsub() {
  return HEAP32[262204];
 }
 
 function setsub($0) {
  $0 = $0 | 0;
  HEAP32[262204] = $0;
 }
 
 function nsteps() {
  return HEAP32[1943528];
 }
 
 function step($0, $1, $2, $3, $4) {
  $0 = Math_fround($0);
  $1 = Math_fround($1);
  $2 = Math_fround($2);
  $3 = Math_fround($3);
  $4 = $4 | 0;
  var $5 = 0, $6 = 0, $7 = 0, $8 = 0, $9 = 0, $10 = Math_fround(0), $11 = 0, $12 = 0, $13 = Math_fround(0), $14 = 0, $15 = 0, $16 = 0, $17 = 0, $18 = 0, $19 = Math_fround(0), $20 = 0, $21 = Math_fround(0), $22 = Math_fround(0), $23 = 0, $24 = 0, $25 = Math_fround(0), $26 = Math_fround(0), $27 = Math_fround(0), $28 = 0, $29 = 0, $30 = Math_fround(0), $31 = Math_fround(0), $32 = 0, $33 = Math_fround(0), $34 = Math_fround(0), $35 = 0, $36 = Math_fround(0), $37 = Math_fround(0), $38 = Math_fround(0), $39 = Math_fround(0), $40 = Math_fround(0), $41 = 0, $42 = Math_fround(0), $43 = Math_fround(0), $44 = Math_fround(0), $45 = 0, $46 = Math_fround(0), $47 = Math_fround(0), $48 = 0, $49 = Math_fround(0), $50 = 0, $51 = 0, $52 = 0, $53 = 0, $54 = 0, $55 = 0, $56 = 0, $57 = 0, $58 = 0, $59 = 0, $60 = 0, $61 = 0, $62 = 0, $63 = 0, $64 = 0, $65 = 0, $66 = 0, $67 = 0, $68 = 0, $69 = 0, $70 = 0, $71 = 0;
  $20 = HEAP32[262202];
  $35 = HEAP32[262204];
  if (!$35) {
   block1 : {
    if (($20 | 0) <= 0) {
     break block1
    }
    if (($20 | 0) != 1) {
     $9 = $20 & 1;
     $6 = $20 & 2147483646;
     while (1) {
      $7 = $5 + 1688832 | 0;
      $19 = HEAPF32[$7 >> 2];
      HEAP32[$7 >> 2] = 0;
      $7 = $5 + 2008832 | 0;
      $21 = HEAPF32[$7 >> 2];
      HEAP32[$7 >> 2] = 0;
      HEAPF32[$5 + 2168832 >> 2] = $21;
      $7 = $5 + 1688836 | 0;
      $21 = HEAPF32[$7 >> 2];
      HEAP32[$7 >> 2] = 0;
      $7 = $5 + 2008836 | 0;
      $22 = HEAPF32[$7 >> 2];
      HEAP32[$7 >> 2] = 0;
      HEAPF32[$5 + 2168836 >> 2] = $22;
      $7 = $5 + 1848832 | 0;
      HEAPF32[$7 >> 2] = $19 + HEAPF32[$7 >> 2];
      $7 = $5 + 1848836 | 0;
      HEAPF32[$7 >> 2] = $21 + HEAPF32[$7 >> 2];
      $5 = $5 + 8 | 0;
      $11 = $11 + 2 | 0;
      if (($6 | 0) != ($11 | 0)) {
       continue
      }
      break;
     };
     if (!$9) {
      break block1
     }
    }
    $9 = $11 << 2;
    $19 = HEAPF32[$9 + 1688832 >> 2];
    HEAP32[$9 + 1688832 >> 2] = 0;
    $21 = HEAPF32[$9 + 2008832 >> 2];
    HEAP32[$9 + 2008832 >> 2] = 0;
    HEAPF32[$9 + 2168832 >> 2] = $21;
    HEAPF32[$9 + 1848832 >> 2] = $19 + HEAPF32[$9 + 1848832 >> 2];
   }
   $5 = -1600;
   while (1) {
    $9 = $5 + 7290432 | 0;
    $19 = HEAPF32[$9 >> 2];
    HEAP32[$9 >> 2] = 0;
    $9 = $5 + 7775728 | 0;
    $21 = HEAPF32[$9 >> 2];
    HEAP32[$9 >> 2] = 0;
    HEAPF32[$5 + 7293632 >> 2] = $21;
    $9 = $5 + 7290436 | 0;
    $21 = HEAPF32[$9 >> 2];
    HEAP32[$9 >> 2] = 0;
    $9 = $5 + 7775732 | 0;
    $22 = HEAPF32[$9 >> 2];
    HEAP32[$9 >> 2] = 0;
    HEAPF32[$5 + 7293636 >> 2] = $22;
    $9 = $5 + 7292032 | 0;
    HEAPF32[$9 >> 2] = $19 + HEAPF32[$9 >> 2];
    $9 = $5 + 7292036 | 0;
    HEAPF32[$9 >> 2] = $21 + HEAPF32[$9 >> 2];
    $5 = $5 + 8 | 0;
    if ($5) {
     continue
    }
    break;
   };
  }
  $31 = Math_fround(Math_fround(Math_fround($1 * Math_fround(5.000000237487257e-04)) * Math_fround($3 + Math_fround(1.0))) * HEAPF32[262175]);
  $21 = Math_fround(Math_fround($2 + $0) + HEAPF32[262176]);
  $22 = HEAPF32[262177];
  $33 = HEAPF32[262168];
  block4 : {
   if (($20 | 0) <= 0) {
    $0 = HEAPF32[262169];
    $3 = Math_fround($0 * Math_fround(15.21875));
    $10 = HEAPF32[262170];
    $34 = HEAPF32[262174];
    $36 = HEAPF32[262178];
    $37 = HEAPF32[262173];
    $38 = HEAPF32[262172];
    $2 = HEAPF32[262171];
    break block4;
   }
   $9 = Math_imul($35, 16e4) + 3288832 | 0;
   $5 = 0;
   $0 = HEAPF32[262169];
   $2 = Math_fround(Math_fround(1.0) / $0);
   $10 = HEAPF32[262170];
   $34 = HEAPF32[262174];
   $11 = $20;
   while (1) {
    $3 = Math_fround(Math_fround(Math_fround(HEAPF32[$5 + 1048832 >> 2] - $22) + HEAPF32[$5 + 1368832 >> 2]) + HEAPF32[$5 + 1208832 >> 2]);
    $1 = Math_fround(Math_fround(Math_fround(Math_fround($10 - Math_fround(Math_fround($21 + HEAPF32[$5 + 2968832 >> 2]) + Math_fround($33 * $3))) * Math_fround(256.0)) * $2) + Math_fround(2560.0));
    $1 = $1 < Math_fround(0.0) ? Math_fround(0.0) : $1;
    $1 = $1 > Math_fround(5119.990234375) ? Math_fround(5119.990234375) : $1;
    $19 = Math_fround($1 - Math_fround(Math_trunc($1)));
    if (Math_fround(Math_abs($1)) < Math_fround(2147483648.0)) {
     $7 = ~~$1
    } else {
     $7 = -2147483648
    }
    $6 = $7 << 2;
    $1 = HEAPF32[$6 + 7935728 >> 2];
    $1 = Math_fround(Math_fround(Math_fround(Math_max(Math_fround(Math_fround($3 * $34) + Math_fround(1.0)), Math_fround(.30000001192092896))) * $31) * Math_fround(Math_fround($19 * Math_fround(HEAPF32[$6 + 7935732 >> 2] - $1)) + $1));
    HEAPF32[$5 + 8916480 >> 2] = $1;
    HEAPF32[$5 + 7956480 >> 2] = $1 * HEAPF32[$5 + 2808832 >> 2];
    $5 = $5 + 4 | 0;
    $11 = $11 - 1 | 0;
    if ($11) {
     continue
    }
    break;
   };
   $1 = HEAPF32[262179];
   $11 = $20;
   $5 = 0;
   while (1) {
    $6 = HEAP32[$5 + 7128832 >> 2];
    block7 : {
     if (($6 | 0) < 0) {
      break block7
     }
     $2 = HEAPF32[$5 + 2808832 >> 2];
     if ($2 >= Math_fround(1.0)) {
      break block7
     }
     $6 = $6 << 2;
     HEAPF32[$6 + 7956480 >> 2] = Math_fround(Math_fround(Math_fround(Math_fround(1.0) - $2) * $1) * HEAPF32[$5 + 8916480 >> 2]) + HEAPF32[$6 + 7956480 >> 2];
    }
    $5 = $5 + 4 | 0;
    $11 = $11 - 1 | 0;
    if ($11) {
     continue
    }
    break;
   };
   $46 = Math_fround(Math_fround(1.0) / $0);
   $3 = Math_fround($0 * Math_fround(15.21875));
   $5 = 0;
   $47 = Math_fround(Math_fround(1.0) / HEAPF32[262183]);
   $36 = HEAPF32[262178];
   $42 = Math_fround(Math_fround(.0416666679084301) / $36);
   $27 = Math_fround($42 * Math_fround(1.1111111640930176));
   $37 = HEAPF32[262173];
   $38 = HEAPF32[262172];
   $2 = HEAPF32[262171];
   $11 = $20;
   while (1) {
    $7 = $5 + 1208832 | 0;
    $19 = HEAPF32[$7 >> 2];
    $1 = Math_fround(Math_fround(Math_fround(HEAPF32[$5 + 2968832 >> 2] + $21) + Math_fround(Math_fround(Math_fround(Math_fround(HEAPF32[$5 + 1048832 >> 2] - $22) + HEAPF32[$5 + 1368832 >> 2]) + $19) * $33)) * $46);
    if (!($1 > Math_fround(10.0))) {
     $1 = Math_fround(Math_fround($1 * Math_fround(256.0)) + Math_fround(2560.0));
     $1 = $1 < Math_fround(0.0) ? Math_fround(0.0) : $1;
     $1 = $1 > Math_fround(5119.990234375) ? Math_fround(5119.990234375) : $1;
     $25 = Math_fround($1 - Math_fround(Math_trunc($1)));
     if (Math_fround(Math_abs($1)) < Math_fround(2147483648.0)) {
      $6 = ~~$1
     } else {
      $6 = -2147483648
     }
     $6 = $6 << 2;
     $1 = HEAPF32[$6 + 9276496 >> 2];
     $1 = Math_fround(Math_fround(Math_fround(HEAPF32[$6 + 9276500 >> 2] - $1) * $25) + $1);
    }
    $13 = Math_fround($1 * $3);
    $26 = HEAPF32[$5 + $9 >> 2];
    $25 = Math_fround(Math_fround($26 * $38) + $2);
    $30 = HEAPF32[$5 + 7956480 >> 2];
    $6 = $5 + 1688832 | 0;
    $43 = Math_fround($30 + HEAPF32[$6 >> 2]);
    $1 = Math_fround(Math_min(Math_fround($13 * $25), $43));
    $8 = $5 + 1848832 | 0;
    $39 = HEAPF32[$8 >> 2];
    $13 = Math_fround($13 - Math_fround($1 / $25));
    $26 = Math_fround(Math_fround($26 * $37) + $2);
    $40 = Math_fround(Math_fround($26 + $25) * Math_fround(.5));
    $25 = Math_fround(Math_min($39, Math_fround($13 * $40)));
    $13 = Math_fround(Math_fround($13 - Math_fround($25 / $40)) * $26);
    $14 = $5 + 7294112 | 0;
    $40 = HEAPF32[$14 >> 2];
    $49 = Math_fround(Math_min(Math_fround($19 * Math_fround(.8999999761581421)), Math_fround($13 / Math_fround(Math_fround($40 * $47) + Math_fround(1.0)))));
    $26 = Math_fround($49 * Math_fround(1.1111111640930176));
    $43 = Math_fround($43 - $1);
    $13 = Math_fround($39 - $25);
    if (!($19 <= Math_fround(0.0))) {
     $17 = $14;
     $14 = $5 + 1528832 | 0;
     $39 = HEAPF32[$14 >> 2];
     $44 = Math_fround(Math_fround(Math_fround(Math_min(Math_fround($26 / $19), Math_fround(1.0))) * Math_fround(.05000000074505806)) * $39);
     HEAPF32[$17 >> 2] = $44 + $40;
     HEAPF32[$14 >> 2] = $39 - $44;
    }
    HEAPF32[$6 >> 2] = $43;
    HEAPF32[$8 >> 2] = $13 - Math_fround($13 * $42);
    $1 = Math_fround(Math_fround($25 + $1) + $49);
    HEAPF32[$5 + 7454112 >> 2] = $1;
    $19 = Math_fround($19 - $26);
    HEAPF32[$7 >> 2] = ($19 < Math_fround(0.0) ? Math_fround(0.0) : $19) + Math_fround($27 * $13);
    $6 = $5 + 2008832 | 0;
    HEAPF32[$6 >> 2] = Math_fround($30 - $1) + HEAPF32[$6 >> 2];
    $5 = $5 + 4 | 0;
    $11 = $11 - 1 | 0;
    if ($11) {
     continue
    }
    break;
   };
  }
  $25 = Math_fround(Math_fround(1.0) / $36);
  $19 = Math_fround(Math_fround(1.0) / $0);
  $13 = Math_fround(Math_fround(2.0e3) - $22);
  $6 = 0;
  $36 = Math_fround(HEAPF32[262186] + $21);
  $9 = Math_imul($35, 20) + 7293632 | 0;
  $7 = 0;
  while (1) {
   $0 = HEAPF32[$9 + ($7 << 2) >> 2];
   $26 = Math_fround(Math_fround($0 * $37) + $2);
   $0 = Math_fround(Math_fround($0 * $38) + $2);
   $1 = Math_fround($26 + $0);
   $21 = Math_fround(Math_fround(1.0) / $1);
   $46 = Math_fround($1 * Math_fround(.5));
   $47 = Math_fround(Math_fround(1.0) / $0);
   $42 = Math_fround($0 * $3);
   $5 = $6;
   $11 = 0;
   while (1) {
    $1 = Math_fround(Math_fround(Math_fround($11 >>> 0) * Math_fround(25.0)) + $13);
    $27 = Math_fround($36 + Math_fround($1 * $33));
    $0 = Math_fround(Math_fround(Math_fround(Math_fround($10 - $27) * Math_fround(256.0)) * $19) + Math_fround(2560.0));
    $0 = $0 < Math_fround(0.0) ? Math_fround(0.0) : $0;
    $0 = $0 > Math_fround(5119.990234375) ? Math_fround(5119.990234375) : $0;
    $22 = Math_fround($0 - Math_fround(Math_trunc($0)));
    if (Math_fround(Math_abs($0)) < Math_fround(2147483648.0)) {
     $8 = ~~$0
    } else {
     $8 = -2147483648
    }
    $8 = $8 << 2;
    $0 = HEAPF32[$8 + 7935728 >> 2];
    $22 = Math_fround(Math_fround(Math_fround(Math_max(Math_fround(Math_fround($1 * $34) + Math_fround(1.0)), Math_fround(.30000001192092896))) * $31) * Math_fround(Math_fround($22 * Math_fround(HEAPF32[$8 + 7935732 >> 2] - $0)) + $0));
    $0 = Math_fround($27 * $19);
    if (!($0 > Math_fround(10.0))) {
     $0 = Math_fround(Math_fround($0 * Math_fround(256.0)) + Math_fround(2560.0));
     $0 = $0 < Math_fround(0.0) ? Math_fround(0.0) : $0;
     $0 = $0 > Math_fround(5119.990234375) ? Math_fround(5119.990234375) : $0;
     $1 = Math_fround($0 - Math_fround(Math_trunc($0)));
     if (Math_fround(Math_abs($0)) < Math_fround(2147483648.0)) {
      $8 = ~~$0
     } else {
      $8 = -2147483648
     }
     $8 = $8 << 2;
     $0 = HEAPF32[$8 + 9276496 >> 2];
     $0 = Math_fround(Math_fround(Math_fround(HEAPF32[$8 + 9276500 >> 2] - $0) * $1) + $0);
    }
    $8 = $5 + 7288832 | 0;
    $27 = Math_fround(HEAPF32[$8 >> 2] + $22);
    $1 = Math_fround(Math_min($27, Math_fround($42 * $0)));
    HEAPF32[$8 >> 2] = $27 - $1;
    $8 = $5 + 7290432 | 0;
    $30 = HEAPF32[$8 >> 2];
    $27 = Math_fround(Math_fround($0 * $3) - Math_fround($1 * $47));
    $0 = Math_fround(Math_min($30, Math_fround($46 * $27)));
    $30 = Math_fround($30 - $0);
    HEAPF32[$8 >> 2] = $30 + Math_fround(Math_fround($30 * Math_fround(-.0416666679084301)) * $25);
    $8 = $5 + 7774128 | 0;
    HEAPF32[$8 >> 2] = Math_fround($22 + HEAPF32[$8 >> 2]) + Math_fround(Math_fround($26 * Math_fround(Math_fround($0 * Math_fround($21 + $21)) - $27)) - Math_fround($1 + $0));
    $5 = $5 + 4 | 0;
    $11 = $11 + 1 | 0;
    if (($11 | 0) != 80) {
     continue
    }
    break;
   };
   $6 = $6 + 320 | 0;
   $7 = $7 + 1 | 0;
   if (($7 | 0) != 5) {
    continue
   }
   break;
  };
  block17 : {
   if (!$4) {
    break block17
   }
   block18 : {
    if (($20 | 0) <= 0) {
     break block18
    }
    $11 = $20 & 7;
    $5 = 0;
    if ($20 >>> 0 >= 8) {
     $4 = $20 & 2147483640;
     while (1) {
      $9 = $5 + 9076480 | 0;
      HEAP32[$9 >> 2] = 0;
      HEAP32[$9 + 4 >> 2] = 0;
      $5 = $5 + 8 | 0;
      if (($4 | 0) != ($5 | 0)) {
       continue
      }
      break;
     };
     if (!$11) {
      break block18
     }
    }
    $5 = $5 + 9076480 | 0;
    while (1) {
     HEAP8[$5 | 0] = 0;
     $5 = $5 + 1 | 0;
     $11 = $11 - 1 | 0;
     if ($11) {
      continue
     }
     break;
    };
   }
   $9 = 0;
   $24 = HEAP32[262201];
   block21 : {
    if (($24 | 0) <= 0) {
     HEAP32[2319120] = 0;
     break block21;
    }
    $15 = $24 - 1 | 0;
    $28 = $24 - 2 | 0;
    $23 = HEAP32[262200];
    $32 = $23 - 1 | 0;
    $12 = $23 - 2 | 0;
    $41 = ($23 | 0) <= 0;
    $8 = 0;
    while (1) {
     if (!$41) {
      $9 = $8 - 2 | 0;
      $7 = $9 >>> 0 > $8 >>> 0;
      $9 = $7 ? 0 : $9;
      $6 = Math_imul($23, $9) + 9076480 | 0;
      $18 = ($8 | 0) < ($28 | 0) ? $8 + 2 | 0 : $15;
      $4 = 0;
      $16 = (Math_imul($8, $23) << 2) + 1208832 | 0;
      while (1) {
       block23 : {
        if (HEAPF32[$16 + ($4 << 2) >> 2] <= Math_fround(.019999999552965164)) {
         break block23
        }
        if (($9 | 0) > ($18 | 0)) {
         break block23
        }
        $29 = ($4 | 0) < ($12 | 0) ? $4 + 2 | 0 : $32;
        $7 = $4 - 2 | 0;
        $11 = $4 >>> 0 >= $7 >>> 0 ? $7 : 0;
        $14 = $6;
        $7 = $9;
        while (1) {
         $5 = $11;
         if (($5 | 0) <= ($29 | 0)) {
          while (1) {
           HEAP8[$5 + $14 | 0] = 1;
           $45 = ($5 | 0) < ($29 | 0);
           $5 = $5 + 1 | 0;
           if ($45) {
            continue
           }
           break;
          }
         }
         $14 = $14 + $23 | 0;
         $5 = ($7 | 0) < ($18 | 0);
         $7 = $7 + 1 | 0;
         if ($5) {
          continue
         }
         break;
        };
       }
       $4 = $4 + 1 | 0;
       if (($23 | 0) != ($4 | 0)) {
        continue
       }
       break;
      };
     }
     $8 = $8 + 1 | 0;
     if (($8 | 0) != ($24 | 0)) {
      continue
     }
     break;
    };
    $9 = 0;
    HEAP32[2319120] = 0;
    if (($24 | 0) < 3) {
     break block21
    }
    $18 = $23 << 2;
    $8 = $18 + 4 | 0;
    $29 = ($23 | 0) < 3;
    $7 = 1;
    $4 = 1;
    while (1) {
     if (!$29) {
      $14 = 2;
      $5 = $7;
      $11 = $8;
      $6 = $9;
      while (1) {
       $28 = $5 + $23 | 0;
       block27 : {
        if (HEAPU8[$28 + 9076480 | 0]) {
         $9 = $6 + 1 | 0;
         HEAP32[2319120] = $9;
         HEAP32[($6 << 2) + 9116480 >> 2] = $28;
         $6 = $9;
         break block27;
        }
        HEAP32[$11 + 8276480 >> 2] = 0;
        HEAP32[$11 + 8116480 >> 2] = 0;
       }
       $5 = $5 + 1 | 0;
       $11 = $11 + 4 | 0;
       $14 = $14 + 1 | 0;
       if (($23 | 0) != ($14 | 0)) {
        continue
       }
       break;
      };
     }
     $7 = $7 + $23 | 0;
     $8 = $8 + $18 | 0;
     $4 = $4 + 1 | 0;
     if (($15 | 0) != ($4 | 0)) {
      continue
     }
     break;
    };
   }
   block28 : {
    if (($20 | 0) <= 0) {
     break block28
    }
    $11 = 0;
    if (($20 | 0) != 1) {
     $4 = $20 & 1;
     $6 = $20 & 2147483646;
     $5 = 0;
     while (1) {
      HEAPF32[$5 + 7614112 >> 2] = Math_fround(HEAPF32[$5 + 1368832 >> 2] + HEAPF32[$5 + 1048832 >> 2]) + HEAPF32[$5 + 1208832 >> 2];
      HEAPF32[$5 + 7614116 >> 2] = Math_fround(HEAPF32[$5 + 1368836 >> 2] + HEAPF32[$5 + 1048836 >> 2]) + HEAPF32[$5 + 1208836 >> 2];
      $5 = $5 + 8 | 0;
      $11 = $11 + 2 | 0;
      if (($6 | 0) != ($11 | 0)) {
       continue
      }
      break;
     };
     if (!$4) {
      break block28
     }
    }
    $4 = $11 << 2;
    HEAPF32[$4 + 7614112 >> 2] = Math_fround(HEAPF32[$4 + 1368832 >> 2] + HEAPF32[$4 + 1048832 >> 2]) + HEAPF32[$4 + 1208832 >> 2];
   }
   $60 = $24 & 2147483644;
   $23 = $24 & 3;
   $45 = $24 & 1;
   $61 = $9 & 2147483646;
   $62 = $9 & 1;
   $15 = HEAP32[262200];
   $63 = $15 << 4;
   $50 = 0 - ($24 & 2147483646) | 0;
   $4 = $15 - 2 | 0;
   $0 = HEAPF32[262203];
   $3 = Math_fround(Math_fround(1.0) / $0);
   $51 = $15 & 1;
   $52 = $15 & 2147483646;
   $33 = Math_fround(Math_fround(.25) / $0);
   $19 = Math_fround(HEAPF32[262185] * Math_fround(.21718470752239227));
   $21 = Math_fround(HEAPF32[262184] * Math_fround(2.0849731299676932e-05));
   $18 = $15 << 2;
   $53 = $18 - 4 | 0;
   $29 = $15 << 3;
   $54 = $29 - 8 | 0;
   $64 = $29 - 4 | 0;
   $55 = $18 + 4 | 0;
   $65 = $18 + 1208832 | 0;
   $66 = $18 + 7614112 | 0;
   $34 = Math_fround($0 * $0);
   $37 = Math_fround($34 * Math_fround(.2199999988079071));
   $28 = $24 - 1 | 0;
   $56 = Math_imul($15, $28);
   $32 = $56 << 2;
   $67 = $32 + 4 | 0;
   $11 = $24 - 2 | 0;
   $57 = Math_imul($15, $11) << 2;
   $68 = $57 + 4 | 0;
   $48 = $15 - 1 | 0;
   $69 = ($48 << 2) + 1208832 | 0;
   $70 = $32 + 2488832 | 0;
   $71 = $32 + 2648832 | 0;
   $41 = HEAP32[1943528];
   $38 = HEAPF32[262181];
   $25 = HEAPF32[262180];
   $22 = Math_fround(0.0);
   while (1) {
    $14 = ($9 | 0) <= 0;
    block31 : {
     if ($14) {
      $0 = Math_fround(9.999999974752427e-07);
      break block31;
     }
     $7 = 0;
     block33 : {
      if (($9 | 0) != 1) {
       $5 = 9116480;
       while (1) {
        $6 = HEAP32[$5 >> 2] << 2;
        HEAPF32[$6 + 7614112 >> 2] = Math_fround(HEAPF32[$6 + 1368832 >> 2] + HEAPF32[$6 + 1048832 >> 2]) + HEAPF32[$6 + 1208832 >> 2];
        $6 = HEAP32[$5 + 4 >> 2] << 2;
        HEAPF32[$6 + 7614112 >> 2] = Math_fround(HEAPF32[$6 + 1368832 >> 2] + HEAPF32[$6 + 1048832 >> 2]) + HEAPF32[$6 + 1208832 >> 2];
        $5 = $5 + 8 | 0;
        $7 = $7 + 2 | 0;
        if (($61 | 0) != ($7 | 0)) {
         continue
        }
        break;
       };
       if (!$62) {
        break block33
       }
      }
      $6 = HEAP32[($7 << 2) + 9116480 >> 2] << 2;
      HEAPF32[$6 + 7614112 >> 2] = Math_fround(HEAPF32[$6 + 1368832 >> 2] + HEAPF32[$6 + 1048832 >> 2]) + HEAPF32[$6 + 1208832 >> 2];
     }
     $0 = Math_fround(9.999999974752427e-07);
     $7 = 9116480;
     $8 = $9;
     while (1) {
      $5 = HEAP32[$7 >> 2];
      $12 = $5 + 1 << 2;
      $6 = $5 << 2;
      $13 = HEAPF32[$6 + 1208832 >> 2];
      $1 = Math_fround(Math_fround(HEAPF32[$12 + 1208832 >> 2] + $13) * Math_fround(.5));
      if ($1 <= Math_fround(.009999999776482582)) {
       $1 = Math_fround(0.0)
      } else {
       $10 = Math_fround($1 * $1);
       $44 = Math_fround(Math_fround($10 * $1) * Math_fround(Math_fround($10 * $21) + $19));
       $16 = $6 + $66 | 0;
       $1 = Math_fround(HEAPF32[$16 >> 2] + HEAPF32[$16 + 4 >> 2]);
       $16 = $5 - $15 << 2;
       $1 = Math_fround(Math_fround($1 - Math_fround(HEAPF32[$16 + 7614116 >> 2] + HEAPF32[$16 + 7614112 >> 2])) * $33);
       $2 = Math_fround($1 * $1);
       $1 = Math_fround(Math_fround(HEAPF32[$12 + 7614112 >> 2] - HEAPF32[$6 + 7614112 >> 2]) * $3);
       $10 = Math_fround($2 + Math_fround($1 * $1));
       $10 = Math_fround($44 * ($10 > Math_fround(.36000001430511475) ? Math_fround(.36000001430511475) : $10));
       $10 = $10 > Math_fround(36.0e4) ? Math_fround(36.0e4) : $10;
       $0 = $0 < $10 ? $10 : $0;
       $1 = Math_fround($10 * Math_fround(-$1));
      }
      HEAPF32[$6 + 8116480 >> 2] = $1;
      $17 = $6 + 8276480 | 0;
      $5 = $5 + $15 << 2;
      $1 = Math_fround(Math_fround(HEAPF32[$5 + 1208832 >> 2] + $13) * Math_fround(.5));
      if ($1 <= Math_fround(.009999999776482582)) {
       $1 = Math_fround(0.0)
      } else {
       $2 = Math_fround($1 * $1);
       $13 = Math_fround(Math_fround($2 * $1) * Math_fround(Math_fround($2 * $21) + $19));
       $1 = Math_fround(Math_fround(Math_fround(HEAPF32[$12 + 7614112 >> 2] + HEAPF32[$5 + 7614116 >> 2]) - Math_fround(HEAPF32[$5 + 7614108 >> 2] + HEAPF32[$6 + 7614108 >> 2])) * $33);
       $2 = Math_fround($1 * $1);
       $1 = Math_fround(Math_fround(HEAPF32[$5 + 7614112 >> 2] - HEAPF32[$6 + 7614112 >> 2]) * $3);
       $2 = Math_fround($2 + Math_fround($1 * $1));
       $2 = Math_fround($13 * ($2 > Math_fround(.36000001430511475) ? Math_fround(.36000001430511475) : $2));
       $2 = $2 > Math_fround(36.0e4) ? Math_fround(36.0e4) : $2;
       $0 = $0 < $2 ? $2 : $0;
       $1 = Math_fround($2 * Math_fround(-$1));
      }
      HEAPF32[$17 >> 2] = $1;
      $7 = $7 + 4 | 0;
      $8 = $8 - 1 | 0;
      if ($8) {
       continue
      }
      break;
     };
    }
    $58 = ($15 | 0) < 3;
    if (!$58) {
     $5 = 0;
     $7 = $4;
     while (1) {
      $1 = HEAPF32[$5 + 1208836 >> 2];
      $10 = Math_fround(Math_fround(HEAPF32[$5 + 1368836 >> 2] + HEAPF32[$5 + 1048836 >> 2]) + $1);
      HEAPF32[$5 + 7614116 >> 2] = $10;
      $2 = Math_fround(0.0);
      $8 = $5 + 8276484 | 0;
      $6 = $5 + $55 | 0;
      $1 = Math_fround(Math_fround($1 + HEAPF32[$6 + 1208832 >> 2]) * Math_fround(.5));
      if ($1 <= Math_fround(.009999999776482582)) {
       $1 = Math_fround(0.0)
      } else {
       $13 = Math_fround($1 * $1);
       $13 = Math_fround(Math_fround($13 * $1) * Math_fround(Math_fround($13 * $21) + $19));
       $1 = Math_fround(Math_fround(HEAPF32[$6 + 7614112 >> 2] - $10) * $3);
       $10 = Math_fround($1 * $1);
       $10 = Math_fround($13 * ($10 > Math_fround(.36000001430511475) ? Math_fround(.36000001430511475) : $10));
       $10 = $10 > Math_fround(36.0e4) ? Math_fround(36.0e4) : $10;
       $0 = $0 < $10 ? $10 : $0;
       $1 = Math_fround($10 * Math_fround(-$1));
       $1 = $1 > Math_fround(0.0) ? Math_fround(0.0) : $1;
      }
      HEAPF32[$8 >> 2] = $1;
      $6 = $5 + $67 | 0;
      $1 = HEAPF32[$6 + 1208832 >> 2];
      $10 = Math_fround(Math_fround(HEAPF32[$6 + 1368832 >> 2] + HEAPF32[$6 + 1048832 >> 2]) + $1);
      HEAPF32[$6 + 7614112 >> 2] = $10;
      $6 = $5 + $68 | 0;
      $1 = Math_fround(Math_fround($1 + HEAPF32[$6 + 1208832 >> 2]) * Math_fround(.5));
      if (!($1 <= Math_fround(.009999999776482582))) {
       $2 = Math_fround($1 * $1);
       $13 = Math_fround(Math_fround($2 * $1) * Math_fround(Math_fround($2 * $21) + $19));
       $1 = Math_fround(Math_fround($10 - HEAPF32[$6 + 7614112 >> 2]) * $3);
       $2 = Math_fround($1 * $1);
       $2 = Math_fround($13 * ($2 > Math_fround(.36000001430511475) ? Math_fround(.36000001430511475) : $2));
       $2 = $2 > Math_fround(36.0e4) ? Math_fround(36.0e4) : $2;
       $0 = $0 < $2 ? $2 : $0;
       $1 = Math_fround($2 * Math_fround(-$1));
       $2 = $1 < Math_fround(0.0) ? Math_fround(0.0) : $1;
      }
      HEAPF32[$6 + 8276480 >> 2] = $2;
      $5 = $5 + 4 | 0;
      $7 = $7 - 1 | 0;
      if ($7) {
       continue
      }
      break;
     };
    }
    $59 = ($24 | 0) < 3;
    if (!$59) {
     $6 = 0;
     $8 = $11;
     while (1) {
      $7 = $6 + $18 | 0;
      $1 = HEAPF32[$7 + 1208832 >> 2];
      $10 = Math_fround(Math_fround(HEAPF32[$7 + 1368832 >> 2] + HEAPF32[$7 + 1048832 >> 2]) + $1);
      HEAPF32[$7 + 7614112 >> 2] = $10;
      $5 = $7 + 8116480 | 0;
      $1 = Math_fround(Math_fround($1 + HEAPF32[$7 + 1208836 >> 2]) * Math_fround(.5));
      if ($1 <= Math_fround(.009999999776482582)) {
       $1 = Math_fround(0.0)
      } else {
       $13 = Math_fround($1 * $1);
       $2 = Math_fround(Math_fround($13 * $1) * Math_fround(Math_fround($13 * $21) + $19));
       $1 = Math_fround(Math_fround(HEAPF32[($6 + $18 | 0) + 7614116 >> 2] - $10) * $3);
       $10 = Math_fround($1 * $1);
       $10 = Math_fround($2 * ($10 > Math_fround(.36000001430511475) ? Math_fround(.36000001430511475) : $10));
       $10 = $10 > Math_fround(36.0e4) ? Math_fround(36.0e4) : $10;
       $0 = $0 < $10 ? $10 : $0;
       $1 = Math_fround($10 * Math_fround(-$1));
       $1 = $1 > Math_fround(0.0) ? Math_fround(0.0) : $1;
      }
      HEAPF32[$5 >> 2] = $1;
      $5 = $6 + $29 | 0;
      $6 = $6 + $54 | 0;
      $1 = HEAPF32[$6 + 1208836 >> 2];
      $10 = Math_fround(Math_fround(HEAPF32[$5 + 1368828 >> 2] + HEAPF32[$5 + 1048828 >> 2]) + $1);
      HEAPF32[$6 + 7614116 >> 2] = $10;
      $5 = $6 + 8116480 | 0;
      $1 = Math_fround(Math_fround($1 + HEAPF32[$6 + 1208832 >> 2]) * Math_fround(.5));
      if ($1 <= Math_fround(.009999999776482582)) {
       $1 = Math_fround(0.0)
      } else {
       $2 = Math_fround($1 * $1);
       $13 = Math_fround(Math_fround($2 * $1) * Math_fround(Math_fround($2 * $21) + $19));
       $1 = Math_fround(Math_fround($10 - HEAPF32[$6 + 7614112 >> 2]) * $3);
       $2 = Math_fround($1 * $1);
       $2 = Math_fround($13 * ($2 > Math_fround(.36000001430511475) ? Math_fround(.36000001430511475) : $2));
       $2 = $2 > Math_fround(36.0e4) ? Math_fround(36.0e4) : $2;
       $0 = $0 < $2 ? $2 : $0;
       $1 = Math_fround($2 * Math_fround(-$1));
       $1 = $1 < Math_fround(0.0) ? Math_fround(0.0) : $1;
      }
      HEAPF32[$5 >> 2] = $1;
      $6 = $7;
      $8 = $8 - 1 | 0;
      if ($8) {
       continue
      }
      break;
     };
    }
    $1 = Math_fround(Math_min(Math_fround(Math_fround(.0416666679084301) - $22), Math_fround($37 / $0)));
    $0 = Math_fround($1 * $3);
    if (!$14) {
     $6 = 9116480;
     $7 = $9;
     while (1) {
      $2 = Math_fround(1.0);
      $5 = HEAP32[$6 >> 2];
      $8 = $5 << 2;
      $10 = Math_fround(Math_fround(Math_fround(Math_fround(Math_fround(Math_max(Math_fround(-HEAPF32[$8 + 8116476 >> 2]), Math_fround(0.0))) + Math_fround(Math_max(HEAPF32[$8 + 8116480 >> 2], Math_fround(0.0)))) + Math_fround(Math_max(HEAPF32[$8 + 8276480 >> 2], Math_fround(0.0)))) + Math_fround(Math_max(Math_fround(-HEAPF32[($5 - $15 << 2) + 8276480 >> 2]), Math_fround(0.0)))) * $0);
      $13 = HEAPF32[$8 + 1208832 >> 2];
      if (!($10 <= $13)) {
       $2 = Math_fround($13 / Math_fround(Math_max($10, Math_fround(9.999999717180685e-10))))
      }
      HEAP32[$8 + 8756480 >> 2] = 0;
      HEAPF32[$8 + 8436480 >> 2] = $2;
      HEAP32[$8 + 7775728 >> 2] = 0;
      HEAP32[$8 + 8596480 >> 2] = 0;
      HEAP32[$8 + 2648832 >> 2] = 0;
      HEAP32[$8 + 2488832 >> 2] = 0;
      $6 = $6 + 4 | 0;
      $7 = $7 - 1 | 0;
      if ($7) {
       continue
      }
      break;
     };
     $6 = 9116480;
     $7 = $9;
     while (1) {
      $5 = HEAP32[$6 >> 2];
      $8 = $5 << 2;
      $2 = HEAPF32[$8 + 8116480 >> 2];
      if ($2 != Math_fround(0.0)) {
       $12 = $8 + 8596480 | 0;
       $17 = $12;
       $13 = HEAPF32[$12 >> 2];
       $16 = $5 + 1 | 0;
       $12 = ($2 > Math_fround(0.0) ? $5 : $16) << 2;
       $2 = Math_fround(HEAPF32[$12 + 8436480 >> 2] * $2);
       HEAPF32[$17 >> 2] = $13 - $2;
       $16 = $16 << 2;
       $17 = $16 + 8596480 | 0;
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] + $2;
       $17 = $8 + 2488832 | 0;
       $10 = Math_fround($2 * Math_fround(.5));
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] + $10;
       $17 = $8 + 7775728 | 0;
       $2 = Math_fround($2 / Math_fround(Math_max(HEAPF32[$12 + 1208832 >> 2], Math_fround(1.0))));
       $13 = Math_fround($2 * HEAPF32[$12 + 1528832 >> 2]);
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] - $13;
       $17 = $16 + 7775728 | 0;
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] + $13;
       $17 = $8 + 8756480 | 0;
       $2 = Math_fround(Math_fround($2 * Math_fround(1.2000000476837158)) * HEAPF32[$12 + 7294112 >> 2]);
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] - $2;
       $12 = $16 + 8756480 | 0;
       HEAPF32[$12 >> 2] = HEAPF32[$12 >> 2] + $2;
       $12 = $16 + 2488832 | 0;
       HEAPF32[$12 >> 2] = HEAPF32[$12 >> 2] + $10;
      }
      $2 = HEAPF32[$8 + 8276480 >> 2];
      if ($2 != Math_fround(0.0)) {
       $12 = $8 + 8596480 | 0;
       $5 = $5 + ($2 > Math_fround(0.0) ? 0 : $15) << 2;
       $2 = Math_fround(HEAPF32[$5 + 8436480 >> 2] * $2);
       HEAPF32[$12 >> 2] = HEAPF32[$12 >> 2] - $2;
       $16 = $8 + 2648832 | 0;
       $10 = Math_fround($2 * Math_fround(.5));
       HEAPF32[$16 >> 2] = HEAPF32[$16 >> 2] + $10;
       $17 = $8 + 7775728 | 0;
       $13 = Math_fround($2 / Math_fround(Math_max(HEAPF32[$5 + 1208832 >> 2], Math_fround(1.0))));
       $31 = Math_fround($13 * HEAPF32[$5 + 1528832 >> 2]);
       HEAPF32[$17 >> 2] = HEAPF32[$17 >> 2] - $31;
       $8 = $8 + 8756480 | 0;
       $13 = Math_fround(Math_fround($13 * Math_fround(1.2000000476837158)) * HEAPF32[$5 + 7294112 >> 2]);
       HEAPF32[$8 >> 2] = HEAPF32[$8 >> 2] - $13;
       $5 = $12 + $18 | 0;
       HEAPF32[$5 >> 2] = HEAPF32[$5 >> 2] + $2;
       $5 = $18 + $16 | 0;
       HEAPF32[$5 >> 2] = HEAPF32[$5 >> 2] + $10;
       $5 = $18 + $17 | 0;
       HEAPF32[$5 >> 2] = HEAPF32[$5 >> 2] + $31;
       $8 = $8 + $18 | 0;
       HEAPF32[$8 >> 2] = HEAPF32[$8 >> 2] + $13;
      }
      $6 = $6 + 4 | 0;
      $7 = $7 - 1 | 0;
      if ($7) {
       continue
      }
      break;
     };
    }
    if (!$58) {
     $6 = 0;
     $7 = $4;
     while (1) {
      $2 = HEAPF32[$6 + 8276484 >> 2];
      if (!($2 >= Math_fround(0.0))) {
       $8 = $6 + $55 | 0;
       $5 = $8 + 8596480 | 0;
       $2 = Math_fround(HEAPF32[$8 + 8436480 >> 2] * $2);
       HEAPF32[$5 >> 2] = HEAPF32[$5 >> 2] + $2;
       $5 = $8 + 2648832 | 0;
       HEAPF32[$5 >> 2] = HEAPF32[$5 >> 2] + Math_fround($2 * Math_fround(.5));
       $5 = $8 + 7775728 | 0;
       $2 = Math_fround($2 / Math_fround(Math_max(HEAPF32[$8 + 1208832 >> 2], Math_fround(1.0))));
       HEAPF32[$5 >> 2] = HEAPF32[$5 >> 2] + Math_fround(HEAPF32[$8 + 1528832 >> 2] * $2);
       $5 = $8 + 8756480 | 0;
       HEAPF32[$5 >> 2] = HEAPF32[$5 >> 2] + Math_fround(HEAPF32[$8 + 7294112 >> 2] * $2);
      }
      $6 = $6 + 4 | 0;
      $7 = $7 - 1 | 0;
      if ($7) {
       continue
      }
      break;
     };
    }
    if (!$59) {
     $6 = 4;
     $7 = 8116480;
     $8 = $11;
     while (1) {
      $7 = $7 + $18 | 0;
      $2 = HEAPF32[$7 >> 2];
      if (!($2 >= Math_fround(0.0))) {
       $5 = $6 + $18 | 0;
       $12 = $5 + 8596480 | 0;
       $2 = Math_fround(HEAPF32[$5 + 8436480 >> 2] * $2);
       HEAPF32[$12 >> 2] = HEAPF32[$12 >> 2] + $2;
       $12 = $5 + 2488832 | 0;
       HEAPF32[$12 >> 2] = HEAPF32[$12 >> 2] + Math_fround($2 * Math_fround(.5));
       $12 = $5 + 7775728 | 0;
       $2 = Math_fround($2 / Math_fround(Math_max(HEAPF32[$5 + 1208832 >> 2], Math_fround(1.0))));
       HEAPF32[$12 >> 2] = HEAPF32[$12 >> 2] + Math_fround(HEAPF32[$5 + 1528832 >> 2] * $2);
       $12 = $5 + 8756480 | 0;
       HEAPF32[$12 >> 2] = HEAPF32[$12 >> 2] + Math_fround(HEAPF32[$5 + 7294112 >> 2] * $2);
      }
      $6 = $6 + $18 | 0;
      $8 = $8 - 1 | 0;
      if ($8) {
       continue
      }
      break;
     };
    }
    if (!$14) {
     $6 = 9116480;
     $7 = $9;
     while (1) {
      $8 = HEAP32[$6 >> 2] << 2;
      $5 = $8 + 2488832 | 0;
      $17 = $5;
      $13 = Math_fround(HEAPF32[$5 >> 2] * Math_fround(1.2000000476837158));
      $5 = $8 + 1208832 | 0;
      $2 = HEAPF32[$5 >> 2];
      $10 = Math_fround(Math_max($2, Math_fround(4.0)));
      HEAPF32[$17 >> 2] = $13 / $10;
      $12 = $8 + 2648832 | 0;
      HEAPF32[$12 >> 2] = Math_fround(HEAPF32[$12 >> 2] * Math_fround(1.2000000476837158)) / $10;
      HEAPF32[$5 >> 2] = Math_max(Math_fround($2 + Math_fround(HEAPF32[$8 + 8596480 >> 2] * $0)), Math_fround(0.0));
      $5 = $8 + 1528832 | 0;
      HEAPF32[$5 >> 2] = Math_max(Math_fround(Math_fround(HEAPF32[$8 + 7775728 >> 2] * $0) + HEAPF32[$5 >> 2]), Math_fround(0.0));
      $5 = $8 + 7294112 | 0;
      HEAPF32[$5 >> 2] = Math_max(Math_fround(Math_fround(HEAPF32[$8 + 8756480 >> 2] * $0) + HEAPF32[$5 >> 2]), Math_fround(0.0));
      $6 = $6 + 4 | 0;
      $7 = $7 - 1 | 0;
      if ($7) {
       continue
      }
      break;
     };
    }
    $8 = ($15 | 0) <= 0;
    block54 : {
     if ($8) {
      break block54
     }
     block56 : {
      if (!$48) {
       $7 = 0;
       break block56;
      }
      $5 = 0;
      $7 = 0;
      while (1) {
       $6 = $5 + $32 | 0;
       HEAP32[$6 + 2488832 >> 2] = 0;
       HEAP32[$6 + 2648832 >> 2] = 0;
       HEAP32[$5 + 2488832 >> 2] = 0;
       HEAP32[$5 + 2648832 >> 2] = 0;
       HEAP32[$6 + 2488836 >> 2] = 0;
       HEAP32[$6 + 2648836 >> 2] = 0;
       HEAP32[$5 + 2488836 >> 2] = 0;
       HEAP32[$5 + 2648836 >> 2] = 0;
       $5 = $5 + 8 | 0;
       $7 = $7 + 2 | 0;
       if (($52 | 0) != ($7 | 0)) {
        continue
       }
       break;
      };
      if (!$51) {
       break block54
      }
     }
     $6 = $7 << 2;
     HEAP32[$6 + $70 >> 2] = 0;
     HEAP32[$6 + $71 >> 2] = 0;
     HEAP32[$6 + 2488832 >> 2] = 0;
     HEAP32[$6 + 2648832 >> 2] = 0;
    }
    $12 = ($24 | 0) <= 0;
    block57 : {
     if ($12) {
      break block57
     }
     $17 = $15;
     if ($28) {
      $7 = 0;
      $5 = 0;
      while (1) {
       $6 = $5 + $53 | 0;
       HEAP32[$6 + 2488832 >> 2] = 0;
       HEAP32[$6 + 2648832 >> 2] = 0;
       HEAP32[$5 + 2488832 >> 2] = 0;
       HEAP32[$5 + 2648832 >> 2] = 0;
       $16 = $5 + $64 | 0;
       HEAP32[$16 + 2488832 >> 2] = 0;
       HEAP32[$16 + 2648832 >> 2] = 0;
       HEAP32[$6 + 2488836 >> 2] = 0;
       HEAP32[$6 + 2648836 >> 2] = 0;
       $5 = $5 + $29 | 0;
       $7 = $7 - 2 | 0;
       if (($50 | 0) != ($7 | 0)) {
        continue
       }
       break;
      };
      if (!$45) {
       break block57
      }
      $5 = 0 - $7 | 0;
     } else {
      $5 = 0
     }
     $6 = Math_imul($17, $5 + 1 | 0) << 2;
     HEAP32[$6 + 2488828 >> 2] = 0;
     HEAP32[$6 + 2648828 >> 2] = 0;
     $6 = Math_imul($5, $15) << 2;
     HEAP32[$6 + 2488832 >> 2] = 0;
     HEAP32[$6 + 2648832 >> 2] = 0;
    }
    block60 : {
     if ($8) {
      break block60
     }
     $6 = 0;
     if ($48) {
      $5 = 1208832;
      while (1) {
       $7 = $5 + $18 | 0;
       HEAPF32[$5 >> 2] = HEAPF32[$7 >> 2];
       $8 = $5 + $32 | 0;
       $16 = $5 + $57 | 0;
       HEAPF32[$8 >> 2] = HEAPF32[$16 >> 2];
       HEAPF32[$5 + 4 >> 2] = HEAPF32[$7 + 4 >> 2];
       HEAPF32[$8 + 4 >> 2] = HEAPF32[$16 + 4 >> 2];
       $5 = $5 + 8 | 0;
       $6 = $6 + 2 | 0;
       if (($52 | 0) != ($6 | 0)) {
        continue
       }
       break;
      };
      if (!$51) {
       break block60
      }
     }
     $7 = $6 << 2;
     HEAPF32[$7 + 1208832 >> 2] = HEAPF32[$7 + $65 >> 2];
     $6 = $6 + $56 | 0;
     HEAPF32[($6 << 2) + 1208832 >> 2] = HEAPF32[($6 - $15 << 2) + 1208832 >> 2];
    }
    block62 : {
     if ($12) {
      break block62
     }
     block65 : {
      if (($15 | 0) != 1) {
       if (!$28) {
        $5 = 0;
        break block65;
       }
       $7 = 0;
       $5 = 1208832;
       while (1) {
        HEAPF32[$5 >> 2] = HEAPF32[$5 + 4 >> 2];
        $6 = $5 + $18 | 0;
        HEAPF32[$6 - 4 >> 2] = HEAPF32[$6 - 8 >> 2];
        HEAPF32[$6 >> 2] = HEAPF32[$6 + 4 >> 2];
        $6 = $5 + $54 | 0;
        HEAPF32[$6 + 4 >> 2] = HEAPF32[$6 >> 2];
        $5 = $5 + $29 | 0;
        $7 = $7 - 2 | 0;
        if (($50 | 0) != ($7 | 0)) {
         continue
        }
        break;
       };
       if (!$45) {
        break block62
       }
       $5 = 0 - $7 | 0;
       break block65;
      }
      $7 = 0;
      $0 = HEAPF32[302207];
      if ($24 >>> 0 >= 4) {
       $5 = 1208836;
       while (1) {
        $6 = $5 - 4 | 0;
        HEAPF32[$6 >> 2] = HEAPF32[$5 >> 2];
        $6 = $6 + $53 | 0;
        HEAPF32[$6 >> 2] = $0;
        HEAPF32[$6 + 4 >> 2] = HEAPF32[$6 + 8 >> 2];
        $6 = $6 + $18 | 0;
        HEAPF32[$6 >> 2] = $0;
        HEAPF32[$6 + 4 >> 2] = HEAPF32[$6 + 8 >> 2];
        $6 = $6 + $18 | 0;
        HEAPF32[$6 >> 2] = $0;
        HEAPF32[$6 + 4 >> 2] = HEAPF32[$6 + 8 >> 2];
        HEAPF32[$6 + $18 >> 2] = $0;
        $5 = $5 + $63 | 0;
        $7 = $7 + 4 | 0;
        if (($60 | 0) != ($7 | 0)) {
         continue
        }
        break;
       };
       if (!$23) {
        break block62
       }
      }
      $8 = Math_imul($7, $18);
      $7 = $7 << 2;
      $5 = 1208832;
      $6 = $23;
      while (1) {
       $12 = $5 + $8 | 0;
       HEAPF32[$12 >> 2] = HEAPF32[$12 + 4 >> 2];
       HEAPF32[$5 + $7 >> 2] = $0;
       $5 = $5 + $18 | 0;
       $6 = $6 - 1 | 0;
       if ($6) {
        continue
       }
       break;
      };
      break block62;
     }
     $6 = Math_imul($5, $15) << 2;
     HEAPF32[$6 + 1208832 >> 2] = HEAPF32[$6 + 1208836 >> 2];
     $6 = $6 + $69 | 0;
     HEAPF32[$6 >> 2] = HEAPF32[$6 - 4 >> 2];
    }
    if (!$14) {
     $13 = Math_fround($38 * $1);
     $31 = Math_fround($25 * $1);
     $6 = 9116480;
     $8 = $9;
     while (1) {
      $12 = HEAP32[$6 >> 2];
      $5 = $12 << 2;
      $10 = HEAPF32[$5 + 1208832 >> 2];
      block73 : {
       if (!($10 <= Math_fround(2.0))) {
        $0 = HEAPF32[$5 + 2488832 >> 2];
        $0 = Math_fround($0 * $0);
        $2 = HEAPF32[$5 + 2648832 >> 2];
        $2 = Math_fround($2 * $2);
        $7 = 0;
        $16 = $12 - $15 << 2;
        if (!(HEAPF32[$16 + 3128832 >> 2] <= Math_fround(0.0))) {
         $7 = HEAPF32[$16 + 1208832 >> 2] < Math_fround(2.0)
        }
        $0 = Math_fround(Math_sqrt(Math_fround($2 + $0)));
        $16 = $12 + $15 << 2;
        if (HEAPF32[$16 + 3128832 >> 2] <= Math_fround(0.0)) {
         $14 = 0
        } else {
         $14 = HEAPF32[$16 + 1208832 >> 2] < Math_fround(2.0)
        }
        $16 = $14 + $7 | 0;
        $0 = Math_fround(Math_min($0, Math_fround(200.0)));
        $17 = $12 - 1 << 2;
        if (HEAPF32[$17 + 3128832 >> 2] <= Math_fround(0.0)) {
         $7 = 0
        } else {
         $7 = HEAPF32[$17 + 1208832 >> 2] < Math_fround(2.0)
        }
        $7 = $7 + $16 | 0;
        $2 = $13;
        $12 = $12 + 1 << 2;
        if (HEAPF32[$12 + 3128832 >> 2] <= Math_fround(0.0)) {
         $14 = 0
        } else {
         $14 = HEAPF32[$12 + 1208832 >> 2] < Math_fround(2.0)
        }
        $2 = Math_fround(Math_fround($2 * Math_fround($14 + $7 >>> 0)) + Math_fround($0 * $31));
        $7 = $5 + 1528832 | 0;
        $2 = Math_fround($2 + HEAPF32[$7 >> 2]);
        HEAPF32[$7 >> 2] = $2;
        if ($10 <= Math_fround(5.0)) {
         break block73
        }
        $5 = $5 + 1368832 | 0;
        $10 = HEAPF32[$5 >> 2];
        if ($10 <= Math_fround(0.0)) {
         break block73
        }
        $0 = Math_fround($10 * Math_fround(Math_min(Math_fround(Math_fround($1 * $0) * $3), Math_fround(1.0))));
        HEAPF32[$7 >> 2] = $0 + $2;
        HEAPF32[$5 >> 2] = $10 - $0;
        break block73;
       }
       $7 = $5 + 7294112 | 0;
       $0 = HEAPF32[$7 >> 2];
       $14 = $5 + 1528832 | 0;
       $2 = HEAPF32[$14 >> 2];
       if (!($2 > Math_fround(0.0)) & $0 <= Math_fround(0.0)) {
        break block73
       }
       HEAP32[$14 >> 2] = 0;
       HEAP32[$7 >> 2] = 0;
       $7 = $5 + 1368832 | 0;
       HEAPF32[$7 >> 2] = Math_fround($0 + $2) + HEAPF32[$7 >> 2];
      }
      $6 = $6 + 4 | 0;
      $8 = $8 - 1 | 0;
      if ($8) {
       continue
      }
      break;
     };
    }
    $41 = $41 + 1 | 0;
    $22 = Math_fround($1 + $22);
    if ($22 < Math_fround(.04166566953063011)) {
     continue
    }
    break;
   };
   $14 = 0;
   HEAP32[1943528] = $41;
   if (($24 | 0) < 3) {
    break block17
   }
   $11 = $15 << 2;
   $4 = $15 - 2 | 0;
   $1 = Math_fround(Math_fround(1.0) / $34);
   $8 = ($15 << 3) + 1368836 | 0;
   $2 = Math_fround(HEAPF32[262182] * Math_fround(.0416666679084301));
   $7 = 1;
   while (1) {
    $5 = $14;
    $6 = $4;
    if (($15 | 0) >= 3) {
     while (1) {
      $0 = Math_fround(0.0);
      $9 = $5 + $11 | 0;
      if (!(HEAPF32[$9 + 1208836 >> 2] >= Math_fround(1.0))) {
       $0 = Math_fround(Math_fround($2 * Math_fround(Math_fround(Math_fround(Math_fround(HEAPF32[$5 + 1368836 >> 2] + HEAPF32[$5 + $8 >> 2]) + HEAPF32[$9 + 1368840 >> 2]) + HEAPF32[$9 + 1368832 >> 2]) + Math_fround(HEAPF32[$9 + 1368836 >> 2] * Math_fround(-4.0)))) * $1)
      }
      HEAPF32[$9 + 7775732 >> 2] = $0;
      $5 = $5 + 4 | 0;
      $6 = $6 - 1 | 0;
      if ($6) {
       continue
      }
      break;
     }
    }
    $14 = $11 + $14 | 0;
    $7 = $7 + 1 | 0;
    if (($28 | 0) != ($7 | 0)) {
     continue
    }
    break;
   };
   $8 = $15 << 2;
   $14 = $15 & 2147483646;
   $23 = $15 & 1;
   $4 = 0;
   $18 = ($15 | 0) < 3;
   $7 = 1;
   while (1) {
    block77 : {
     if ($18) {
      break block77
     }
     if (($15 | 0) != 3) {
      $6 = 2;
      $11 = $4;
      while (1) {
       $9 = $8 + $11 | 0;
       $5 = $9 + 1368836 | 0;
       HEAPF32[$5 >> 2] = Math_max(Math_fround(HEAPF32[$9 + 7775732 >> 2] + HEAPF32[$5 >> 2]), Math_fround(0.0));
       $5 = $9 + 1368840 | 0;
       HEAPF32[$5 >> 2] = Math_max(Math_fround(HEAPF32[$9 + 7775736 >> 2] + HEAPF32[$5 >> 2]), Math_fround(0.0));
       $11 = $11 + 8 | 0;
       $6 = $6 + 2 | 0;
       if (($14 | 0) != ($6 | 0)) {
        continue
       }
       break;
      };
      if (!$23) {
       break block77
      }
      $11 = $6 - 1 | 0;
     } else {
      $11 = 1
     }
     $9 = $11 + Math_imul($7, $15) << 2;
     HEAPF32[$9 + 1368832 >> 2] = Math_max(Math_fround(HEAPF32[$9 + 7775728 >> 2] + HEAPF32[$9 + 1368832 >> 2]), Math_fround(0.0));
    }
    $4 = $4 + $8 | 0;
    $7 = $7 + 1 | 0;
    if (($28 | 0) != ($7 | 0)) {
     continue
    }
    break;
   };
  }
  block85 : {
   block87 : {
    if (($20 | 0) > 0) {
     $11 = 0;
     block83 : {
      if (($20 | 0) != 1) {
       $4 = $20 & 1;
       $9 = $20 & 2147483646;
       $5 = 0;
       while (1) {
        $7 = $5 + 2328832 | 0;
        if (HEAPF32[$5 + 1208832 >> 2] > Math_fround(1.0)) {
         $0 = Math_fround(0.0)
        } else {
         $0 = Math_fround(Math_min(Math_fround(HEAPF32[$5 + 2328832 >> 2] + Math_fround(.0416666679084301)), Math_fround(9999.0)))
        }
        HEAPF32[$7 >> 2] = $0;
        $7 = $5 + 2328836 | 0;
        if (HEAPF32[$5 + 1208836 >> 2] > Math_fround(1.0)) {
         $0 = Math_fround(0.0)
        } else {
         $0 = Math_fround(Math_min(Math_fround(HEAPF32[$5 + 2328836 >> 2] + Math_fround(.0416666679084301)), Math_fround(9999.0)))
        }
        HEAPF32[$7 >> 2] = $0;
        $5 = $5 + 8 | 0;
        $11 = $11 + 2 | 0;
        if (($9 | 0) != ($11 | 0)) {
         continue
        }
        break;
       };
       if (!$4) {
        break block83
       }
      }
      $0 = Math_fround(0.0);
      $4 = $11 << 2;
      if (!(HEAPF32[$4 + 1208832 >> 2] > Math_fround(1.0))) {
       $0 = Math_fround(Math_min(Math_fround(HEAPF32[$4 + 2328832 >> 2] + Math_fround(.0416666679084301)), Math_fround(9999.0)))
      }
      HEAPF32[$4 + 2328832 >> 2] = $0;
     }
     $14 = 0;
     $4 = ($35 + 1 | 0) % 24 | 0;
     HEAP32[262204] = $4;
     if ($4) {
      break block85
     }
     $11 = $20 & 3;
     if ($20 >>> 0 >= 4) {
      $4 = $20 & 2147483644;
      $5 = 0;
      while (1) {
       HEAPF32[$5 + 2168832 >> 2] = HEAPF32[$5 + 2008832 >> 2];
       HEAPF32[$5 + 2168836 >> 2] = HEAPF32[$5 + 2008836 >> 2];
       HEAPF32[$5 + 2168840 >> 2] = HEAPF32[$5 + 2008840 >> 2];
       HEAPF32[$5 + 2168844 >> 2] = HEAPF32[$5 + 2008844 >> 2];
       $5 = $5 + 16 | 0;
       $14 = $14 + 4 | 0;
       if (($4 | 0) != ($14 | 0)) {
        continue
       }
       break;
      };
      if (!$11) {
       break block87
      }
     }
     $5 = $14 << 2;
     while (1) {
      HEAPF32[$5 + 2168832 >> 2] = HEAPF32[$5 + 2008832 >> 2];
      $5 = $5 + 4 | 0;
      $11 = $11 - 1 | 0;
      if ($11) {
       continue
      }
      break;
     };
     break block87;
    }
    $4 = ($35 + 1 | 0) % 24 | 0;
    HEAP32[262204] = $4;
    if ($4) {
     break block85
    }
   }
   $5 = 0;
   while (1) {
    HEAPF32[$5 + 7292032 >> 2] = HEAPF32[$5 + 7774128 >> 2];
    HEAPF32[$5 + 7292036 >> 2] = HEAPF32[$5 + 7774132 >> 2];
    HEAPF32[$5 + 7292040 >> 2] = HEAPF32[$5 + 7774136 >> 2];
    HEAPF32[$5 + 7292044 >> 2] = HEAPF32[$5 + 7774140 >> 2];
    HEAPF32[$5 + 7292048 >> 2] = HEAPF32[$5 + 7774144 >> 2];
    $5 = $5 + 20 | 0;
    if (($5 | 0) != 1600) {
     continue
    }
    break;
   };
  }
 }
 
 function balance($0, $1, $2, $3, $4, $5) {
  $0 = $0 | 0;
  $1 = $1 | 0;
  $2 = Math_fround($2);
  $3 = Math_fround($3);
  $4 = Math_fround($4);
  $5 = $5 | 0;
  var $6 = Math_fround(0), $7 = 0, $8 = Math_fround(0), $9 = Math_fround(0), $10 = Math_fround(0), $11 = Math_fround(0), $12 = 0, $13 = 0, $14 = Math_fround(0), $15 = Math_fround(0), $16 = Math_fround(0), $17 = Math_fround(0), $18 = Math_fround(0), $19 = Math_fround(0), $20 = Math_fround(0), $21 = 0, $22 = Math_fround(0), $23 = Math_fround(0);
  $23 = Math_fround(Math_fround($3 * Math_fround(5.000000237487257e-04)) + Math_fround(5.000000237487257e-04));
  $3 = HEAPF32[262169];
  $15 = HEAPF32[262170];
  $16 = HEAPF32[262174];
  $17 = HEAPF32[262175];
  $18 = HEAPF32[262177];
  $19 = HEAPF32[262168];
  $20 = HEAPF32[262176];
  $13 = 7293640;
  while (1) {
   $21 = $12 << 1 & -4;
   $11 = Math_fround($4 - $18);
   $8 = Math_fround(Math_fround(Math_fround(HEAPF32[$21 + $0 >> 2] + $2) + $20) + Math_fround($11 * $19));
   $6 = Math_fround(Math_fround(Math_fround(Math_fround($15 - $8) * Math_fround(256.0)) / $3) + Math_fround(2560.0));
   $6 = $6 < Math_fround(0.0) ? Math_fround(0.0) : $6;
   $6 = $6 > Math_fround(5119.990234375) ? Math_fround(5119.990234375) : $6;
   $9 = Math_fround($6 - Math_fround(Math_trunc($6)));
   if (Math_fround(Math_abs($6)) < Math_fround(2147483648.0)) {
    $7 = ~~$6
   } else {
    $7 = -2147483648
   }
   $7 = $7 << 2;
   $6 = HEAPF32[$7 + 7935728 >> 2];
   $9 = Math_fround(Math_fround(Math_fround(Math_fround($23 * HEAPF32[$1 + $21 >> 2]) * $17) * Math_fround(Math_max(Math_fround(Math_fround($16 * $11) + Math_fround(1.0)), Math_fround(.30000001192092896)))) * Math_fround(Math_fround($9 * Math_fround(HEAPF32[$7 + 7935732 >> 2] - $6)) + $6));
   $11 = HEAPF32[$13 >> 2];
   $6 = Math_fround($8 / $3);
   if (!($6 > Math_fround(10.0))) {
    $6 = Math_fround(Math_fround($6 * Math_fround(256.0)) + Math_fround(2560.0));
    $6 = $6 < Math_fround(0.0) ? Math_fround(0.0) : $6;
    $6 = $6 > Math_fround(5119.990234375) ? Math_fround(5119.990234375) : $6;
    $8 = Math_fround($6 - Math_fround(Math_trunc($6)));
    if (Math_fround(Math_abs($6)) < Math_fround(2147483648.0)) {
     $7 = ~~$6
    } else {
     $7 = -2147483648
    }
    $7 = $7 << 2;
    $6 = HEAPF32[$7 + 9276496 >> 2];
    $6 = Math_fround(Math_fround(Math_fround(HEAPF32[$7 + 9276500 >> 2] - $6) * $8) + $6);
   }
   $10 = Math_fround($9 + $10);
   $8 = HEAPF32[262171];
   $9 = Math_fround(Math_fround(HEAPF32[262172] * $11) + $8);
   $22 = Math_fround(Math_fround($3 * Math_fround(15.21875)) * $6);
   $6 = Math_fround(Math_min($10, Math_fround($9 * $22)));
   $10 = Math_fround($10 - $6);
   $14 = Math_fround(Math_fround(Math_fround($22 - Math_fround($6 / $9)) * Math_fround(Math_fround(HEAPF32[262173] * $11) + $8)) + $14);
   block5 : {
    if (!$5) {
     break block5
    }
    if (($12 | 0) != 13) {
     break block5
    }
    HEAPF32[$5 >> 2] = $10 - $14;
    $3 = HEAPF32[262169];
    $15 = HEAPF32[262170];
    $16 = HEAPF32[262174];
    $17 = HEAPF32[262175];
    $18 = HEAPF32[262177];
    $19 = HEAPF32[262168];
    $20 = HEAPF32[262176];
   }
   $13 = $13 + 20 | 0;
   $12 = $12 + 1 | 0;
   if (($12 | 0) != 24) {
    continue
   }
   break;
  };
  return Math_fround(Math_fround($10 - $14));
 }
 
 function scratch() {
  return 7956224;
 }
 
 bufferView = HEAPU8;
 initActiveSegments(imports);
 function __wasm_memory_size() {
  return buffer.byteLength >> 16;
 }
 
 function __wasm_memory_grow(pagesToAdd) {
  pagesToAdd = pagesToAdd | 0;
  var oldPages = __wasm_memory_size() | 0;
  var newPages = oldPages + pagesToAdd | 0;
  if ((oldPages <= newPages) && (newPages < 65536)) {
   if (oldPages < newPages) {
    var newBuffer = new ArrayBuffer(newPages << 16);
    var newHEAP8 = new Int8Array(newBuffer);
    newHEAP8.set(HEAP8);
    HEAP8 = new Int8Array(newBuffer);
    HEAP16 = new Int16Array(newBuffer);
    HEAP32 = new Int32Array(newBuffer);
    HEAPU8 = new Uint8Array(newBuffer);
    HEAPU16 = new Uint16Array(newBuffer);
    HEAPU32 = new Uint32Array(newBuffer);
    HEAPF32 = new Float32Array(newBuffer);
    HEAPF64 = new Float64Array(newBuffer);
    buffer = newBuffer;
    bufferView = HEAPU8;
   }
   return oldPages;
  }
  return -1;
 }
 
 return {
  "memory": Object.create(Object.prototype, {
   "grow": {
    "value": __wasm_memory_grow
   }, 
   "buffer": {
    "get": function () {
     return buffer;
    }
    
   }
  }), 
  "init": init, 
  "ptr": ptr, 
  "getsub": getsub, 
  "setsub": setsub, 
  "nsteps": nsteps, 
  "step": step, 
  "balance": balance, 
  "scratch": scratch
 };
}

var retasmFunc = asmFunc({
});
export var memory = retasmFunc.memory;
export var init = retasmFunc.init;
export var ptr = retasmFunc.ptr;
export var getsub = retasmFunc.getsub;
export var setsub = retasmFunc.setsub;
export var nsteps = retasmFunc.nsteps;
export var step = retasmFunc.step;
export var balance = retasmFunc.balance;
export var scratch = retasmFunc.scratch;
