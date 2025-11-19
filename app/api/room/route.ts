import { NextResponse } from "next/server";


import { createRoom, getRoomList } from "@/lib/database";
import type { Room } from "@/types/Room"
import type { SurrealResponse } from "@/types/SurrealResponse";

export async function POST(request: Request) {
    // call createRoom and return its result as plain text
    try {
        const body = await request.json();

        const newRoom: Room = {
            capacity: body.capacity,
            name: body.name,
            reservation: body.reservation
        }

        const result: SurrealResponse<any> = await createRoom(newRoom);
        // const parsedRes: StringRecordId = new StringRecordId(result[0][0].id);

        return NextResponse.json(result[0][0],
            { status: 200 },
        );
    } catch (_error) {
        return new NextResponse("Internal Server Error", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}

export async function GET() {
    // call createRoom and return its result as plain text
    try {
        const result: SurrealResponse<any> = await getRoomList();

        return NextResponse.json(result[0],
            { status: 200 },
        );
    } catch (_error) {
        return new NextResponse("Internal Server Error", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}