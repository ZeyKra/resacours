import Surreal from "surrealdb";

import { SurrealConnection } from "../lib/surreal-connection";

const connection = new SurrealConnection();
const db: Surreal = await connection.getSurrealInstance();

db.query("CREATE room;");
