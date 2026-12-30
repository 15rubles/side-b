import assert from 'node:assert/strict'

const base = process.argv.includes('--qa') ? 'http://127.0.0.1:18080' : 'http://127.0.0.1:8080'
const stamp=Date.now().toString(36)
async function request(method,path,token,body,expected){
 const res=await fetch(base+path,{
  method,
  headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
  body:JSON.stringify(body)
 })
 const result=await res.json()
 if(expected)assert.equal(res.status,expected,method+' '+path+' returned '+res.status)
 return {status:res.status,result}
}
async function login(username,password){
 return (await request('POST','/login',null,{username,password},200)).result.token
}
async function buyer(suffix,id){
 const username='buyer_'+stamp+suffix
 const password=crypto.randomUUID()
 await request('POST','/register',null,{username,password,confirmPassword:password,role:'USER'},201)
 const token=await login(username,password)
 await request('POST','/cart/products/'+id,token,null,201)
 return token
}
const admin=await login('admin','password')
const {result:record}=await request('POST','/products',admin,{
 name:'Last copy - Studio Sessions '+stamp,price:29.99,categoryId:1,
 description:'One-copy checkout demonstration',imageUrl:'record-crate.jpg',subCategory:'Jazz',stock:1,featured:false
},201)
const id=record.productId
const accounts=await Promise.all([buyer('A',id),buyer('B',id)])
console.log('Both customers have one copy in their cart. The store has one left.')
const attempts=await Promise.all(accounts.map(token=>request('POST','/orders',token)))
assert.deepEqual(attempts.map(a=>a.status).sort(),[201,409])
for (const [i,{status,result}] of attempts.entries()){
 const cart=(await request('GET','/cart',accounts[i],undefined,200)).result
 const orders=(await request('GET','/orders',accounts[i],undefined,200)).result
 assert.equal(orders.length,status===201?1:0)
 assert.equal(Object.keys(cart.items).length,status===201?0:1)
 console.log('Buyer '+(i?'B':'A'),status,status===201?'Order #'+result.orderId+' created':'Sold out. Cart preserved.')
}
assert.equal((await request('GET','/products/'+id,null,undefined,200)).result.stock,0)
console.log('Verified one sale, zero copies left and no partial order.')
