import { NextResponse } from "next/server";

import { createRoom } from "@/lib/database";
import { SurrealResponse } from "@/types/SurrealResponse";
import { StringRecordId } from "surrealdb";

export async function GET() {
  // call createRoom and return its result as plain text
  try {
    const result: SurrealResponse<any> = await createRoom();

    // console.log("result[0]", result[0][0]);
    const parsedRes: StringRecordId = new StringRecordId(result[0][0].id)
    
    return NextResponse.json({
      status: 200,
      id: parsedRes
    });
  } catch (error) {
    return new NextResponse("Internal Server Error", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

