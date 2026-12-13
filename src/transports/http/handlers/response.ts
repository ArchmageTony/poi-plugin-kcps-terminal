import type http from 'node:http'
import type { RouteDependencies } from '../shared'
import { sendJson } from '../shared'

// KCPS filters by the game's visible tabs. Keep raw events and storage unchanged.
const mapQuestResponse = (path: string, body: unknown): unknown => {
  if (path !== '/kcsapi/api_get_member/questlist' || !body || typeof body !== 'object'
    || !('api_list' in body) || !Array.isArray(body.api_list)) return body

  const api_list = body.api_list.map((quest: unknown) => {
    if (!quest || typeof quest !== 'object' || !('api_no' in quest) || !('api_category' in quest)) return quest
    switch (quest.api_category) {
      case 8:
      case 9:
      case 10:
        return { ...quest, api_category: 2 }
      case 11:
        return { ...quest, api_category: 6 }
      default:
        return quest
    }
  })
  return { ...body, api_list }
}

export const createResponseHandler = (deps: RouteDependencies) => {
  return (
    _req: http.IncomingMessage,
    res: http.ServerResponse,
    url: URL,
  ): void => {
    const storage = deps.eventHandler.getResponseStorage()
    const type = url.searchParams.get('type')?.trim()

    if (!type) {
      // Debug: return all stored responses sorted by key
      const sorted = Object.keys(storage).sort().reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = mapQuestResponse(key, storage[key])
        return acc
      }, {})
      sendJson(res, sorted)
    } else {
      const data = storage[type]
      if (data === undefined) {
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end('null')
      } else {
        sendJson(res, mapQuestResponse(type, data))
      }
    }
  }
}
