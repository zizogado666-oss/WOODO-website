import type { Row } from "../more.ts";
import { bedRows } from "./beds.ts";
import { building } from "./building.ts";
import { doors } from "./doors.ts";
import { fit } from "./fit.ts";
import { fittings } from "./fittings.ts";
import { fronts } from "./fronts.ts";
import { handles } from "./handles.ts";
import { legs } from "./legs.ts";
import { kitchens } from "./kitchen.ts";
import { lamps } from "./lights.ts";
import { moreRows } from "./more.ts";
import { mouldings } from "./mouldings.ts";
import { objects } from "./objects.ts";
import { plants } from "./plants.ts";
import { seating } from "./seats.ts";
import { sofaRows } from "./sofas.ts";
import { storage } from "./storage.ts";
import { tables } from "./tables.ts";
import { tableware } from "./table.ts";
import { walls } from "./walls.ts";

/** The size each one really has, measured from its surface by scripts/library.mjs and written behind the size it was drawn in. */
const fitted = (r: Row): Row => { const f = fit[r[0]]; return f ? [r[0], r[1], r[2], r[3], r[4], { ...r[5], w: f[0], h: f[1], d: f[2], form: String(r[5].form).replace("|", `;${f.join()}|`) }, r[6], r[7]] : r; };
/* Every list of the library, in the order it is shown. */
export const libraryRows: Row[] = [...handles, ...fittings, ...mouldings, ...legs, ...lamps, ...plants, ...objects, ...walls, ...tableware, ...tables, ...seating, ...sofaRows, ...bedRows, ...storage, ...doors, ...fronts, ...building, ...kitchens, ...moreRows].map(fitted);
