import { describe, expect } from "bun:test"
import { Bus } from "@dataforseo-agent/core/bus"
import { Config } from "@dataforseo-agent/core/config"
import { ConfigWebSearchPlugin } from "@dataforseo-agent/core/config/plugin/websearch"
import { Plugin } from "@dataforseo-agent/core/plugin"
import { PluginHost } from "@dataforseo-agent/core/plugin/host"
import { WebSearch } from "@dataforseo-agent/core/websearch"
import { Document, Event, Info } from "@dataforseo-agent/schema/config"
import { ConfigWebSearch } from "@dataforseo-agent/schema/config/websearch"
import { Effect } from "effect"
import { waitUntil } from "../lib/eventually"
import { testEffect } from "../lib/effect"
import { PluginTestLayer } from "../plugin/fixture"

const it = testEffect(PluginTestLayer)

describe("ConfigWebSearchPlugin.Plugin", () => {
  it.live("reloads changed default selection", () =>
    Effect.gen(function* () {
      const websearch = yield* WebSearch.Service
      const bus = yield* Bus.Service
      const config = yield* Config.Test
      const plugins = yield* Plugin.Service
      yield* websearch.transform((editor) =>
        editor.add({ id: WebSearch.ID.make("test"), name: "Test", execute: () => Effect.succeed([]) }),
      )
      yield* ConfigWebSearchPlugin.Plugin.effect(yield* PluginHost.make(plugins, "test"))

      expect((yield* websearch.default().pipe(Effect.flip))._tag).toBe("WebSearch.Disabled")

      yield* config.setEntries([configured(new ConfigWebSearch.Info({ provider: "random" }))])
      yield* bus.publish(Event.Updated, {})
      yield* waitUntil(
        websearch.default().pipe(
          Effect.map((provider) => provider?.id === WebSearch.ID.make("test")),
          Effect.orElseSucceed(() => false),
        ),
      )
    }).pipe(Effect.provide(Config.testLayer([configured(false)]))),
  )

  // Exa, Parallel, Tavily and TinyFish were removed from the built-in providers. A config or a saved
  // choice that still names one must fall back to asking for a provider, not crash or search elsewhere.
  for (const removed of ["exa", "parallel", "tavily", "tinyfish"]) {
    it.live(`falls back when the config names the removed ${removed} provider`, () =>
      Effect.gen(function* () {
        const websearch = yield* WebSearch.Service
        const plugins = yield* Plugin.Service
        yield* websearch.transform((editor) =>
          editor.add({ id: WebSearch.ID.make("test"), name: "Test", execute: () => Effect.succeed([]) }),
        )
        yield* ConfigWebSearchPlugin.Plugin.effect(yield* PluginHost.make(plugins, "test"))

        expect(yield* websearch.default()).toBeUndefined()
        expect((yield* websearch.query({ query: "effect" }).pipe(Effect.flip))._tag).toBe("WebSearch.ProviderRequired")
        expect(
          (yield* websearch.query({ query: "effect", providerID: WebSearch.ID.make(removed) }).pipe(Effect.flip))._tag,
        ).toBe("WebSearch.ProviderNotFound")

        yield* websearch.select(WebSearch.ID.make(removed))
        expect(yield* websearch.default()).toBeUndefined()
        expect((yield* websearch.query({ query: "saved" }).pipe(Effect.flip))._tag).toBe("WebSearch.ProviderRequired")
        expect(yield* websearch.providers()).toEqual([{ id: WebSearch.ID.make("test"), name: "Test" }])
      }).pipe(
        Effect.provide(
          Config.testLayer([configured(new ConfigWebSearch.Info({ provider: WebSearch.ID.make(removed) }))]),
        ),
      ),
    )
  }
})

function configured(websearch: ConfigWebSearch.Selection): Document {
  return new Document({ type: "document", info: new Info({ websearch }) })
}
