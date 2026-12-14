import seed from "./seed.json";
import { fromSeed } from "./seed";

export function initialData() {
  return fromSeed(seed);
}
