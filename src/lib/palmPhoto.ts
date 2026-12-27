// Sample the centre of the image. Advisory only; this cannot detect a palm or focus.
export function palmPhotoHint(width:number, height:number, pixels:Uint8ClampedArray) {
  if (Math.min(width,height)<600) return 'small';
  let total=0, squares=0;
  for (let i=0;i<pixels.length;i+=4) {
    const y=(pixels[i]*3+pixels[i+1]*6+pixels[i+2])/10;
    total+=y;
    squares+=y*y;
  }
  const count=pixels.length/4;
  const mean=total/count;
  if(mean<55) return 'dark';
  if(mean>220) return 'bright';
  if(squares/count-mean*mean<144) return 'flat';
  return 'review';
}

// Clear the previous photo synchronously so a failed replacement cannot submit it.
export async function replacePalmPhoto<T>(read:()=>Promise<T>, setPhoto:(value:T|null)=>void) {
  setPhoto(null);
  setPhoto(await read());
}
