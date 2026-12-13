import assert from 'node:assert/strict'
import test from 'node:test'
import { createResponseHandler } from '../src/transports/http/handlers/response'

const key = '/kcsapi/api_get_member/questlist'
const other = key + '/other'

function request(storage, type) {
  const handler = createResponseHandler({ eventHandler: { getResponseStorage: () => storage } })
  const url = new URL('http://localhost/response')
  if (type) url.searchParams.set('type', type)
  let body
  const res = { setHeader() {}, end(value) { body = JSON.parse(value) } }
  handler({}, res, url)
  assert.equal(res.statusCode, 200)
  return body
}

test('maps only the requested quest list and never changes stored responses', () => {
  const categories = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, '9']
  const api_list = categories.map((api_category, i) => ({
    api_no: 100 + i, api_category, api_state: i % 3 + 1, api_type: 5, api_label_type: 102,
  }))
  const body = { api_list, api_count: api_list.length, nested: { api_category: 11 } }
  const storage = { [key]: body, [other]: body }
  const before = structuredClone(storage)
  const expected = structuredClone(body)
  for (const [i, category] of [[7, 2], [8, 2], [9, 2], [10, 6]]) {
    expected.api_list[i].api_category = category
  }
  assert.deepEqual(request(storage, key), expected)
  assert.deepEqual(request(storage), { [key]: expected, [other]: before[other] })
  assert.deepEqual(request(storage, other), before[other])
  assert.deepEqual(request(storage, key), expected)
  assert.deepEqual(storage, before)
})

test('preserves missing responses, empty pages, placeholders and incomplete entries', () => {
  assert.equal(request({}, key), null)
  assert.deepEqual(request({}), {})
  for (const body of [null, {}, { api_list: null }, { api_list: [] }, { api_list: '9' },
    { api_list: [null, -1, {}, { api_category: 11 }, { api_no: 904 }] }]) {
    const storage = { [key]: body }
    assert.deepEqual(request(storage, key), body)
    assert.deepEqual(request(storage), storage)
  }
})
