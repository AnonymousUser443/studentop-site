import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
export const directory = resolve(process.env.ZHIYE_DATA || fileURLToPath(new URL('./data/',import.meta.url)))
mkdirSync(directory,{recursive:true,mode:0o700})
export const db = new DatabaseSync(resolve(directory,'ideas.sqlite'))
db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS ideas (
 id INTEGER PRIMARY KEY, token TEXT UNIQUE NOT NULL,
 created TEXT DEFAULT CURRENT_TIMESTAMP, topic INTEGER NOT NULL,
 idea TEXT, name TEXT, images TEXT NOT NULL
 )`)

if(!db.prepare('PRAGMA table_info(ideas)').all().some(c=>c.name==='sketch'))
  db.exec('ALTER TABLE ideas ADD COLUMN sketch TEXT')
