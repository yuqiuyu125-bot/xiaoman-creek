import { cpSync } from "node:fs";
cpSync("../audio", "public/audio", { recursive: true });
