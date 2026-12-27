import {test} from 'node:test';
import assert from 'node:assert/strict';
import {computeDualChart} from '../src/lib/astroEngine';
import {palaceFocus,sameTopicIndex} from '../src/lib/ziweiFocus';
import {palmPhotoHint} from '../src/lib/palmPhoto';

test('all topics follow the same palace name through three layers in each language',()=>{
  const layers=['natal','decadal','yearly'] as const;
  for(const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
    const {palaces}=computeDualChart({name:'A',date:'1995-08-16',calendar:'solar',gender:'female',
      regionId:'tw',city:'台北市',hour:14,minute:32},lang).ziwei;
    for(const layer of layers){
      const items=palaces.map(p=>palaceFocus(p,layer,lang));
      assert.equal(new Set(items.map(i=>i?.title)).size,12);
      for(const [idx,item] of items.entries()) {
        assert.ok(item?.question,lang+' '+layer+' '+item?.title);
        for(const next of layers) {
          const index=sameTopicIndex(palaces,idx,layer,next,lang);
          assert.equal(palaceFocus(palaces[index],next,lang)?.title,item.title);
        }
      }
    }
  }
});

test('local photo advice distinguishes resolution, light and contrast without claiming recognition',()=>{
  const pixels=(a:number,b:number)=>new Uint8ClampedArray([a,a,a,255,b,b,b,255]);
  assert.equal(palmPhotoHint(450,800,pixels(70,150)),'small');
  assert.equal(palmPhotoHint(800,600,pixels(18,48)),'dark');
  assert.equal(palmPhotoHint(800,600,pixels(230,250)),'bright');
  assert.equal(palmPhotoHint(800,600,pixels(105,110)),'flat');
  assert.equal(palmPhotoHint(800,600,pixels(70,150)),'review');
});

test('replacing a photo clears the old payload before decoding and permits a retry',async()=>{
  const {replacePalmPhoto}=await import('../src/lib/palmPhoto');
  let current:string|null='old';
  const set=(value:string|null)=>{current=value};
  await assert.rejects(replacePalmPhoto<string>(async()=>{
    assert.equal(current,null);
    throw new Error('decode');
  },set),/decode/);
  assert.equal(current,null);
  await replacePalmPhoto(async()=>'new',set);
  assert.equal(current,'new');
});
