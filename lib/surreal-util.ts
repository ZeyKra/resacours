import { StringRecordId } from "surrealdb";

function convertToRecordArray(list: Array<string>): Array<StringRecordId> {
    const result: Array<StringRecordId> = list.map((record: string) => new StringRecordId(record));
    console.log(result);

    return result;
}

export { convertToRecordArray };
