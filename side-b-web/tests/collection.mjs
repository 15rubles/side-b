import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { load } from 'js-yaml'
import { expect } from 'chai'

const collection = load(readFileSync('../side-b-api/insomnia/capstone-insomnia-collection.yaml', 'utf8'))
const vars = {
  ...collection.environments.data,
  baseUrl: 'http://127.0.0.1:18080',
  newUserName: 'listener' + Date.now(),
}
const fill = (text) => text?.replace(/{{(\w+)}}/g, (_, key) => vars[key])
const environment = {
  get: (key) => vars[key],
  set: (key, value) => {
    vars[key] = value
  },
}
let passed = 0,
  failed = 0,
  calls = 0
for (const group of collection.collection) {
  for (const request of group.children) {
    const headers = { 'Content-Type': 'application/json' }
    if (request.authentication?.token && !request.authentication.disabled)
      headers.Authorization = 'Bearer ' + fill(request.authentication.token)
    const url = new URL(fill(request.url))
    if (url.origin !== vars.baseUrl) throw new Error('Expected the loopback QA instance')
    const response = await fetch(url, {
      method: request.method,
      body: fill(request.body?.text),
      headers,
    })
    const content = await response.text()
    const insomnia = {
      response: { code: response.status, json: () => JSON.parse(content) },
      variables: environment,
      environment,
      expect,
      test: (name, check) => {
        try {
          check()
          passed++
        } catch (e) {
          failed++
          console.error(request.name, name, e.message)
        }
      },
    }
    calls++
    runInNewContext(request.scripts.afterResponse, { insomnia }, { timeout: 2000 })
  }
  console.log(group.name, calls + ' requests so far')
}
console.log({ calls, passed, failed })
if (failed || calls !== 55 || passed !== 142) process.exitCode = 1
