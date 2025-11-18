import { NextResponse } from "next/server";

import { StringRecordId } from "surrealdb";

import { createRoom } from "@/lib/database";
import type { SurrealResponse } from "@/types/SurrealResponse";

export async function GET() {
    // call createRoom and return its result as plain text
    try {
        const result: SurrealResponse<any> = await createRoom();
        const parsedRes: StringRecordId = new StringRecordId(result[0][0].id);

        return NextResponse.json(
            {
                id: parsedRes,
            },
            { status: 200 },
        );
    } catch (_error) {
        return new NextResponse("Internal Server Error", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}
