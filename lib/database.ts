import Surreal from "surrealdb";
import { SurrealConnection } from "./surreal-connection";

async function getInfo() {
    const db: SurrealConnection = new SurrealConnection();
    const database: Surreal = await db.getSurrealInstance();

    try {
        const result = await database.query("INFO root;");
        console.log("INFO result:", result);
        return result;
    } catch (err) {
        console.error("getInfo error:", err);
        throw err;
    }
}

async function createRoom() {
    const db: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await db.getSurrealInstance();
        const result = await database.query("CREATE room;");

        return result;
    } catch (err) {
        console.error("createRoom error:", err);
        throw err;
    }
}

export { getInfo, createRoom }