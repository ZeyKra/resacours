import { NextResponse } from "next/server";

import { addReservation, createReservation, getRoomInfo, getRoomReservation } from "@/lib/database";

import type { Reservation } from "@/types/Reservation";

export async function GET(_request: Request, { params }: { params: Promise<{ room_id: string }> }) {
    const { room_id } = await params;
    try {
        const result: any = await getRoomReservation(room_id);

        return NextResponse.json(result.reservation, { status: 200 });
    } catch (_error) {
        return new NextResponse("Internal Server Error", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}

export async function POST(request: Request, { params }: { params: Promise<{ room_id: string }> }) {
    const { room_id } = await params;
    try {
        const body = await request.json();

        console.log(body);

        const reservation: Reservation = {
            client: body.client,
            start: new Date(body.start),
            end: new Date(body.end),
        };

        const reservationCreationResult: any = await createReservation(reservation);
        const _addReservationResult = await addReservation(room_id, reservationCreationResult.id);
        const result = await getRoomInfo(room_id);

        return NextResponse.json(result, { status: 200 });
    } catch (_error) {
        return new NextResponse("Internal Server Error", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}
