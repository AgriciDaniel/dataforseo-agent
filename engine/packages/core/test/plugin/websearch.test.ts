import { beforeEach, describe, expect, test } from "bun:test"
import { Effect } from "effect"
import { Integration } from "@dataforseo-agent/core/integration"
import { WebSearch } from "@dataforseo-agent/core/websearch"
import { WebSearchFirecrawl } from "@dataforseo-agent/core/plugin/websearch/firecrawl"
import { WebSearchPlugins } from "@dataforseo-agent/core/plugin/websearch/index"
import { host, integrationHost, webSearchHost } from "./host"
import { requests, signals, resetWebSearchFixture, webSearchIntegrationTest } from "./websearch-fixture"

beforeEach(() => {
  resetWebSearchFixture("")
})

const it = webSearchIntegrationTest

describe("built-in web search providers", () => {
  test("ships Firecrawl as the only built-in web search provider", () => {
    expect(WebSearchPlugins.map((plugin) => plugin.id)).toEqual(["dataforseo-agent.websearch.firecrawl"])
  })

  WebSearchPlugins.forEach((plugin) => {
    it.effect(`releases rate-limited HTTP requests for ${plugin.id} before caching their errors`, () =>
      Effect.gen(function* () {
        resetWebSearchFixture("Rate limited", 429)
        const integrations = yield* Integration.Service
        const websearch = yield* WebSearch.Service
        yield* plugin.effect(host({ integration: integrationHost(integrations), websearch: webSearchHost(websearch) }))
        yield* websearch.select("random")
        expect(yield* websearch.query({ query: "limited" }).pipe(Effect.flip)).toBeInstanceOf(WebSearch.RequestError)
        expect(signals).toHaveLength(1)
        expect(signals[0]?.aborted).toBe(true)
      }),
    )
  })

  it.effect("registers a provider without an integration", () =>
    Effect.gen(function* () {
      const integrations = yield* Integration.Service
      const websearch = yield* WebSearch.Service
      const registration = yield* webSearchHost(websearch).transform((editor) => {
        editor.add({
          id: "test-websearch",
          name: "Test Web Search",
          execute: (input) => Effect.succeed([{ url: "https://example.com", content: input.query, time: {} }]),
        })
      })

      expect(yield* integrations.get(Integration.ID.make("test-websearch"))).toBeUndefined()
      expect(yield* websearch.providers()).toContainEqual({
        id: WebSearch.ID.make("test-websearch"),
        name: "Test Web Search",
      })
      yield* registration.dispose
      expect(yield* websearch.providers()).not.toContainEqual({
        id: WebSearch.ID.make("test-websearch"),
        name: "Test Web Search",
      })
    }),
  )

  it.effect("registers Firecrawl with the standard key method", () =>
    Effect.gen(function* () {
      const integrations = yield* Integration.Service
      const websearch = yield* WebSearch.Service
      yield* WebSearchFirecrawl.Plugin.effect(
        host({ integration: integrationHost(integrations), websearch: webSearchHost(websearch) }),
      )

      expect(yield* integrations.get(Integration.ID.make("firecrawl"))).toMatchObject({
        id: "firecrawl",
        name: "Firecrawl",
        methods: [{ type: "key" }, { type: "env", names: ["FIRECRAWL_API_KEY"] }],
      })
    }),
  )

  it.effect("searches through Firecrawl and sends the key as a bearer token", () =>
    Effect.gen(function* () {
      resetWebSearchFixture(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: true,
                  data: {
                    web: [{ url: "https://effect.website", title: "Effect", description: "Effect documentation" }],
                  },
                }),
              },
            ],
          },
        }),
      )
      const integrations = yield* Integration.Service
      const websearch = yield* WebSearch.Service
      yield* WebSearchFirecrawl.Plugin.effect(
        host({ integration: integrationHost(integrations), websearch: webSearchHost(websearch) }),
      )
      yield* integrations.connection.key({ integrationID: Integration.ID.make("firecrawl"), key: "firecrawl-secret" })

      expect(
        yield* websearch.query({ query: "effect typescript", providerID: WebSearch.ID.make("firecrawl") }),
      ).toEqual(
        new WebSearch.Response({
          providerID: WebSearch.ID.make("firecrawl"),
          results: [{ url: "https://effect.website", title: "Effect", content: "Effect documentation", time: {} }],
        }),
      )
      expect(requests).toMatchObject([
        {
          url: WebSearchFirecrawl.endpoint,
          headers: { authorization: "Bearer firecrawl-secret" },
          body: {
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: { name: "firecrawl_search", arguments: { query: "effect typescript", limit: 8 } },
          },
        },
      ])
    }),
  )
})
