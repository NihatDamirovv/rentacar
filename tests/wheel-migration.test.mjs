import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

test('wheel additive migration preserves legacy rewards, spins and booking data',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec(`PRAGMA foreign_keys=ON;
   CREATE TABLE User (id TEXT PRIMARY KEY);
   CREATE TABLE WheelPrize (id TEXT PRIMARY KEY, label TEXT, weight INTEGER);
   CREATE TABLE Spin (id TEXT PRIMARY KEY, userId TEXT, prizeId TEXT, prizeLabel TEXT, won BOOLEAN);
   CREATE TABLE Code (id TEXT PRIMARY KEY, code TEXT);
   CREATE TABLE Reservation (id TEXT PRIMARY KEY, customer TEXT);
   INSERT INTO User VALUES ('u1');
   INSERT INTO WheelPrize VALUES ('p1','Legacy reward',7);
   INSERT INTO Spin VALUES ('s1','u1','p1','Legacy reward',1);
   INSERT INTO Code VALUES ('c1','PRESERVED');
   INSERT INTO Reservation VALUES ('r1','Existing customer');`);
  db.exec(readFileSync(new URL('../scripts/migrations/20261111-wheel.sql',import.meta.url),'utf8'));
  const prize=db.prepare('SELECT * FROM WheelPrize').get();
  assert.equal(prize.weight,7);assert.equal(prize.probabilityBps,null);assert.equal(prize.archived,0);
  const spin=db.prepare('SELECT * FROM Spin').get();
  assert.equal(spin.prizeLabel,'Legacy reward');assert.equal(spin.decisionSource,'RANDOM');assert.equal(spin.ruleInterval,null);
  assert.equal(db.prepare('SELECT code FROM Code').get().code,'PRESERVED');
  assert.equal(db.prepare('SELECT customer FROM Reservation').get().customer,'Existing customer');
  db.prepare('INSERT INTO WheelUserRule (userId,prizeId,everyN,updatedAt) VALUES (?,?,?,?)').run('u1','p1',3,Date.now());
  assert.equal(db.prepare('SELECT progress FROM WheelUserRule').get().progress,0);
  assert.throws(()=>db.prepare('DELETE FROM WheelPrize WHERE id=?').run('p1'),/FOREIGN KEY/);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 }finally{db.close()}
});
