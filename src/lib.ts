import { analyzeFood } from "./claude";
import { startScan, stopScan, lookup } from "./scan";
(window as unknown as { DailyLib: object }).DailyLib = { analyzeFood, startScan, stopScan, lookup };
