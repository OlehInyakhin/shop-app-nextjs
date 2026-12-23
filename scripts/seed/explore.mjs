// Ad-hoc query runner: node scripts/seed/explore.mjs '<graphql>'
import { admin } from "./lib.mjs";
console.log(JSON.stringify(admin(process.argv[2]), null, 2));
