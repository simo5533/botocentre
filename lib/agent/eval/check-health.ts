/* eslint-disable no-console -- CLI */
import { checkLocalLLMHealth } from "../health"

checkLocalLLMHealth({ force: true }).then((h) => {
  console.log(JSON.stringify(h, null, 2))
  process.exit(h.reachable && h.modelAvailable && h.structuredOutputsSupported ? 0 : 2)
})
