import { NextResponse } from "next/server";

import { getRoomInfo } from "@/lib/database";
import type { SurrealResponse } from "@/types/SurrealResponse";

export async function GET(_request: Request, { params }: { params: Promise<{ room_id: string }> }) {
    const { room_id } = await params;
    try {
        const result: SurrealResponse<any> = await getRoomInfo(room_id);
        return NextResponse.json(result, { status: 200 });
    } catch (_error) {
        return new NextResponse("Internal Server Error", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}
