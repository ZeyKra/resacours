import { StringRecordId, type Surreal } from "surrealdb";

import type { SurrealResponse } from "@/types/SurrealResponse";
import { SurrealConnection } from "./surreal-connection";
import { Reservation } from "@/types/Reservation";
import { Room } from "@/types/Room";

async function getInfo() {
    const connection: SurrealConnection = new SurrealConnection();
    const database: Surreal = await connection.getSurrealInstance();

    try {
        const result = await database.query("INFO root;");
        console.log("INFO result:", result);

        database.close();
        return result;
    } catch (err) {
        console.error("getInfo error:", err);
        throw err;
    }
}

async function createRoom(newRoom: Room) {
    const connection: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await connection.getSurrealInstance();
        const result = await database.query("CREATE room CONTENT $room_content", {room_content: newRoom});

        database.close();
        return result;
    } catch (err) {
        console.error("createRoom error:", err);
        throw err;
    }
}

async function getRoomInfo(room_id: string): Promise<SurrealResponse<any>> {
    const connection: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await connection.getSurrealInstance();

        const stringRecord: StringRecordId = new StringRecordId(`room:${room_id}`);
        const response: SurrealResponse<any> = await database.query("SELECT * FROM $record FETCH reservation;", { record: stringRecord });

        database.close();
        return response[0][0];
    } catch (err) {
        console.error("Erreur: impossible de recuperer les données", err);
        throw err;
    }
}

async function getRoomReservation(room_id: string): Promise<SurrealResponse<any>> {
    const connection: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await connection.getSurrealInstance();

        const stringRecord: StringRecordId = new StringRecordId(`room:${room_id}`);
        const response: SurrealResponse<any> = await database.query("SELECT reservation FROM $record FETCH reservation;", { record: stringRecord });

        database.close();
        return response[0][0];
    } catch (err) {
        console.error("Erreur: impossible de recuperer les données", err);
        throw err;
    }
}

async function getRoomList(): Promise<SurrealResponse<any>> {
    const connection: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await connection.getSurrealInstance();

        const response: SurrealResponse<any> = await database.query("SELECT * FROM room FETCH reservation;");

        database.close();
        return response;
    } catch (err) {
        console.error("Erreur: impossible de recuperer les données", err);
        throw err;
    }
}

async function createReservation(reservation: Reservation): Promise<SurrealResponse<any>> {
    const connection: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await connection.getSurrealInstance();

        const response: SurrealResponse<any> = await database.query("CREATE ONLY reservation CONTENT $content;", { content: reservation });

        return response[0];
    } catch (err) {
        console.error("Erreur: Impossible de créer la reservation", err);
        throw err;
    }
}

async function addReservation(room_id: string, reservation_id: string) {
    const connection: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await connection.getSurrealInstance();

        const roomStringRecordId: StringRecordId = new StringRecordId(`room:${room_id}`);
        const reservationStringRecordId: StringRecordId = new StringRecordId(reservation_id);

        const response: SurrealResponse<any> = await database.query("UPDATE $room_id SET reservation = array::add(reservation, $reservation_id)", { reservation_id: reservationStringRecordId, room_id: roomStringRecordId });
        return response[0];
    } catch (err) {
        console.error("Erreur: Impossible de créer la reservation", err);
        throw err;
    }
}

async function removeReservation(room_id: string, reservation_id: string) {
    const connection: SurrealConnection = new SurrealConnection();

    try {
        const database: Surreal = await connection.getSurrealInstance();

        const roomStringRecordId: StringRecordId = new StringRecordId(`room:${room_id}`);
        const reservationStringRecordId: StringRecordId = new StringRecordId(reservation_id);

        const response: SurrealResponse<any> = await database.query("UPDATE $room_id SET reservation -= $reservation_id", { reservation_id: reservationStringRecordId, room_id: roomStringRecordId });
        const _deleteResponse: SurrealResponse<any> = await database.query(`DELETE ${reservation_id}`);

        return response;
    } catch (err) {
        console.error("Erreur: Impossible de créer la reservation", err);
        throw err;
    }
}

export { getInfo, createRoom, getRoomInfo, createReservation, getRoomReservation, getRoomList, addReservation, removeReservation};
