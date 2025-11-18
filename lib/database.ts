import type Surreal from "surrealdb";

import type { SurrealResponse } from "@/types/SurrealResponse";
import { SurrealConnection } from "./surreal-connection";
import { log } from "node:console";
import { StringRecordId } from "surrealdb";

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

async function getRoomInfo(room_id: string): Promise<SurrealResponse<any>> {
    const db: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await db.getSurrealInstance();

        const record: StringRecordId = new StringRecordId(room_id);
        const response: SurrealResponse<any> = await database.query("SELECT * FROM $room_id;", {room_id: record});

        return response[0];
    } catch (err) {
        console.error("Erreur: impossible de recuperer les données", err)
        throw err;
    }
}

export { getInfo, createRoom, getRoomInfo }