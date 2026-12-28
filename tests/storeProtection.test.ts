import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readExistingStore } from '../server/storeUtils';

test('invalid stores do not silently reset, valid backups can still be read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'store-test-'));
  try {
    for (const key of ['users', 'articles']) {
      const path = join(dir, key+'.json');
      for (const text of ['{}','null','{',JSON.stringify({[key]:{}})]) {
        writeFileSync(path,text);
        assert.throws(()=>readExistingStore(path,key,[key]));
        assert.equal(readFileSync(path,'utf8'),text);
      }
      const data = {[key]: [{id:'keep'}]};
      writeFileSync(path,'{');
      writeFileSync(path+'.bak', JSON.stringify(data));
      assert.deepEqual(readExistingStore(path,key,[key]),{data,recoveredFromBackup:true});
    }
  } finally {rmSync(dir,{recursive:true,force:true})}
});
