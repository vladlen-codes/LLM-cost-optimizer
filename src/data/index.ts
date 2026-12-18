import type { EngineContext } from "@/engine/optimize";
import { MODELS } from "./models";
import { tierOf } from "./tiers";

/** The engine wired to the real catalogue and tier tables. */
export const ENGINE_CONTEXT: EngineContext = { models: MODELS, tierOf };
