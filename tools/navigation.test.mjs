import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,follow,routeTo} from '../src/navigation.js'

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

test('tap routes leave the marked path, round the plinth and reach the bus gates',()=>{
  const p={x:0,z:11.28}
  const people=[{x:6.41,z:3.48},{x:6.54,z:-1.33},{x:6.12,z:4.64}]
  for(const goal of [{x:6.62,z:0},{x:-4.3,z:1.96},{x:-8.15,z:-14.55},{x:7.94,z:11.08},{x:.82,z:16.22}]){
    const route=routeTo(p,goal,people)
    for(let i=0;route.length&&i<1500;i++){
      follow(p,route,.033,people)
      assert(Math.hypot(p.x-3.55,p.z)>2.648)
    }
    assert(Math.hypot(p.x-goal.x,p.z-goal.z)<.24,JSON.stringify({goal,p}))
  }
})
test('thumbstick supports partial deflection and diagonal movement',()=>{
  const p={x:0,z:10}
  const d=advance(p,new Set(),0,.2,[],{x:.3,y:-.4})
  assert(Math.abs(d-.179)<1e-6&&p.x>0&&p.z<10)
})
