import test from 'node:test'
import assert from 'node:assert/strict'
import {advance} from '../src/navigation.js'

const keys=(...codes)=>new Set(codes)
test('movement tracks gaze and diagonals keep speed',()=>{
  const p={x:0,z:10}
  const n=advance(p,keys('w'),Math.PI/2,.2)
  assert(Math.abs(p.x+.358)<1e-6&&p.z===10)
  const m=advance(p,keys('w','d'),0,.2)
  assert(Math.abs(n-m)<1e-6)
  const old={...p}
  assert.equal(advance(p,keys('w','s'),0,.1),0)
  assert.deepEqual(old,p)
  assert(advance(p,keys('shift','s'),0,.2)>m*1.8)
})
test('a sprint cannot cross the kitchen or the projection base',()=>{
  const p={x:0,z:4.5},q={x:0,z:0}
  for(let i=0;i<20;i++){
    advance(p,keys('shift','a'),0,.5)
    advance(q,keys('shift','d'),0,.5)
  }
  assert(Math.abs(p.x+4.16)<1e-6)
  assert(Math.abs(q.x-.9)<1e-6)
})
test('moving along a wall slides and pedestrians have clearance',()=>{
  const p={x:-4.16,z:4.5}
  advance(p,keys('a','w'),0,.25)
  assert(p.z<4.25&&p.x>=-4.161)
  const q={x:0,z:8}
  for(let i=0;i<4;i++)advance(q,keys('w'),0,.25,[{x:0,z:7}])
  assert(Math.abs(q.z-7.49)<1e-6)
})
