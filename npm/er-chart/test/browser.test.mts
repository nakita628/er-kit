// The WebAssembly module against the fixtures: a browser has to draw what Node.js draws.
import * as core from "../browser.mjs";
import { holdsToTheFixtures } from "./parity.mjs";

holdsToTheFixtures(core);
