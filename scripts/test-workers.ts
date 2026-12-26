import os from "node:os";
import { testWorkers } from "./lib/test-workers.ts";

const cores = os.availableParallelism();
console.log(process.env.CI ? cores : testWorkers(cores, os.totalmem()));
