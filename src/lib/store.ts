import { existsSync, readFile, writeFile } from "node:fs";
import path from "node:path";

function filePath(id: string) {
    return path.join("./data", `${id}.json`)
}

export type stored = {
    host: string
    user: string
    prvEncKey: string
    pubKey: string
}


export function checkStore(id: string): boolean {
    const p = filePath(id)

    return (existsSync(p))
}

export async function loadStore(id: string): Promise<stored> {
    const p = filePath(id)

    if (existsSync(p))
        return new Promise((resolve, reject) => {
            readFile(p, 'utf8', (err, data) => {
                if (err)
                    reject(err);
                else
                    resolve(JSON.parse(data))
            });
        })
    else
        throw (new Error("File doesn't exist"));

}

export async function saveStore(id: string, s: stored): Promise<void> {
    const p = filePath(id)

    if (existsSync(p))
        throw (new Error("File exists"));
    else
        return new Promise((resolve, reject) => {
            writeFile(p, JSON.stringify(s, null, 2), (err) => {
                if (err)
                    reject(err);
                else
                    resolve()
            });
        })


}