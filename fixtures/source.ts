import { adaptDataset } from "../lib/adapter.ts";
import { fixtureDataset } from "./dataset.ts";
import organiserDataset from "./organiser.json";

export const dataset = organiserDataset === null ? fixtureDataset : adaptDataset(organiserDataset);
